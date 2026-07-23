import { useState, useEffect } from 'react';
import { User, Family } from '../types';
import { Group, LogOut, Clipboard, Check, UserCheck, Heart, UserPlus } from 'lucide-react';

interface FamilySettingsProps {
  user: User;
  family: Family;
  onLogout: () => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
}

export default function FamilySettings({ user, family, onLogout, apiFetch }: FamilySettingsProps) {
  const [copied, setCopied] = useState(false);
  const [familyMembers, setFamilyMembers] = useState<User[]>([]);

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

        {/* Invite Guide */}
        <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-2">
          <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1">
            <UserPlus className="h-4 w-4 text-emerald-600" />
            How to invite family members:
          </h4>
          <ol className="list-decimal pl-5 text-xs text-slate-600 space-y-1">
            <li>Instruct other caregivers or the elderly parent to sign up at CareLoop.</li>
            <li>On their first login, tell them to select <strong>Option B: Join an Existing Family</strong>.</li>
            <li>Share the 6-character Join Code above with them. Once submitted, they will automatically sync up with your group!</li>
          </ol>
        </div>
      </div>

      {/* Active Members Directory */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
        <h3 className="font-display font-bold text-slate-900 text-base">Care Group Directory</h3>
        <p className="text-slate-500 text-xs">Active participants in the group.</p>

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

              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                member.role === 'elder'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  : member.role === 'observer'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'bg-purple-50 text-purple-700 border border-purple-100'
              }`}>
                {member.role === 'elder' ? 'Elder' : member.role === 'observer' ? 'Observer' : 'Caregiver'}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
