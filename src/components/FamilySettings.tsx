import { useState, useEffect } from 'react';
import { BillingStatus, User, Family } from '../types';
import { Group, LogOut, Clipboard, Check, UserPlus, Crown, ExternalLink, ShieldCheck, Trash2, UserMinus } from 'lucide-react';
import { createBillingPortalSession, getBillingPortalLink, getMonthlyPremiumPriceLabel, isCareLoopAdmin, openPremiumCheckout } from '../services/billing';
import NotificationSettings from './NotificationSettings';
import { deleteMyCareLoopAccount, removeCareLoopFamilyMember, setCareLoopComplimentaryPremium } from '../services/account';
import { LanguageSwitcher } from '../i18n';

interface FamilySettingsProps {
  user: User;
  family: Family;
  billingStatus: BillingStatus;
  onLogout: () => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
}

export default function FamilySettings({ user, family, billingStatus, onLogout, apiFetch }: FamilySettingsProps) {
  const monthlyPremiumPrice = getMonthlyPremiumPriceLabel();
  const [copied, setCopied] = useState(false);
  const [familyMembers, setFamilyMembers] = useState<User[]>([]);
  const [billingLoading, setBillingLoading] = useState(false);
  const [billingError, setBillingError] = useState('');
  const [accountDeletionText, setAccountDeletionText] = useState('');
  const [accountDeletionError, setAccountDeletionError] = useState('');
  const [accountDeleting, setAccountDeleting] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState('');
  const [memberError, setMemberError] = useState('');
  const [caregiverType, setCaregiverType] = useState<'family' | 'professional'>(user.caregiverType || 'family');
  const [aiCheckInsPerDay, setAiCheckInsPerDay] = useState(String(user.aiCheckInsPerDay || 3));
  const [profileStatus, setProfileStatus] = useState('');
  const [premiumGrantEmail, setPremiumGrantEmail] = useState('');
  const [premiumGrantStatus, setPremiumGrantStatus] = useState('');
  const [premiumGrantLoading, setPremiumGrantLoading] = useState(false);

  useEffect(() => {
    const fetchFamily = async () => {
      try {
        const data = await apiFetch('/api/family/members');
        if (data.members) setFamilyMembers(data.members);
      } catch (err) {
        console.error('Failed to load family members', err);
      }
    };
    fetchFamily();
  }, [apiFetch]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(family.joinCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const portalLink = getBillingPortalLink();

  const formatBillingDate = (value: unknown) => {
    if (!value) return '';
    const maybeTimestamp = value as { toDate?: () => Date; seconds?: number };
    const date = maybeTimestamp.toDate?.()
      || (maybeTimestamp.seconds ? new Date(maybeTimestamp.seconds * 1000) : new Date(String(value)));
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  };

  const billingDate = formatBillingDate(billingStatus.currentPeriodEnd);
  const billingStatusLabel = billingStatus.billingStatus
    ? billingStatus.billingStatus.replace(/_/g, ' ')
    : billingStatus.isPremium ? 'active' : 'free';

  const handleManageBilling = async () => {
    setBillingLoading(true);
    setBillingError('');
    try {
      const url = await createBillingPortalSession();
      window.location.assign(url);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Billing management is not available yet.';
      if (portalLink) {
        window.location.assign(portalLink);
      } else {
        setBillingError(message);
      }
    } finally {
      setBillingLoading(false);
    }
  };

  const reloadMembers = async () => {
    const data = await apiFetch('/api/family/members');
    if (data.members) setFamilyMembers(data.members);
  };

  const handleDeleteAccount = async () => {
    setAccountDeletionError('');
    if (accountDeletionText.trim() !== 'DELETE') {
      setAccountDeletionError('Type DELETE to confirm account deletion.');
      return;
    }

    setAccountDeleting(true);
    try {
      await deleteMyCareLoopAccount();
      onLogout();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not delete your account yet.';
      setAccountDeletionError(message);
      setAccountDeleting(false);
    }
  };

  const handleRemoveMember = async (member: User) => {
    setMemberError('');
    if (!window.confirm(`Remove ${member.name} from ${family.name}? They will lose access to this care circle.`)) return;

    setRemovingMemberId(member.id);
    try {
      await removeCareLoopFamilyMember(member.id);
      await reloadMembers();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not remove this family member.';
      setMemberError(message);
    } finally {
      setRemovingMemberId('');
    }
  };

  const isFamilyOwner = family.ownerId === user.id;

  const handleSaveProfileSettings = async () => {
    setProfileStatus('');
    try {
      await apiFetch('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          caregiverType: user.role === 'caregiver' ? caregiverType : undefined,
          aiCheckInsPerDay: Number(aiCheckInsPerDay),
        }),
      });
      setProfileStatus('Settings saved.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save settings.';
      setProfileStatus(message);
    }
  };

  const handleComplimentaryPremium = async (enabled: boolean) => {
    setPremiumGrantStatus('');
    const email = premiumGrantEmail.trim().toLowerCase();
    if (!email) {
      setPremiumGrantStatus('Enter the CareLoop account email first.');
      return;
    }

    setPremiumGrantLoading(true);
    try {
      const result = await setCareLoopComplimentaryPremium(email, enabled);
      setPremiumGrantStatus(
        enabled
          ? `Complimentary Premium is now enabled for ${result.email}.`
          : `Complimentary Premium is now disabled for ${result.email}.`,
      );
      setPremiumGrantEmail('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update complimentary Premium.';
      setPremiumGrantStatus(message);
    } finally {
      setPremiumGrantLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Family Join Code and Info */}
      <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-6">
        <div className="pb-4 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
              <Group className="h-5 w-5 text-purple-700" />
              Family Group Configuration
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Active care group parameters and sync details.
            </p>
          </div>

          <button
            onClick={onLogout}
            id="logout-btn"
            className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>

        <div className="p-5 rounded-2xl bg-purple-50 border border-purple-100/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-purple-700 block">Current Care Group</span>
            <h3 className="font-display font-extrabold text-purple-950 text-lg">{family.name}</h3>
            <p className="text-xs text-slate-500">All chores, calendars, and medication lists are shared and synced inside this group.</p>
          </div>

          <div className="flex flex-col items-center sm:items-end gap-1.5 bg-white p-4 rounded-xl border border-purple-100/50 shadow-sm shrink-0 w-full sm:w-auto">
            <span className="text-[10px] uppercase font-bold text-slate-400 block text-center sm:text-right">Family Join Code</span>
            <div className="flex items-center gap-2">
              <span id="display-join-code" className="font-mono text-xl font-extrabold text-purple-950 tracking-wider">
                {family.joinCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-100 transition cursor-pointer"
                title="Copy Code"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Clipboard className="h-4 w-4" />}
              </button>
            </div>
            {copied && <span className="text-[9px] font-bold text-emerald-600">Copied to clipboard!</span>}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className={`rounded-xl p-2 ${billingStatus.isPremium ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-black text-slate-950">
                  CareLoop {billingStatus.isPremium ? 'Premium' : 'Free'}
                </h3>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {billingStatus.isPremium
                    ? `Unlimited family tasks and CareLoop Companion updates are enabled.${billingDate ? ` Current period ends ${billingDate}.` : ''} You can cancel or update payment anytime.`
                    : `${billingStatus.usage.tasks}/${billingStatus.limits.tasks} tasks used · ${billingStatus.usage.aiUpdatesToday}/${billingStatus.limits.aiUpdatesPerDay} AI updates used today.`}
                </p>
                <p className="mt-1 text-[10px] font-black uppercase tracking-wide text-slate-400">
                  Billing status: {billingStatusLabel}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {!billingStatus.isPremium && (
                <button
                  type="button"
                  onClick={() => openPremiumCheckout('monthly', { familyId: user.familyId, email: user.email })}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-xs font-black text-white hover:bg-teal-800"
                >
                  Upgrade - {monthlyPremiumPrice}
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
              {billingStatus.isPremium && (
                <button
                  type="button"
                  onClick={handleManageBilling}
                  disabled={billingLoading}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-black text-slate-950 hover:bg-slate-50"
                >
                  {billingLoading ? 'Opening...' : 'Manage billing'}
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          {billingError && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
              {billingError}
            </div>
          )}
        </div>

        <NotificationSettings user={user} />

        <div className="rounded-2xl border border-purple-100 bg-gradient-to-r from-purple-50 via-white to-teal-50 p-5">
          <h3 className="font-display text-base font-black text-purple-950">App language</h3>
          <p className="mt-1 text-xs font-semibold leading-5 text-slate-600">
            Choose the language CareLoop uses across the landing page, login, and web app.
          </p>
          <div className="mt-4">
            <LanguageSwitcher />
          </div>
        </div>

        {isCareLoopAdmin(user) && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
            <div className="flex items-start gap-3">
              <Crown className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div className="w-full">
                <h3 className="font-display text-base font-black text-slate-950">Admin Premium access</h3>
                <p className="mt-1 text-xs font-semibold leading-5 text-amber-950/80">
                  Grant or revoke complimentary Premium for a CareLoop user by account email. This does not charge them.
                </p>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="email"
                    value={premiumGrantEmail}
                    onChange={(event) => setPremiumGrantEmail(event.target.value)}
                    placeholder="user@example.com"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-amber-200 bg-white px-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-amber-200"
                  />
                  <button
                    type="button"
                    onClick={() => handleComplimentaryPremium(true)}
                    disabled={premiumGrantLoading}
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-amber-600 px-4 text-xs font-black text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    Grant Premium
                  </button>
                  <button
                    type="button"
                    onClick={() => handleComplimentaryPremium(false)}
                    disabled={premiumGrantLoading}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-amber-300 bg-white px-4 text-xs font-black text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                  >
                    Revoke
                  </button>
                </div>
                {premiumGrantStatus && (
                  <p className="mt-2 text-xs font-bold text-amber-950">{premiumGrantStatus}</p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-base font-black text-slate-950">CareLoop profile settings</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {user.role === 'caregiver' && (
              <div>
                <label htmlFor="caregiver-type" className="block text-xs font-black uppercase text-slate-500">
                  Caregiver type
                </label>
                <select
                  id="caregiver-type"
                  value={caregiverType}
                  onChange={(event) => setCaregiverType(event.target.value as 'family' | 'professional')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-900"
                >
                  <option value="family">Family caregiver - my own family</option>
                  <option value="professional">Professional caregiver - multiple families</option>
                </select>
              </div>
            )}

            <div>
              <label htmlFor="checkin-frequency" className="block text-xs font-black uppercase text-slate-500">
                Elder AI check-ins per day
              </label>
              <input
                id="checkin-frequency"
                type="number"
                min="1"
                max="6"
                value={aiCheckInsPerDay}
                onChange={(event) => setAiCheckInsPerDay(event.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-900"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveProfileSettings}
            className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-slate-950 px-4 text-xs font-black text-white hover:bg-teal-800"
          >
            Save profile settings
          </button>
          {profileStatus && <p className="mt-2 text-xs font-bold text-teal-800">{profileStatus}</p>}
        </div>

        <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <h3 className="font-display text-base font-black text-slate-950">Privacy and data controls</h3>
              <p className="mt-1 text-xs font-semibold leading-5 text-slate-600">
                Review how CareLoop handles account, family, care, AI, billing, and notification data.
              </p>
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 mr-2 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-teal-200 bg-white px-3 text-xs font-black text-teal-800 hover:bg-teal-50"
              >
                Open privacy policy
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-teal-200 bg-white px-3 text-xs font-black text-teal-800 hover:bg-teal-50"
              >
                Open terms
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Invite Guide */}
        <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-2">
          <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1">
            <UserPlus className="h-4 w-4 text-emerald-600" />
            How to invite family members:
          </h4>
          <ol className="list-decimal pl-5 text-xs text-slate-600 space-y-1">
            <li>Instruct other caregivers or the elderly parent to sign up at CareLoop.</li>
            <li>On their first login, tell them to select <strong>Option B: Join an Existing Family</strong>.</li>
            <li>Share the Join Code above with them. New care circles use longer codes that are harder to guess.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5">
          <div className="flex items-start gap-3">
            <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
            <div className="w-full">
              <h3 className="font-display text-base font-black text-rose-950">Delete account</h3>
              <p className="mt-1 text-xs font-semibold leading-5 text-rose-900/80">
                This removes your CareLoop account, notification tokens, and membership data. If you are the only member, the care circle data is also deleted.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  value={accountDeletionText}
                  onChange={(event) => setAccountDeletionText(event.target.value)}
                  placeholder="Type DELETE"
                  className="h-10 rounded-lg border border-rose-200 bg-white px-3 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-rose-200"
                />
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  disabled={accountDeleting}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 text-xs font-black text-white hover:bg-rose-800 disabled:opacity-60"
                >
                  {accountDeleting ? 'Deleting...' : 'Delete my account'}
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {accountDeletionError && (
                <p className="mt-2 text-xs font-bold text-rose-800">{accountDeletionError}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Active Members Directory */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
        <h3 className="font-display font-bold text-slate-900 text-base">Care Group Directory</h3>
        <p className="text-slate-500 text-xs">Active participants in the group.</p>
        {isFamilyOwner && (
          <p className="rounded-lg border border-teal-100 bg-teal-50 px-3 py-2 text-[11px] font-semibold leading-5 text-teal-900">
            You are the family owner. You can remove members who should no longer have access.
          </p>
        )}
        {memberError && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-800">
            {memberError}
          </p>
        )}

        <div className="space-y-3 pt-2">
          {familyMembers.map((member) => (
            <div
              key={member.id}
              className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-sm ${
                  member.role === 'elder' ? 'bg-emerald-100 text-emerald-800' :
                  member.role === 'observer' ? 'bg-rose-100 text-rose-800' :
                  'bg-purple-100 text-purple-800'
                }`}>
                  {member.name[0]}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    {member.name}
                    {member.id === user.id && (
                      <span className="bg-slate-200 text-slate-700 text-[8px] px-1.5 py-0.2 rounded font-semibold">You</span>
                    )}
                  </h4>
                  <p className="text-[10px] text-slate-500">{member.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                  member.role === 'elder'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    : member.role === 'observer'
                    ? 'bg-rose-50 text-rose-700 border border-rose-100'
                    : 'bg-purple-50 text-purple-700 border border-purple-100'
                }`}>
                  {member.role === 'elder' ? 'Elder' : member.role === 'observer' ? 'Observer' : 'Caregiver'}
                </span>
                {isFamilyOwner && member.id !== user.id && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(member)}
                    disabled={removingMemberId === member.id}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-100 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                    title={`Remove ${member.name}`}
                    aria-label={`Remove ${member.name}`}
                  >
                    <UserMinus className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
