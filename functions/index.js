const admin = require('firebase-admin');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError, onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { logger } = require('firebase-functions');

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

const APP_URL = process.env.CARELOOP_APP_URL || 'https://careloop-51109.web.app/app';
const PREMIUM_STATUSES = new Set(['active', 'trialing']);
const NON_PREMIUM_STATUSES = new Set(['past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused']);
const BOOTSTRAP_ADMIN_EMAILS = new Set(
  (process.env.CARELOOP_ADMIN_EMAILS || 'luna.xinyu.zhang@gmail.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

async function getUserTokens(userId) {
  const snapshot = await db.collection('users').doc(userId).collection('notificationTokens').get();
  return snapshot.docs.map((doc) => ({ id: doc.id, token: doc.get('token') || doc.id }));
}

async function removeBadTokens(userId, tokenDocs, responses) {
  const badCodes = new Set([
    'messaging/invalid-registration-token',
    'messaging/registration-token-not-registered',
  ]);

  const deletions = responses
    .map((response, index) => ({ response, tokenDoc: tokenDocs[index] }))
    .filter(({ response }) => !response.success && badCodes.has(response.error?.code))
    .map(({ tokenDoc }) => db.collection('users').doc(userId).collection('notificationTokens').doc(tokenDoc.id).delete());

  await Promise.all(deletions);
}

async function sendToUser(userId, notification) {
  if (!userId) return;

  const tokenDocs = await getUserTokens(userId);
  const tokens = tokenDocs.map((item) => item.token).filter(Boolean);
  if (!tokens.length) return;

  const response = await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title: notification.title,
      body: notification.body,
    },
    data: {
      title: notification.title,
      body: notification.body,
      url: notification.url || APP_URL,
      tag: notification.tag || 'careloop-update',
    },
    webpush: {
      fcmOptions: {
        link: notification.url || APP_URL,
      },
    },
  });

  await removeBadTokens(userId, tokenDocs, response.responses);
}

async function notifyFamily(familyId, notification, excludedUserId) {
  const members = await db.collection('families').doc(familyId).collection('members').get();
  await Promise.all(
    members.docs
      .map((doc) => doc.id)
      .filter((userId) => userId !== excludedUserId)
      .map((userId) => sendToUser(userId, notification)),
  );
}

function formatDateTime(date, time) {
  if (!date) return 'soon';
  return time ? `${date} at ${time}` : date;
}

function minutesFromTime(value) {
  const [hour, minute] = String(value || '00:00').split(':').map(Number);
  return (hour || 0) * 60 + (minute || 0);
}

function checkInSlots(count) {
  const safeCount = Math.min(6, Math.max(1, Number(count) || 3));
  const start = 9 * 60;
  const end = 19 * 60;
  if (safeCount === 1) return [14 * 60];
  const step = (end - start) / (safeCount - 1);
  return Array.from({ length: safeCount }, (_, index) => Math.round(start + step * index));
}

async function findFamilyIdForCheckoutSession(session) {
  if (session.client_reference_id) return session.client_reference_id;

  const email = session.customer_details?.email || session.customer_email;
  if (!email) return null;

  const users = await db.collection('users').where('email', '==', email).limit(2).get();
  if (users.size !== 1) return null;

  return users.docs[0].get('familyId') || null;
}

async function findFamilyByStripeSubscription(subscriptionId) {
  if (!subscriptionId) return null;

  const families = await db.collection('families')
    .where('stripeSubscriptionId', '==', subscriptionId)
    .limit(1)
    .get();

  return families.empty ? null : families.docs[0].ref;
}

async function findFamilyByStripeCustomer(customerId) {
  if (!customerId) return null;

  const families = await db.collection('families')
    .where('stripeCustomerId', '==', customerId)
    .limit(1)
    .get();

  return families.empty ? null : families.docs[0].ref;
}

async function activatePremiumFromCheckout(session) {
  const familyId = await findFamilyIdForCheckoutSession(session);
  if (!familyId) {
    logger.warn('Stripe checkout completed without a resolvable CareLoop family', {
      sessionId: session.id,
      customer: session.customer || null,
      email: session.customer_details?.email || session.customer_email || null,
    });
    return;
  }

  await db.collection('families').doc(familyId).set({
    plan: 'premium',
    billingStatus: 'active',
    stripeCustomerId: typeof session.customer === 'string' ? session.customer : null,
    stripeSubscriptionId: typeof session.subscription === 'string' ? session.subscription : null,
    stripeCheckoutSessionId: session.id,
    premiumActivatedAt: admin.firestore.FieldValue.serverTimestamp(),
    billingUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });

  logger.info('CareLoop Premium activated from Stripe checkout', { familyId, sessionId: session.id });
}

async function syncSubscriptionStatus(subscription) {
  const familyRef = await findFamilyByStripeSubscription(subscription.id)
    || await findFamilyByStripeCustomer(subscription.customer);

  if (!familyRef) {
    logger.warn('Stripe subscription update did not match a CareLoop family', {
      subscriptionId: subscription.id,
      customer: subscription.customer || null,
      status: subscription.status,
    });
    return;
  }

  const isPremium = PREMIUM_STATUSES.has(subscription.status);
  await familyRef.set({
    plan: isPremium ? 'premium' : 'free',
    billingStatus: subscription.status || 'unknown',
    stripeCustomerId: typeof subscription.customer === 'string' ? subscription.customer : null,
    stripeSubscriptionId: subscription.id,
    currentPeriodEnd: subscription.current_period_end
      ? admin.firestore.Timestamp.fromMillis(subscription.current_period_end * 1000)
      : null,
    billingUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });

  logger.info('CareLoop subscription synced from Stripe', {
    familyId: familyRef.id,
    subscriptionId: subscription.id,
    status: subscription.status,
  });
}

async function getAuthedFamily(authUid) {
  if (!authUid) {
    throw new HttpsError('unauthenticated', 'Please sign in to manage billing.');
  }

  const userSnapshot = await db.collection('users').doc(authUid).get();
  if (!userSnapshot.exists) {
    throw new HttpsError('not-found', 'CareLoop user profile was not found.');
  }

  const familyId = userSnapshot.get('familyId');
  if (!familyId) {
    throw new HttpsError('failed-precondition', 'Create or join a care circle before managing billing.');
  }

  const memberSnapshot = await db.collection('families').doc(familyId).collection('members').doc(authUid).get();
  if (!memberSnapshot.exists) {
    throw new HttpsError('permission-denied', 'You are not an authorized member of this care circle.');
  }

  const familySnapshot = await db.collection('families').doc(familyId).get();
  if (!familySnapshot.exists) {
    throw new HttpsError('not-found', 'CareLoop family was not found.');
  }

  return { familyId, family: familySnapshot.data() };
}

async function requireCareLoopAdmin(authUid) {
  if (!authUid) {
    throw new HttpsError('unauthenticated', 'Please sign in as a CareLoop admin.');
  }

  const userRecord = await admin.auth().getUser(authUid);
  const email = (userRecord.email || '').toLowerCase();
  const userSnapshot = await db.collection('users').doc(authUid).get();

  if (BOOTSTRAP_ADMIN_EMAILS.has(email)) {
    if (!userSnapshot.get('admin')) {
      await db.collection('users').doc(authUid).set({
        admin: true,
        complimentaryPremium: true,
        complimentaryPremiumReason: 'CareLoop admin',
        adminUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    }
    return { uid: authUid, email };
  }

  if (userSnapshot.exists && userSnapshot.get('admin') === true) {
    return { uid: authUid, email };
  }

  throw new HttpsError('permission-denied', 'Only CareLoop admins can manage complimentary Premium.');
}

async function listCollectionRefs(parentRef, collectionNames) {
  return collectionNames.map((name) => parentRef.collection(name));
}

async function deleteCollectionInBatches(collectionRef) {
  let snapshot = await collectionRef.limit(250).get();
  while (!snapshot.empty) {
    const deletions = snapshot.docs.map((docSnapshot) => docSnapshot.ref.delete());
    await Promise.all(deletions);
    snapshot = await collectionRef.limit(250).get();
  }
}

async function deleteFamilyIfEmptyOrTransferOwner(familyId, deletingUserId) {
  const familyRef = db.collection('families').doc(familyId);
  const familySnapshot = await familyRef.get();
  if (!familySnapshot.exists) return;

  const membersSnapshot = await familyRef.collection('members').get();
  const remainingMembers = membersSnapshot.docs.filter((member) => member.id !== deletingUserId);

  if (remainingMembers.length) {
    const family = familySnapshot.data();
    if (family.ownerId === deletingUserId) {
      await familyRef.set({ ownerId: remainingMembers[0].id }, { merge: true });
    }
    return;
  }

  const family = familySnapshot.data();
  const inviteCode = family.joinCode;
  const subcollections = await listCollectionRefs(familyRef, [
    'appointments',
    'elderProfiles',
    'medications',
    'members',
    'tasks',
    'updates',
  ]);

  for (const subcollection of subcollections) {
    await deleteCollectionInBatches(subcollection);
  }

  if (inviteCode) {
    await db.collection('familyInvites').doc(inviteCode).delete().catch(() => null);
  }

  await familyRef.delete();
}

async function deleteCareLoopUserData(userId) {
  const userRef = db.collection('users').doc(userId);
  const userSnapshot = await userRef.get();
  const familyId = userSnapshot.exists ? userSnapshot.get('familyId') : null;

  const tokenSnapshot = await userRef.collection('notificationTokens').get();
  await Promise.all(tokenSnapshot.docs.map((docSnapshot) => docSnapshot.ref.delete()));

  if (familyId) {
    await db.collection('families').doc(familyId).collection('members').doc(userId).delete().catch(() => null);
    await deleteFamilyIfEmptyOrTransferOwner(familyId, userId);
  }

  await userRef.delete().catch(() => null);
}

exports.deleteMyAccount = onCall(
  {
    region: 'us-central1',
  },
  async (request) => {
    const authUid = request.auth?.uid;
    if (!authUid) {
      throw new HttpsError('unauthenticated', 'Please sign in before deleting your account.');
    }

    await deleteCareLoopUserData(authUid);
    await admin.auth().deleteUser(authUid).catch((error) => {
      if (error.code !== 'auth/user-not-found') throw error;
    });

    logger.info('CareLoop account deleted by user request', { userId: authUid });
    return { success: true };
  },
);

exports.removeFamilyMember = onCall(
  {
    region: 'us-central1',
  },
  async (request) => {
    const authUid = request.auth?.uid;
    const targetUserId = request.data?.userId;
    if (!authUid) {
      throw new HttpsError('unauthenticated', 'Please sign in before managing family members.');
    }
    if (!targetUserId || targetUserId === authUid) {
      throw new HttpsError('invalid-argument', 'Choose another family member to remove.');
    }

    const { familyId, family } = await getAuthedFamily(authUid);
    if (family.ownerId !== authUid) {
      throw new HttpsError('permission-denied', 'Only the family owner can remove members.');
    }

    const memberRef = db.collection('families').doc(familyId).collection('members').doc(targetUserId);
    const memberSnapshot = await memberRef.get();
    if (!memberSnapshot.exists) {
      throw new HttpsError('not-found', 'That family member was not found.');
    }

    await memberRef.delete();
    const targetUserRef = db.collection('users').doc(targetUserId);
    const targetUserSnapshot = await targetUserRef.get();
    if (targetUserSnapshot.exists && targetUserSnapshot.get('familyId') === familyId) {
      await targetUserRef.set({
        familyId: admin.firestore.FieldValue.delete(),
        removedFromFamilyAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    }

    logger.info('CareLoop family member removed by owner', { familyId, ownerId: authUid, targetUserId });
    return { success: true };
  },
);

exports.setComplimentaryPremium = onCall(
  {
    region: 'us-central1',
  },
  async (request) => {
    const actor = await requireCareLoopAdmin(request.auth?.uid);
    const email = String(request.data?.email || '').trim().toLowerCase();
    const enabled = request.data?.enabled === true;

    if (!email || !email.includes('@')) {
      throw new HttpsError('invalid-argument', 'Enter the user email to update.');
    }

    const users = await db.collection('users').where('email', '==', email).limit(2).get();
    if (users.empty) {
      throw new HttpsError('not-found', 'No CareLoop user was found with that email.');
    }
    if (users.size > 1) {
      throw new HttpsError('failed-precondition', 'More than one user has that email. Contact support before changing Premium access.');
    }

    const targetRef = users.docs[0].ref;
    await targetRef.set({
      complimentaryPremium: enabled,
      complimentaryPremiumReason: enabled ? `Granted by CareLoop admin ${actor.email}` : admin.firestore.FieldValue.delete(),
      complimentaryPremiumUntil: admin.firestore.FieldValue.delete(),
      complimentaryPremiumUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
      complimentaryPremiumUpdatedBy: actor.uid,
    }, { merge: true });

    logger.info('CareLoop complimentary Premium updated', {
      actorUid: actor.uid,
      targetUserId: targetRef.id,
      enabled,
    });

    return { success: true, userId: targetRef.id, email, enabled };
  },
);

exports.createBillingPortalSession = onCall(
  {
    region: 'us-central1',
    secrets: [stripeSecretKey],
  },
  async (request) => {
    const { family } = await getAuthedFamily(request.auth?.uid);
    const customerId = family.stripeCustomerId;

    if (!customerId) {
      throw new HttpsError(
        'failed-precondition',
        'No Stripe customer is connected yet. Upgrade to Premium first, then billing management will appear here.',
      );
    }

    const stripe = require('stripe')(stripeSecretKey.value());

    try {
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${APP_URL}?billing=return`,
      });

      return { url: session.url };
    } catch (error) {
      logger.error('Failed to create Stripe billing portal session', {
        customerId,
        message: error.message,
      });
      throw new HttpsError(
        'failed-precondition',
        'Stripe Customer Portal is not ready yet. Enable it in Stripe Billing settings, then try again.',
      );
    }
  },
);

exports.stripeWebhook = onRequest(
  {
    region: 'us-central1',
    invoker: 'public',
    secrets: [stripeSecretKey, stripeWebhookSecret],
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method not allowed');
      return;
    }

    const stripe = require('stripe')(stripeSecretKey.value());
    const signature = req.headers['stripe-signature'];
    let event;

    try {
      event = stripe.webhooks.constructEvent(req.rawBody, signature, stripeWebhookSecret.value());
    } catch (error) {
      logger.warn('Stripe webhook signature verification failed', { message: error.message });
      res.status(400).send(`Webhook Error: ${error.message}`);
      return;
    }

    try {
      if (event.type === 'checkout.session.completed') {
        await activatePremiumFromCheckout(event.data.object);
      }

      if (
        event.type === 'customer.subscription.created'
        || event.type === 'customer.subscription.updated'
        || event.type === 'customer.subscription.deleted'
      ) {
        await syncSubscriptionStatus(event.data.object);
      }

      res.status(200).json({ received: true });
    } catch (error) {
      logger.error('Stripe webhook processing failed', {
        eventId: event.id,
        eventType: event.type,
        message: error.message,
      });
      res.status(500).send('Webhook processing failed');
    }
  },
);

exports.notifyAssignedTaskCreated = onDocumentCreated('families/{familyId}/tasks/{taskId}', async (event) => {
  const task = event.data.data();
  if (!task.assignedToId) return;

  await sendToUser(task.assignedToId, {
    title: 'New CareLoop task',
    body: 'A caregiving task was assigned to you. Open CareLoop to view details.',
    url: APP_URL,
    tag: `task-${event.params.taskId}`,
  });
});

exports.notifyAssignedTaskChanged = onDocumentUpdated('families/{familyId}/tasks/{taskId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (!after.assignedToId || after.assignedToId === before.assignedToId) return;

  await sendToUser(after.assignedToId, {
    title: 'CareLoop task reassigned',
    body: 'A caregiving task is now assigned to you. Open CareLoop to view details.',
    url: APP_URL,
    tag: `task-${event.params.taskId}`,
  });
});

exports.notifyAppointmentCreated = onDocumentCreated('families/{familyId}/appointments/{appointmentId}', async (event) => {
  const appointment = event.data.data();
  const assignedUserId = appointment.assignedToId;
  if (!assignedUserId) return;

  await sendToUser(assignedUserId, {
    title: 'New CareLoop appointment',
    body: `You have a CareLoop appointment on ${formatDateTime(appointment.date, appointment.time)}. Open CareLoop to view details.`,
    url: APP_URL,
    tag: `appointment-${event.params.appointmentId}`,
  });
});

exports.notifyAiUpdateCreated = onDocumentCreated('families/{familyId}/updates/{updateId}', async (event) => {
  const update = event.data.data();
  if (update.source !== 'ai' && !update.summary) return;

  await notifyFamily(event.params.familyId, {
    title: 'CareLoop Companion update',
    body: 'CareLoop Companion added a private family update. Open CareLoop to view details.',
    url: APP_URL,
    tag: `ai-update-${event.params.updateId}`,
  });
});

exports.notifyBillingStatusChanged = onDocumentUpdated('families/{familyId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const beforePlan = before.plan || 'free';
  const afterPlan = after.plan || 'free';
  const beforeStatus = before.billingStatus || 'unknown';
  const afterStatus = after.billingStatus || 'unknown';

  if (beforePlan === afterPlan && beforeStatus === afterStatus) return;

  if (beforePlan !== 'premium' && afterPlan === 'premium') {
    await notifyFamily(event.params.familyId, {
      title: 'CareLoop Premium is active',
      body: 'Premium features are now available for your care circle.',
      url: APP_URL,
      tag: 'billing-premium-active',
    });
    return;
  }

  if (beforePlan === 'premium' && afterPlan !== 'premium') {
    await notifyFamily(event.params.familyId, {
      title: 'CareLoop plan updated',
      body: 'Your care circle is now on the Free plan.',
      url: APP_URL,
      tag: 'billing-premium-ended',
    });
    return;
  }

  if (afterPlan === 'premium' && NON_PREMIUM_STATUSES.has(afterStatus)) {
    await notifyFamily(event.params.familyId, {
      title: 'CareLoop billing needs attention',
      body: 'Please review your Premium billing status in CareLoop.',
      url: APP_URL,
      tag: 'billing-attention',
    });
  }
});

exports.sendDailyCareLoopReminders = onSchedule(
  {
    schedule: 'every 30 minutes',
    timeZone: 'America/New_York',
  },
  async () => {
    const today = new Date().toISOString().slice(0, 10);
    const families = await db.collection('families').limit(250).get();

    for (const familyDoc of families.docs) {
      const familyId = familyDoc.id;
      const tasks = await familyDoc.ref.collection('tasks')
        .where('completed', '==', false)
        .where('dueDate', '==', today)
        .get();

      for (const taskDoc of tasks.docs) {
        const task = taskDoc.data();
        if (!task.assignedToId || task.lastReminderDate === today) continue;
        await sendToUser(task.assignedToId, {
          title: 'CareLoop task due today',
          body: 'A caregiving task is due today. Open CareLoop to view details.',
          url: APP_URL,
          tag: `task-reminder-${taskDoc.id}-${today}`,
        });
        await taskDoc.ref.set({ lastReminderDate: today }, { merge: true });
      }

      const appointments = await familyDoc.ref.collection('appointments')
        .where('date', '==', today)
        .get();

      for (const appointmentDoc of appointments.docs) {
        const appointment = appointmentDoc.data();
        if (!appointment.assignedToId || appointment.lastReminderDate === today) continue;
        await sendToUser(appointment.assignedToId, {
          title: 'CareLoop appointment today',
          body: `You have a CareLoop appointment today at ${appointment.time || 'the scheduled time'}. Open CareLoop to view details.`,
          url: APP_URL,
          tag: `appointment-reminder-${appointmentDoc.id}-${today}`,
        });
        await appointmentDoc.ref.set({ lastReminderDate: today }, { merge: true });
      }

      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const members = await familyDoc.ref.collection('members').get();
      const elders = members.docs.filter((member) => member.get('role') === 'elder');

      for (const elderDoc of elders) {
        const frequency = elderDoc.get('aiCheckInsPerDay') || 3;
        const slots = checkInSlots(frequency);
        const slotIndex = slots.findIndex((slot) => currentMinutes >= slot && currentMinutes < slot + 30);
        const slotKey = slotIndex >= 0 ? `${today}-${slotIndex}` : null;
        if (slotKey && elderDoc.get('lastAiCheckInSlot') !== slotKey) {
          await sendToUser(elderDoc.id, {
            title: 'CareLoop check-in',
            body: 'Hi, it is CareLoop. Ready for a quick friendly check-in?',
            url: APP_URL,
            tag: `ai-checkin-${slotKey}`,
          });
          await elderDoc.ref.set({ lastAiCheckInSlot: slotKey }, { merge: true });
        }
      }

      const medications = await familyDoc.ref.collection('medications').get();
      for (const medicationDoc of medications.docs) {
        const medication = medicationDoc.data();
        const reminderMinutes = minutesFromTime(medication.reminderTime);
        const reminderKey = `${today}-${medicationDoc.id}-${medication.reminderTime}`;
        if (currentMinutes < reminderMinutes || currentMinutes >= reminderMinutes + 30) continue;
        if (medication.lastReminderKey === reminderKey) continue;

        await Promise.all(elders.map((elderDoc) => sendToUser(elderDoc.id, {
          title: 'CareLoop medication reminder',
          body: 'It is time to check your medication reminder in CareLoop.',
          url: APP_URL,
          tag: `medication-${medicationDoc.id}-${today}`,
        })));

        await medicationDoc.ref.set({ lastReminderKey: reminderKey }, { merge: true });
      }
    }

    logger.info('CareLoop daily reminders processed', { date: today, familyCount: families.size });
  },
);
