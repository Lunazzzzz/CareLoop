import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import { AICareSummary, Appointment, AvailabilityBlock, BillingStatus, Family, FamilyLoveNote, FamilyMessage, Medication, PinnedInfo, Task, User } from '../types';
import { defaultBillingStatus, FREE_AI_DAILY_UPDATE_LIMIT, FREE_TASK_LIMIT } from './billing';
import { decryptFields, encryptFields } from './encryption';

const generateJoinCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(14);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
};

const readJsonBody = (options: RequestInit) => {
  if (!options.body || typeof options.body !== 'string') return {};
  return JSON.parse(options.body);
};

const withoutUndefined = <T extends Record<string, any>>(value: T): T => {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as T;
};

const docWithId = <T>(snapshot: any): T => {
  return { id: snapshot.id, ...snapshot.data() } as T;
};

const getFamilyRef = (familyId: string) => doc(db, 'families', familyId);
const getFamilyCollection = (familyId: string, name: string) => collection(db, 'families', familyId, name);
const sensitiveFieldsByCollection: Record<string, string[]> = {
  appointments: ['doctorType'],
  availability: ['note'],
  elderProfiles: ['name', 'basicPreferences', 'optionalHealthConditions'],
  medications: ['name', 'dosage', 'frequency'],
  messages: ['message'],
  tasks: ['name'],
  updates: ['message', 'summary'],
};

async function getEncryptionContext(familyId: string) {
  const family = await getFamily(familyId);
  return { familyId, joinCode: family?.joinCode };
}

async function encryptFamilyRecord<T extends Record<string, any>>(familyId: string, collectionName: string, value: T) {
  const fields = sensitiveFieldsByCollection[collectionName] || [];
  if (!fields.length) return value;
  return encryptFields(value, fields, await getEncryptionContext(familyId));
}

async function decryptFamilyRecord<T extends Record<string, any>>(familyId: string, collectionName: string, value: T) {
  const fields = sensitiveFieldsByCollection[collectionName] || [];
  if (!fields.length) return value;
  return decryptFields(value, fields, await getEncryptionContext(familyId));
}

export async function getUserProfile(userId: string): Promise<User | null> {
  const snapshot = await getDoc(doc(db, 'users', userId));
  if (!snapshot.exists()) return null;
  return docWithId<User>(snapshot);
}

export async function getFamily(familyId: string): Promise<Family | null> {
  const snapshot = await getDoc(getFamilyRef(familyId));
  if (!snapshot.exists()) return null;
  return docWithId<Family>(snapshot);
}

export async function createUserProfile(user: User) {
  await setDoc(doc(db, 'users', user.id), withoutUndefined(user));
  return user;
}

export async function createFamilyForUser(user: User, familyName: string) {
  const familyDoc = doc(collection(db, 'families'));
  const family: Family = {
    id: familyDoc.id,
    name: familyName,
    joinCode: generateJoinCode(),
    plan: 'free',
  };

  const updatedUser: User = { ...user, familyId: family.id };
  await setDoc(familyDoc, { ...family, ownerId: user.id, createdAt: serverTimestamp() });
  await setDoc(doc(db, 'familyInvites', family.joinCode), {
    familyId: family.id,
    familyName: family.name,
    createdAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'users', user.id), withoutUndefined(updatedUser), { merge: true });
  await setDoc(doc(db, 'families', family.id, 'members', user.id), withoutUndefined({
    ...updatedUser,
    joinCode: family.joinCode,
  }));

  return { family, user: updatedUser };
}

export async function joinFamilyByCode(user: User, joinCode: string) {
  const normalizedCode = joinCode.trim().toUpperCase();
  const inviteSnapshot = await getDoc(doc(db, 'familyInvites', normalizedCode));
  if (!inviteSnapshot.exists()) throw new Error('Family not found with this join code');

  const { familyId, familyName } = inviteSnapshot.data() as { familyId: string; familyName?: string };
  const updatedUser: User = { ...user, familyId };
  await setDoc(doc(db, 'families', familyId, 'members', user.id), withoutUndefined({
    ...updatedUser,
    joinCode: normalizedCode,
  }));
  await setDoc(doc(db, 'users', user.id), withoutUndefined(updatedUser), { merge: true });

  const family = await getFamily(familyId);
  if (!family) {
    return {
      family: {
        id: familyId,
        name: familyName || 'Family Care Circle',
        joinCode: normalizedCode,
        plan: 'free',
      } as Family,
      user: updatedUser,
    };
  }

  return { family, user: updatedUser };
}

export async function createElderProfile(familyId: string, profile: { name: string; age?: number; basicPreferences?: string; optionalHealthConditions?: string }) {
  const profileRef = doc(collection(db, 'families', familyId, 'elderProfiles'));
  const elderProfile = withoutUndefined({
    id: profileRef.id,
    ...profile,
    createdAt: serverTimestamp(),
  });
  await setDoc(profileRef, await encryptFamilyRecord(familyId, 'elderProfiles', elderProfile));
  return { id: profileRef.id, ...profile };
}

async function getFamilyMembers(familyId: string) {
  const snapshot = await getDocs(getFamilyCollection(familyId, 'members'));
  return snapshot.docs.map((item) => docWithId<User>(item));
}

async function memberName(familyId: string, userId?: string) {
  if (!userId) return undefined;
  const snapshot = await getDoc(doc(db, 'families', familyId, 'members', userId));
  return snapshot.exists() ? (snapshot.data() as User).name : undefined;
}

async function chooseBestCaregiver(familyId: string, date?: string, startTime?: string) {
  const [members, tasks, availability] = await Promise.all([
    getFamilyMembers(familyId),
    listFamilyItems<Task>(familyId, 'tasks'),
    listFamilyItems<AvailabilityBlock>(familyId, 'availability'),
  ]);

  const caregivers = members.filter((member) => member.role === 'caregiver');
  const candidates = caregivers.length ? caregivers : members;
  const targetDate = date || new Date().toISOString().slice(0, 10);
  const targetMinutes = startTime ? toMinutes(startTime) : null;

  const scored = candidates.map((member) => {
    const workload = tasks.filter((task) => !task.completed && task.assignedToId === member.id).length;
    const unavailable = availability.some((block) => {
      if (block.userId !== member.id || block.date !== targetDate) return false;
      if (targetMinutes === null) return true;
      return targetMinutes >= toMinutes(block.startTime) && targetMinutes < toMinutes(block.endTime);
    });

    return {
      member,
      score: (unavailable ? 1000 : 0) + workload + (member.caregiverType === 'professional' ? 0.25 : 0),
    };
  });

  return scored.sort((a, b) => a.score - b.score)[0]?.member || null;
}

function toMinutes(value?: string) {
  if (!value) return 0;
  const [hour, minute] = value.split(':').map(Number);
  return (hour || 0) * 60 + (minute || 0);
}

async function listFamilyItems<T>(familyId: string, collectionName: string) {
  const snapshot = await getDocs(getFamilyCollection(familyId, collectionName));
  const records = snapshot.docs.map((item) => {
    const data = docWithId<any>(item);
    Object.keys(data).forEach((key) => {
      if (data[key] === null) delete data[key];
    });
    return data as T;
  });
  return Promise.all(records.map((record) => decryptFamilyRecord(familyId, collectionName, record as Record<string, any>) as Promise<T>));
}

async function listUpdates(familyId: string) {
  const snapshot = await getDocs(getFamilyCollection(familyId, 'updates'));
  const context = await getEncryptionContext(familyId);
  const updates = await Promise.all(snapshot.docs.map(async (item) => {
    const data = item.data();
    const summary = await decryptFields({ summary: data.summary }, ['summary'], context);
    return {
      summary: summary.summary,
      timestamp: data.timestamp || data.createdAt?.toDate?.().toISOString?.() || new Date().toISOString(),
    } as AICareSummary;
  }));
  return updates.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function getBillingStatusForFamily(familyId: string, user?: User | null): Promise<BillingStatus> {
  const family = await getFamily(familyId);
  const status = defaultBillingStatus(family, user);
  const [tasks, updates] = await Promise.all([
    listFamilyItems<Task>(familyId, 'tasks'),
    listFamilyItems<any>(familyId, 'updates'),
  ]);
  const today = todayKey();
  const aiUpdatesToday = updates.filter((update) => {
    if (update.type === 'note') return false;
    const timestamp = update.timestamp || update.createdAt?.toDate?.().toISOString?.();
    return typeof timestamp === 'string' && timestamp.startsWith(today);
  }).length;

  return {
    ...status,
    usage: {
      tasks: tasks.length,
      aiUpdatesToday,
    },
  };
}

async function ensureTaskQuota(familyId: string, user?: User | null) {
  const status = await getBillingStatusForFamily(familyId, user);
  if (status.isPremium) return status;
  if (status.usage.tasks >= FREE_TASK_LIMIT) {
    throw new Error(`Free families can create up to ${FREE_TASK_LIMIT} tasks. Upgrade to Premium for unlimited caregiving tasks.`);
  }
  return status;
}

async function ensureAiUpdateQuota(familyId: string, user?: User | null) {
  const status = await getBillingStatusForFamily(familyId, user);
  if (status.isPremium) return status;
  if (status.usage.aiUpdatesToday >= FREE_AI_DAILY_UPDATE_LIMIT) {
    throw new Error(`Free families can use ${FREE_AI_DAILY_UPDATE_LIMIT} CareLoop Companion updates per day. Upgrade to Premium for unlimited AI support.`);
  }
  return status;
}

async function addUpdate(familyId: string, summary: string) {
  const timestamp = new Date().toISOString();
  await addDoc(getFamilyCollection(familyId, 'updates'), await encryptFamilyRecord(familyId, 'updates', { summary, timestamp, source: 'ai', createdAt: serverTimestamp() }));
  return { summary, timestamp };
}

function ensureFamily(user: User) {
  if (!user.familyId) throw new Error('User must belong to a family');
  return user.familyId;
}

export async function firestoreApiFetch(user: User | null, url: string, options: RequestInit = {}) {
  if (!user) throw new Error('You must be logged in to access CareLoop data');
  const method = (options.method || 'GET').toUpperCase();
  const body = readJsonBody(options);
  const familyId = ensureFamily(user);

  if (url === '/api/family/members' && method === 'GET') {
    return { members: await getFamilyMembers(familyId) };
  }

  if (url === '/api/users/me' && method === 'PATCH') {
    const allowed: Partial<User> = {};
    if (typeof body.name === 'string' && body.name.trim()) allowed.name = body.name.trim();
    if (body.caregiverType === 'family' || body.caregiverType === 'professional') allowed.caregiverType = body.caregiverType;
    if (Number.isFinite(Number(body.aiCheckInsPerDay))) {
      allowed.aiCheckInsPerDay = Math.min(6, Math.max(1, Number(body.aiCheckInsPerDay)));
    }

    await setDoc(doc(db, 'users', user.id), withoutUndefined(allowed), { merge: true });
    await setDoc(doc(db, 'families', familyId, 'members', user.id), withoutUndefined(allowed), { merge: true });
    return { user: { ...user, ...allowed } };
  }

  if (url === '/api/billing/status' && method === 'GET') {
    return { billing: await getBillingStatusForFamily(familyId, user) };
  }

  if (url === '/api/medications' && method === 'GET') {
    return { medications: await listFamilyItems<Medication>(familyId, 'medications') };
  }

  if (url === '/api/medications' && method === 'POST') {
    const medRef = doc(collection(db, 'families', familyId, 'medications'));
    const medication = withoutUndefined<Medication>({
      id: medRef.id,
      familyId,
      name: body.name,
      dosage: body.dosage,
      frequency: body.frequency,
      reminderTime: body.reminderTime,
    });
    await setDoc(medRef, await encryptFamilyRecord(familyId, 'medications', medication));
    return { medication };
  }

  if (url.match(/^\/api\/medications\/[^/]+\/taken$/) && method === 'POST') {
    const medicationId = url.split('/')[3];
    await updateDoc(doc(db, 'families', familyId, 'medications', medicationId), {
      lastTakenAt: new Date().toISOString(),
      lastConfirmedBy: user.name,
    });
    return { success: true };
  }

  if (url.startsWith('/api/medications/') && method === 'DELETE') {
    await deleteDoc(doc(db, 'families', familyId, 'medications', url.split('/').pop()!));
    return { success: true };
  }

  if (url === '/api/appointments' && method === 'GET') {
    return { appointments: await listFamilyItems<Appointment>(familyId, 'appointments') };
  }

  if (url === '/api/appointments' && method === 'POST') {
    const appointmentRef = doc(collection(db, 'families', familyId, 'appointments'));
    const autoAssignee = body.assignedToId === 'auto'
      ? await chooseBestCaregiver(familyId, body.date, body.time)
      : null;
    const finalAssignedToId = autoAssignee?.id || body.assignedToId;
    const assignedToName = autoAssignee?.name || await memberName(familyId, finalAssignedToId);
    const appointment = withoutUndefined<Appointment>({
      id: appointmentRef.id,
      familyId,
      date: body.date,
      time: body.time,
      doctorType: body.doctorType,
      assignedToId: finalAssignedToId === 'auto' ? undefined : finalAssignedToId,
      assignedToName,
    });
    await setDoc(appointmentRef, await encryptFamilyRecord(familyId, 'appointments', appointment));
    return { appointment };
  }

  if (url.match(/^\/api\/appointments\/[^/]+\/assign$/) && method === 'POST') {
    const appointmentId = url.split('/')[3];
    const assignedToName = await memberName(familyId, body.assignedToId);
    await updateDoc(doc(db, 'families', familyId, 'appointments', appointmentId), {
      assignedToId: body.assignedToId || null,
      assignedToName: assignedToName || null,
    });
    return { success: true };
  }

  if (url.startsWith('/api/appointments/') && method === 'DELETE') {
    await deleteDoc(doc(db, 'families', familyId, 'appointments', url.split('/').pop()!));
    return { success: true };
  }

  if (url === '/api/tasks' && method === 'GET') {
    return { tasks: await listFamilyItems<Task>(familyId, 'tasks') };
  }

  if (url === '/api/tasks' && method === 'POST') {
    await ensureTaskQuota(familyId, user);
    const taskRef = doc(collection(db, 'families', familyId, 'tasks'));
    const autoAssignee = body.assignedToId === 'auto'
      ? await chooseBestCaregiver(familyId, body.dueDate)
      : null;
    const finalAssignedToId = autoAssignee?.id || body.assignedToId;
    const assignedToName = autoAssignee?.name || await memberName(familyId, finalAssignedToId);
    const task = withoutUndefined<Task>({
      id: taskRef.id,
      familyId,
      name: body.name,
      dueDate: body.dueDate,
      completed: false,
      assignedToId: finalAssignedToId === 'auto' ? undefined : finalAssignedToId,
      assignedToName,
      requestedBy: body.requestedBy || undefined,
      assignmentStatus: finalAssignedToId ? 'requested' : 'unassigned',
    });
    await setDoc(taskRef, await encryptFamilyRecord(familyId, 'tasks', task));
    return { task };
  }

  if (url.match(/^\/api\/tasks\/[^/]+$/) && method === 'PATCH') {
    const taskId = url.split('/').pop()!;
    await updateDoc(doc(db, 'families', familyId, 'tasks', taskId), await encryptFamilyRecord(familyId, 'tasks', withoutUndefined({
      name: body.name,
      dueDate: body.dueDate,
    })));
    return { success: true };
  }

  if (url.match(/^\/api\/tasks\/[^/]+\/toggle$/) && method === 'POST') {
    await updateDoc(doc(db, 'families', familyId, 'tasks', url.split('/')[3]), { completed: !!body.completed });
    return { success: true };
  }

  if (url.match(/^\/api\/tasks\/[^/]+\/assign$/) && method === 'POST') {
    const taskId = url.split('/')[3];
    const assignedToName = await memberName(familyId, body.assignedToId);
    await updateDoc(doc(db, 'families', familyId, 'tasks', taskId), {
      assignedToId: body.assignedToId || null,
      assignedToName: assignedToName || null,
    });
    return { success: true };
  }

  if (url.startsWith('/api/tasks/') && method === 'DELETE') {
    await deleteDoc(doc(db, 'families', familyId, 'tasks', url.split('/').pop()!));
    return { success: true };
  }

  if (url === '/api/notes' && method === 'GET') {
    const snapshot = await getDocs(query(getFamilyCollection(familyId, 'updates'), where('type', '==', 'note')));
    const notes = snapshot.docs
      .map((item) => docWithId<FamilyLoveNote>(item));
    const decryptedNotes = await Promise.all(notes.map((note) => decryptFamilyRecord(familyId, 'updates', note as unknown as Record<string, any>) as Promise<FamilyLoveNote>));
    return {
      notes: decryptedNotes.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    };
  }

  if (url === '/api/notes' && method === 'POST') {
    const noteRef = doc(collection(db, 'families', familyId, 'updates'));
    const note: FamilyLoveNote & { type: string } = {
      id: noteRef.id,
      type: 'note',
      familyId,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      message: body.message,
      timestamp: new Date().toISOString(),
    };
    await setDoc(noteRef, await encryptFamilyRecord(familyId, 'updates', note));
    return { note };
  }

  if (url === '/api/availability' && method === 'GET') {
    return { availability: await listFamilyItems<AvailabilityBlock>(familyId, 'availability') };
  }

  if (url === '/api/availability' && method === 'POST') {
    const blockRef = doc(collection(db, 'families', familyId, 'availability'));
    const block = withoutUndefined<AvailabilityBlock>({
      id: blockRef.id,
      familyId,
      userId: user.id,
      userName: user.name,
      date: body.date,
      startTime: body.startTime,
      endTime: body.endTime,
      note: body.note,
    });
    await setDoc(blockRef, await encryptFamilyRecord(familyId, 'availability', block));
    return { availability: block };
  }

  if (url.startsWith('/api/availability/') && method === 'DELETE') {
    await deleteDoc(doc(db, 'families', familyId, 'availability', url.split('/').pop()!));
    return { success: true };
  }

  if (url === '/api/messages' && method === 'GET') {
    const messages = await listFamilyItems<FamilyMessage>(familyId, 'messages');
    return { messages: messages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()) };
  }

  if (url === '/api/messages' && method === 'POST') {
    const messageRef = doc(collection(db, 'families', familyId, 'messages'));
    const message: FamilyMessage = {
      id: messageRef.id,
      familyId,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      message: body.message,
      timestamp: new Date().toISOString(),
      source: 'user',
    };
    await setDoc(messageRef, await encryptFamilyRecord(familyId, 'messages', message));
    return { message };
  }

  if (url === '/api/pinned-info' && method === 'GET') {
    const snapshot = await getDoc(doc(db, 'families', familyId, 'meta', 'pinnedInfo'));
    return {
      pinnedInfo: snapshot.exists()
        ? await decryptFields(snapshot.data() as PinnedInfo, ['text'], await getEncryptionContext(familyId))
        : { text: 'Important family reminders will appear here.', updatedByName: 'CareLoop' },
    };
  }

  if (url === '/api/pinned-info' && method === 'PUT') {
    const pinnedInfo: PinnedInfo = {
      text: body.text || '',
      updatedAt: new Date().toISOString(),
      updatedByName: user.name,
    };
    await setDoc(doc(db, 'families', familyId, 'meta', 'pinnedInfo'), await encryptFields(pinnedInfo, ['text'], await getEncryptionContext(familyId)));
    return { pinnedInfo };
  }

  if (url === '/api/summaries' && method === 'GET') {
    const updates = await listUpdates(familyId);
    return { summaries: updates.filter((item: any) => item.summary) };
  }

  if (url === '/api/summaries/generate' && method === 'POST') {
    await ensureAiUpdateQuota(familyId, user);
    if (body.manualSummary) return { summary: await addUpdate(familyId, body.manualSummary) };
    const [tasks, appointments, medications] = await Promise.all([
      listFamilyItems<Task>(familyId, 'tasks'),
      listFamilyItems<Appointment>(familyId, 'appointments'),
      listFamilyItems<Medication>(familyId, 'medications'),
    ]);
    const pending = tasks.filter((task) => !task.completed).length;
    const summary = `CareLoop update:\n- ${pending} open caregiving task${pending === 1 ? '' : 's'}.\n- ${appointments.length} appointment${appointments.length === 1 ? '' : 's'} on the shared calendar.\n- ${medications.length} medication reminder${medications.length === 1 ? '' : 's'} configured.\n\nInformation is user-provided and should be verified with healthcare professionals.`;
    return { summary: await addUpdate(familyId, summary) };
  }

  throw new Error(`Unsupported CareLoop data request: ${method} ${url}`);
}
