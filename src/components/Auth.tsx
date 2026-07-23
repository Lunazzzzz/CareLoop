import { useState, FormEvent } from 'react';
import { User, UserRole } from '../types';
import { Heart, Key, UserCheck, Group, ArrowRight } from 'lucide-react';

interface AuthProps {
  onAuthSuccess: (user: User) => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
}

export default function Auth({ onAuthSuccess, apiFetch }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('caregiver');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Group join/create state
  const [tempUser, setTempUser] = useState<User | null>(null);
  const [familyName, setFamilyName] = useState('');
  const [joinCode, setJoinCode] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        if (data.error) throw new Error(data.error);

        if (data.user.familyId) {
          onAuthSuccess(data.user);
        } else {
          setTempUser(data.user);
        }
      } else {
        const data = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, name, role }),
        });
        if (data.error) throw new Error(data.error);
        setTempUser(data.user);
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
      const data = await apiFetch('/api/auth/family/create', {
        method: 'POST',
        headers: { 'x-user-id': tempUser.id },
        body: JSON.stringify({ familyName }),
      });
      if (data.error) throw new Error(data.error);
      onAuthSuccess(data.user);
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
      const data = await apiFetch('/api/auth/family/join', {
        method: 'POST',
        headers: { 'x-user-id': tempUser.id },
        body: JSON.stringify({ joinCode }),
      });
      if (data.error) throw new Error(data.error);
      onAuthSuccess(data.user);
    } catch (err: any) {
      setError(err.message || 'Failed to join family group');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Create or Join a family
  if (tempUser) {
    return (
      <div id="auth-container" className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full mx-auto space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700">
              <Group className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-3xl font-display font-bold text-slate-900">Welcome, {tempUser.name}!</h2>
            <p className="mt-2 text-sm text-slate-600">
              CareLoop coordinates everything inside family groups. Set up yours to continue.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border-l-4 border-rose-500 rounded text-rose-700 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-6 pt-4">
            {/* Create Family Option */}
            <form onSubmit={handleCreateFamily} className="space-y-4 p-4 bg-purple-50/50 rounded-xl border border-purple-100">
              <h3 className="font-semibold text-purple-950 flex items-center gap-2">
                <span className="p-1 rounded bg-purple-100 text-purple-700 text-xs">Option A</span>
                Create a New Family Group
              </h3>
              <p className="text-xs text-slate-600">
                Start a fresh care group. You will get a shareable invitation code to invite family members and the elder.
              </p>
              <div>
                <label htmlFor="familyName" className="block text-xs font-semibold text-slate-700 uppercase">
                  Family Group Name
                </label>
                <input
                  id="familyName"
                  type="text"
                  required
                  placeholder="e.g. Zhang Family Care"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-2 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 transition"
              >
                {loading ? 'Creating...' : 'Create Family'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-xs font-semibold uppercase">Or</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* Join Family Option */}
            <form onSubmit={handleJoinFamily} className="space-y-4 p-4 bg-emerald-50/50 rounded-xl border border-emerald-100">
              <h3 className="font-semibold text-emerald-950 flex items-center gap-2">
                <span className="p-1 rounded bg-emerald-100 text-emerald-700 text-xs">Option B</span>
                Join an Existing Family
              </h3>
              <p className="text-xs text-slate-600">
                If a caregiver has already configured your group, enter their 6-character invitation join code.
              </p>
              <div>
                <label htmlFor="joinCode" className="block text-xs font-semibold text-slate-700 uppercase">
                  Invitation Join Code
                </label>
                <input
                  id="joinCode"
                  type="text"
                  required
                  placeholder="e.g. ZHANG123"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent text-sm uppercase font-mono tracking-widest text-center"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-2 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 transition"
              >
                {loading ? 'Joining...' : 'Join Family Group'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Login or Register
  return (
    <div id="auth-main" className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
        <div className="text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-purple-100 flex items-center justify-center text-purple-700 shadow-sm">
            <Heart className="h-8 w-8 fill-purple-700" />
          </div>
          <h2 className="mt-6 text-4xl font-display font-extrabold text-slate-900 tracking-tight">CareLoop</h2>
          <p className="mt-2 text-sm text-slate-600 font-sans">
            AI-powered family caregiving coordination platform
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border-l-4 border-rose-500 rounded text-rose-700 text-sm">
            {error}
          </div>
        )}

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
                    className="mt-1 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent text-sm transition"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 uppercase mb-2">
                    What is your role?
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      id="role-caregiver"
                      onClick={() => setRole('caregiver')}
                      className={`py-2.5 px-2 rounded-xl border text-center font-semibold text-xs transition flex flex-col items-center justify-center gap-1 ${
                        role === 'caregiver'
                          ? 'border-purple-600 bg-purple-50 text-purple-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <UserCheck className="h-4 w-4 mb-0.5" />
                      Caregiver
                      <span className="text-[9px] font-normal text-slate-500 leading-tight">Primary Care</span>
                    </button>

                    <button
                      type="button"
                      id="role-elder"
                      onClick={() => setRole('elder')}
                      className={`py-2.5 px-2 rounded-xl border text-center font-semibold text-xs transition flex flex-col items-center justify-center gap-1 ${
                        role === 'elder'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Heart className="h-4 w-4 mb-0.5 text-emerald-600" />
                      Elder
                      <span className="text-[9px] font-normal text-slate-500 leading-tight">Receives Care</span>
                    </button>

                    <button
                      type="button"
                      id="role-observer"
                      onClick={() => setRole('observer')}
                      className={`py-2.5 px-2 rounded-xl border text-center font-semibold text-xs transition flex flex-col items-center justify-center gap-1 ${
                        role === 'observer'
                          ? 'border-rose-600 bg-rose-50 text-rose-950'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Heart className="h-4 w-4 mb-0.5 text-rose-500" />
                      Observer
                      <span className="text-[9px] font-normal text-slate-500 leading-tight">Family Member</span>
                    </button>
                  </div>
                </div>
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
                placeholder="luna.zhang@launchxsummer.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent text-sm transition"
              />
            </div>

            <div>
              <label htmlFor="pass-code" className="block text-xs font-semibold text-slate-700 uppercase flex justify-between">
                Password
                {isLogin && (
                  <span className="text-[10px] font-normal text-slate-400 lowercase">
                    Try "password" for seed accounts
                  </span>
                )}
              </label>
              <input
                id="pass-code"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent text-sm transition"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? 'Processing...' : isLogin ? 'Sign In to CareLoop' : 'Create Account'}
            </button>
          </div>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
            }}
            className="text-sm font-semibold text-purple-700 hover:text-purple-800 transition"
          >
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
          </button>
        </div>

        {isLogin && (
          <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100 text-xs text-purple-950 space-y-3">
            <p className="font-bold text-center text-purple-900 text-sm">✨ Demo Accounts (Zhang Family)</p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={async () => {
                  setEmail('elder@careloop.com');
                  setPassword('password');
                  setLoading(true);
                  try {
                    const data = await apiFetch('/api/auth/login', {
                      method: 'POST',
                      body: JSON.stringify({ email: 'elder@careloop.com', password: 'password' }),
                    });
                    if (data.error) throw new Error(data.error);
                    onAuthSuccess(data.user);
                  } catch (err: any) {
                    setError(err.message || 'Login failed');
                  } finally {
                    setLoading(false);
                  }
                }}
                className="flex items-center justify-between p-2.5 bg-emerald-100/60 hover:bg-emerald-200/60 border border-emerald-200 rounded-xl transition text-emerald-950 font-medium cursor-pointer"
              >
                <div className="text-left">
                  <div className="font-bold flex items-center gap-1.5 text-xs text-emerald-900">
                    <Heart className="h-3.5 w-3.5 text-emerald-700 fill-emerald-700" />
                    Lao Zhang (Elder)
                  </div>
                  <div className="text-[10px] text-emerald-700">elder@careloop.com</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 bg-white text-emerald-800 rounded-lg shadow-2xs">
                  Log in as Elder →
                </span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  setEmail('luna.zhang@launchxsummer.com');
                  setPassword('password');
                  setLoading(true);
                  try {
                    const data = await apiFetch('/api/auth/login', {
                      method: 'POST',
                      body: JSON.stringify({ email: 'luna.zhang@launchxsummer.com', password: 'password' }),
                    });
                    if (data.error) throw new Error(data.error);
                    onAuthSuccess(data.user);
                  } catch (err: any) {
                    setError(err.message || 'Login failed');
                  } finally {
                    setLoading(false);
                  }
                }}
                className="flex items-center justify-between p-2.5 bg-purple-100/60 hover:bg-purple-200/60 border border-purple-200 rounded-xl transition text-purple-950 font-medium cursor-pointer"
              >
                <div className="text-left">
                  <div className="font-bold flex items-center gap-1.5 text-xs text-purple-900">
                    <UserCheck className="h-3.5 w-3.5 text-purple-700" />
                    Luna Zhang (Caregiver)
                  </div>
                  <div className="text-[10px] text-purple-700">luna.zhang@launchxsummer.com</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 bg-white text-purple-800 rounded-lg shadow-2xs">
                  Log in as Caregiver →
                </span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  setEmail('mei@careloop.com');
                  setPassword('password');
                  setLoading(true);
                  try {
                    const data = await apiFetch('/api/auth/login', {
                      method: 'POST',
                      body: JSON.stringify({ email: 'mei@careloop.com', password: 'password' }),
                    });
                    if (data.error) throw new Error(data.error);
                    onAuthSuccess(data.user);
                  } catch (err: any) {
                    setError(err.message || 'Login failed');
                  } finally {
                    setLoading(false);
                  }
                }}
                className="flex items-center justify-between p-2.5 bg-rose-100/60 hover:bg-rose-200/60 border border-rose-200 rounded-xl transition text-rose-950 font-medium cursor-pointer"
              >
                <div className="text-left">
                  <div className="font-bold flex items-center gap-1.5 text-xs text-rose-900">
                    <Heart className="h-3.5 w-3.5 text-rose-600 fill-rose-600" />
                    Mei Zhang (Non-Caregiver Child / Observer)
                  </div>
                  <div className="text-[10px] text-rose-700">mei@careloop.com</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 bg-white text-rose-800 rounded-lg shadow-2xs">
                  Log in as Observer →
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
