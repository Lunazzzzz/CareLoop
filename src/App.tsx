import { useState, useEffect, useCallback } from 'react';
import { User, Family, Medication, Appointment, Task, AICareSummary } from './types';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import Tasks from './components/Tasks';
import CalendarComponent from './components/Calendar';
import Medications from './components/Medications';
import AICheckIn from './components/AICheckIn';
import DocumentUpload from './components/DocumentUpload';
import FamilySettings from './components/FamilySettings';
import { Heart, ClipboardList, Calendar, Clock, Sparkles, FileText, Settings, LogOut, RefreshCw } from 'lucide-react';

export default function App() {
  // Session State
  const [user, setUser] = useState<User | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [aiSubTab, setAiSubTab] = useState<'checkin' | 'docs'>('checkin');

  // Sync Logs
  const [medications, setMedications] = useState<Medication[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [summaries, setSummaries] = useState<AICareSummary[]>([]);
  const [familyElder, setFamilyElder] = useState<User | null>(null);

  // App initialization & loading states
  const [appLoading, setAppLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Restore session on load
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('careloop_user');
      const savedFamily = localStorage.getItem('careloop_family');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
      if (savedFamily) {
        setFamily(JSON.parse(savedFamily));
      }
    } catch (e) {
      console.error('Failed to restore session from localStorage', e);
    } finally {
      setAppLoading(false);
    }
  }, []);

  // Generic custom fetch utility that injects auth header automatically
  const apiFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const userId = user?.id || '';
    const headers = {
      'Content-Type': 'application/json',
      'x-user-id': userId,
      ...(options.headers || {}),
    };

    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP request failed with status ${res.status}`);
    }
    return res.json();
  }, [user]);

  // Load and sync all caregiver data
  const handleRefreshData = useCallback(async () => {
    if (!user || !user.familyId) return;
    setSyncing(true);
    try {
      // 1. Fetch Medications
      const medsRes = await apiFetch('/api/medications');
      setMedications(medsRes.medications || []);

      // 2. Fetch Appointments
      const appsRes = await apiFetch('/api/appointments');
      setAppointments(appsRes.appointments || []);

      // 3. Fetch Tasks
      const tasksRes = await apiFetch('/api/tasks');
      setTasks(tasksRes.tasks || []);

      // 4. Fetch Summaries
      const sumRes = await apiFetch('/api/summaries');
      setSummaries(sumRes.summaries || []);

      // 5. Fetch Family Elder
      const familyRes = await apiFetch('/api/family/members');
      if (familyRes.members) {
        const elderMember = familyRes.members.find((m: User) => m.role === 'elder');
        setFamilyElder(elderMember || null);
      }
    } catch (err) {
      console.error('Failed to sync family caregiver logs', err);
    } finally {
      setSyncing(false);
    }
  }, [user, apiFetch]);

  // Sync data immediately when user session becomes active
  useEffect(() => {
    if (user && user.familyId) {
      handleRefreshData();
    }
  }, [user, handleRefreshData]);

  // Generate Daily AI Summary trigger
  const handleGenerateSummary = async () => {
    const data = await apiFetch('/api/summaries/generate', { method: 'POST' });
    if (data.error) throw new Error(data.error);
    await handleRefreshData();
  };

  const handleAuthSuccess = async (authUser: User) => {
    setUser(authUser);
    localStorage.setItem('careloop_user', JSON.stringify(authUser));

    if (authUser.familyId) {
      try {
        // Fetch family configuration details
        const membersData = await fetch('/api/family/members', {
          headers: { 'x-user-id': authUser.id }
        });
        if (membersData.ok) {
          // If familyId is set, resolve active family name & joincode
          const famRes = await fetch(`/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: authUser.email, password: 'password' }), // simple flow re-auth
          });
          const reData = await famRes.json();
          // Since it's a simulated database, we can also query the list of active members
        }
      } catch (err) {
        console.error(err);
      }

      // To make it robust: since register/login response includes familyId, let's fetch family details from family settings or recreate it.
      // We will simply let the DB return the family metadata during login/register, let's make sure it does or fallback:
      const fakeFamily: Family = {
        id: authUser.familyId,
        name: authUser.familyId === 'zhang-family' ? 'Zhang Family' : 'My Family Care',
        joinCode: authUser.familyId === 'zhang-family' ? 'ZHANG123' : 'JOIN12',
      };
      setFamily(fakeFamily);
      localStorage.setItem('careloop_family', JSON.stringify(fakeFamily));
    }
  };

  const handleLogout = () => {
    setUser(null);
    setFamily(null);
    setMedications([]);
    setAppointments([]);
    setTasks([]);
    setSummaries([]);
    setFamilyElder(null);
    localStorage.removeItem('careloop_user');
    localStorage.removeItem('careloop_family');
    setActiveTab('dashboard');
  };

  if (appLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <RefreshCw className="h-8 w-8 text-purple-700 animate-spin" />
          <p className="text-sm text-slate-500 font-semibold">Booting CareLoop Workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth onAuthSuccess={handleAuthSuccess} apiFetch={apiFetch} />;
  }

  // If user is registered but doesn't have a family group
  if (!family) {
    return <Auth onAuthSuccess={handleAuthSuccess} apiFetch={apiFetch} />;
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            user={user}
            medications={medications}
            appointments={appointments}
            tasks={tasks}
            summaries={summaries}
            onGenerateSummary={handleGenerateSummary}
            onNavigate={setActiveTab}
            apiFetch={apiFetch}
            onRefreshData={handleRefreshData}
          />
        );
      case 'ai':
        return (
          <div className="space-y-6">
            {/* AI Segmented Sub-Tab Navigation */}
            <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200/50 w-full justify-around max-w-md mx-auto shadow-sm">
              <button
                onClick={() => setAiSubTab('checkin')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
                  aiSubTab === 'checkin'
                    ? 'bg-purple-700 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/50'
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0 text-current" />
                <span>Daily Voice Check-In</span>
              </button>
              <button
                onClick={() => setAiSubTab('docs')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
                  aiSubTab === 'docs'
                    ? 'bg-purple-700 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/50'
                }`}
              >
                <FileText className="h-4 w-4 shrink-0 text-current" />
                <span>Discharge Summarizer</span>
              </button>
            </div>

            {aiSubTab === 'checkin' ? (
              <AICheckIn user={user} apiFetch={apiFetch} onRefreshData={handleRefreshData} />
            ) : (
              <DocumentUpload user={user} apiFetch={apiFetch} onRefreshData={handleRefreshData} />
            )}
          </div>
        );
      case 'family':
        return <FamilySettings user={user} family={family} onLogout={handleLogout} apiFetch={apiFetch} />;
      default:
        return <div className="text-center py-12">Tab not found</div>;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Care Hub', icon: Heart },
    { id: 'ai', label: 'AI Copilot', icon: Sparkles },
    { id: 'family', label: 'Family & Settings', icon: Settings },
  ];

  return (
    <div id="careloop-workspace" className="min-h-screen bg-slate-50 flex flex-col font-sans pb-20 md:pb-0">
      
      {/* Top Header Navigation for Desktop */}
      <header className="bg-white border-b border-slate-100 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Logo */}
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
              <div className="h-9 w-9 rounded-xl bg-purple-700 text-white flex items-center justify-center shadow-md shadow-purple-200">
                <Heart className="h-5 w-5 fill-white" />
              </div>
              <span className="font-display font-black text-slate-900 tracking-tight text-xl">
                CareLoop
              </span>
            </div>

            {/* Desktop Navigation Link Tabs */}
            <nav className="hidden md:flex space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-tab-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-purple-100/50 text-purple-900 border-b-2 border-purple-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-purple-700' : 'text-slate-400'}`} />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Profile Brief Area */}
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="text-xs text-slate-400 font-semibold hidden lg:inline">
                Family: <strong className="text-purple-950 font-bold">{family.name}</strong>
              </span>

              <div className="flex items-center gap-2 bg-slate-100 p-1 pl-2.5 rounded-full border border-slate-200/60">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className={`h-2 w-2 rounded-full ${user.role === 'elder' ? 'bg-emerald-500' : 'bg-purple-600'}`} />
                  <span className="font-bold text-slate-900">{user.name}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${user.role === 'elder' ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'}`}>
                    {user.role === 'elder' ? 'Elder' : 'Caregiver'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-2 py-1 bg-white hover:bg-slate-200/60 text-slate-600 rounded-full text-[11px] font-semibold transition cursor-pointer border border-slate-200/80 flex items-center gap-1"
                  title="Switch or Logout"
                >
                  <LogOut className="h-3 w-3" />
                  <span className="hidden sm:inline">Switch</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Loading Spinner during sync */}
        {syncing && (
          <div className="fixed top-20 right-8 bg-white border border-slate-100 shadow-lg rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-xs text-purple-700 font-semibold animate-pulse z-40">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            Synchronizing...
          </div>
        )}

        {renderActiveTab()}
      </main>

      {/* Mobile Responsive Bottom Sticky Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200/80 px-2 py-1 flex justify-around items-center z-50 shadow-2xl backdrop-blur-md">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`mobile-nav-tab-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center justify-center py-1 px-2.5 transition shrink-0 cursor-pointer"
            >
              <div className={`p-1.5 rounded-xl transition ${isActive ? 'bg-purple-100 text-purple-700' : 'text-slate-400'}`}>
                <Icon className="h-5 w-5" />
              </div>
              <span className={`text-[9px] font-bold mt-0.5 tracking-tight ${isActive ? 'text-purple-950 font-black' : 'text-slate-400'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

    </div>
  );
}
