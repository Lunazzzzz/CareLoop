import { useState, FormEvent } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { User, UserRole } from '../types';
import { auth } from '../firebase';
import { createElderProfile, createFamilyForUser, createUserProfile, getUserProfile, joinFamilyByCode } from '../services/firestoreApi';
import BrandLogo from './BrandLogo';
import { ArrowLeft, ArrowRight, Group, Heart, UserCheck } from 'lucide-react';
import { LanguageSwitcher } from '../i18n';

interface AuthProps {
  onAuthSuccess: (user: User) => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  initialUser?: User | null;
  onBack?: () => void | Promise<void>;
}

type SetupStep = 'family' | 'elderProfile';

export default function Auth({ onAuthSuccess, initialUser = null, onBack }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('caregiver');
  const [caregiverType, setCaregiverType] = useState<'family' | 'professional'>('family');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [tempUser, setTempUser] = useState<User | null>(initialUser);
  const [setupStep, setSetupStep] = useState<SetupStep>('family');
  const [familyName, setFamilyName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [elderName, setElderName] = useState('Maya Chen');
  const [elderAge, setElderAge] = useState('76');
  const [elderPreferences, setElderPreferences] = useState('Enjoys morning tea, gentle walks, soft foods, and video calls after dinner.');
  const [elderConditions, setElderConditions] = useState('Demo information only. Example: mild mobility support needs.');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        const credentials = await signInWithEmailAndPassword(auth, email, password);
        const profile = await getUserProfile(credentials.user.uid);
        if (!profile) {
          throw new Error('This Firebase account does not have a CareLoop profile yet. Please create an account from this app.');
        }

        if (profile.familyId) {
          onAuthSuccess(profile);
        } else {
          setTempUser(profile);
          setSetupStep('family');
        }
      } else {
        const credentials = await createUserWithEmailAndPassword(auth, email, password);
        const newUser: User = {
          id: credentials.user.uid,
          email,
          name,
          role,
          caregiverType: role === 'caregiver' ? caregiverType : undefined,
          aiCheckInsPerDay: role === 'elder' ? 3 : undefined,
        };
        await createUserProfile(newUser);
        setTempUser(newUser);
        setSetupStep('family');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFamily = async (e: FormEvent) => {
    e.preventDefault();
    if (!familyName.trim() || !tempUser) return;
    setError(null);
    setLoading(true);

    try {
      const data = await createFamilyForUser(tempUser, familyName.trim());
      setTempUser(data.user);
      setSetupStep('elderProfile');
    } catch (err: any) {
      setError(err.message || 'Failed to create family group');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinFamily = async (e: FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim() || !tempUser) return;
    setError(null);
    setLoading(true);

    try {
      const data = await joinFamilyByCode(tempUser, joinCode);
      onAuthSuccess(data.user);
    } catch (err: any) {
      setError(err.message || 'Failed to join family group');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateElderProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!tempUser?.familyId || !elderName.trim()) return;
    setError(null);
    setLoading(true);

    try {
      await createElderProfile(tempUser.familyId, {
        name: elderName.trim(),
        age: elderAge ? Number(elderAge) : undefined,
        basicPreferences: elderPreferences.trim(),
        optionalHealthConditions: elderConditions.trim(),
      });
      onAuthSuccess(tempUser);
    } catch (err: any) {
      setError(err.message || 'Failed to create older-adult profile');
    } finally {
      setLoading(false);
    }
  };

  if (tempUser && setupStep === 'elderProfile') {
    return (
      <div id="elder-profile-setup" className="careloop-safe-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full mx-auto space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
          <div className="flex items-center justify-between gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
            ) : <span />}
            <LanguageSwitcher compact />
          </div>
          <div className="text-center">
            <BrandLogo className="mx-auto h-16 w-16" showWordmark={false} />
            <h2 className="mt-4 text-3xl font-display font-bold text-slate-900">Older-adult profile</h2>
            <p className="mt-2 text-sm text-slate-600">
              Add fictional demo details for the person your care circle supports.
            </p>
          </div>

          {error && <div className="p-3 bg-rose-50 border-l-4 border-rose-500 rounded text-rose-700 text-sm">{error}</div>}

          <form onSubmit={handleCreateElderProfile} className="space-y-4">
            <div>
              <label htmlFor="elderName" className="block text-xs font-semibold text-slate-700 uppercase">
                Display Name
              </label>
              <input
                id="elderName"
                type="text"
                required
                value={elderName}
                onChange={(e) => setElderName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 text-sm"
              />
            </div>

            <div>
              <label htmlFor="elderAge" className="block text-xs font-semibold text-slate-700 uppercase">
                Age
              </label>
              <input
                id="elderAge"
                type="number"
                min="1"
                value={elderAge}
                onChange={(e) => setElderAge(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 text-sm"
              />
            </div>

            <div>
              <label htmlFor="elderPreferences" className="block text-xs font-semibold text-slate-700 uppercase">
                Preferences
              </label>
              <textarea
                id="elderPreferences"
                rows={3}
                value={elderPreferences}
                onChange={(e) => setElderPreferences(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 text-sm"
              />
            </div>

            <div>
              <label htmlFor="elderConditions" className="block text-xs font-semibold text-slate-700 uppercase">
                Demo Support Notes
              </label>
              <textarea
                id="elderConditions"
                rows={3}
                value={elderConditions}
                onChange={(e) => setElderConditions(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? 'Saving...' : 'Finish setup'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (tempUser) {
    return (
      <div id="auth-container" className="careloop-safe-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full mx-auto space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
          <div className="flex items-center justify-between gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
            ) : <span />}
            <LanguageSwitcher compact />
          </div>
          <div className="text-center">
            <div className="mx-auto h-12 w-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700">
              <Group className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-3xl font-display font-bold text-slate-900">Welcome, {tempUser.name}!</h2>
            <p className="mt-2 text-sm text-slate-600">
              Create your care circle, or join one with a code from another family member.
            </p>
          </div>

          {error && <div className="p-3 bg-rose-50 border-l-4 border-rose-500 rounded text-rose-700 text-sm">{error}</div>}

          <div className="space-y-6 pt-4">
            <form onSubmit={handleCreateFamily} className="space-y-4 p-4 bg-purple-50/50 rounded-xl border border-purple-100">
              <h3 className="font-semibold text-purple-950">Create a New Family Care Circle</h3>
              <p className="text-xs text-slate-600">
                Start with one private group. After this, you will create a fictional older-adult demo profile.
              </p>
              <div>
                <label htmlFor="familyName" className="block text-xs font-semibold text-slate-700 uppercase">
                  Care Circle Name
                </label>
                <input
                  id="familyName"
                  type="text"
                  required
                  placeholder="e.g. Chen Family Care"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-2 px-4 rounded-lg text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 disabled:opacity-50 transition cursor-pointer"
              >
                {loading ? 'Creating...' : 'Create Care Circle'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-xs font-semibold uppercase">Or</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <form onSubmit={handleJoinFamily} className="space-y-4 p-4 bg-emerald-50/50 rounded-xl border border-emerald-100">
              <h3 className="font-semibold text-emerald-950">Join an Existing Care Circle</h3>
              <p className="text-xs text-slate-600">Enter the 6-character join code shared by your family.</p>
              <div>
                <label htmlFor="joinCode" className="block text-xs font-semibold text-slate-700 uppercase">
                  Invitation Join Code
                </label>
                <input
                  id="joinCode"
                  type="text"
                  required
                  placeholder="e.g. Q8M2KJ"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 text-sm uppercase font-mono tracking-widest text-center"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-2 px-4 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
              >
                {loading ? 'Joining...' : 'Join Care Circle'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="auth-main" className="careloop-safe-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
        <div className="flex items-center justify-between gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          ) : <span />}
          <LanguageSwitcher compact />
        </div>
        <div className="text-center">
          <BrandLogo className="mx-auto h-20 w-20" showWordmark={false} />
          <h2 className="mt-6 text-4xl font-display font-extrabold text-slate-900 tracking-normal">CareLoop</h2>
          <p className="mt-2 text-sm text-slate-600 font-sans">
            AI-powered family caregiving coordination platform
          </p>
        </div>

        {error && <div className="p-3 bg-rose-50 border-l-4 border-rose-500 rounded text-rose-700 text-sm">{error}</div>}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 uppercase">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    placeholder="Luna Zhang"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 uppercase mb-2">What is your role?</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['caregiver', 'elder', 'observer'] as UserRole[]).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setRole(item)}
                        className={`py-2.5 px-2 rounded-xl border text-center font-semibold text-xs transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                          role === item
                            ? 'border-purple-600 bg-purple-50 text-purple-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {item === 'caregiver' ? <UserCheck className="h-4 w-4 mb-0.5" /> : <Heart className="h-4 w-4 mb-0.5" />}
                        {item === 'elder' ? 'Older Adult' : item === 'observer' ? 'Observer' : 'Caregiver'}
                      </button>
                    ))}
                  </div>
                </div>

                {role === 'caregiver' && (
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 uppercase mb-2">Caregiver type</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'family' as const, title: 'Family caregiver', copy: 'Only your own family.' },
                        { id: 'professional' as const, title: 'Professional', copy: 'Prepared for multiple families.' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setCaregiverType(item.id)}
                          className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                            caregiverType === item.id
                              ? 'border-purple-600 bg-purple-50 text-purple-950'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="block text-xs font-black">{item.title}</span>
                          <span className="mt-1 block text-[10px] font-semibold leading-4">{item.copy}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label htmlFor="email-addr" className="block text-xs font-semibold text-slate-700 uppercase">
                Email Address
              </label>
              <input
                id="email-addr"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <div>
              <label htmlFor="pass-code" className="block text-xs font-semibold text-slate-700 uppercase">
                Password
              </label>
              <input
                id="pass-code"
                type="password"
                required
                minLength={6}
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg shadow-sm text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Processing...' : isLogin ? 'Sign In to CareLoop' : 'Create Account'}
          </button>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
            }}
            className="text-sm font-semibold text-purple-700 hover:text-purple-800 transition cursor-pointer"
          >
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
          </button>
        </div>
      </div>
    </div>
  );
}
