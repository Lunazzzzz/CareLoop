import { useState } from 'react';
import { User, Medication, Appointment, Task, AICareSummary, Family, BillingStatus } from '../types';
import { Heart, Calendar, Clock, ClipboardList, Sparkles, AlertCircle, RefreshCw, CheckCircle, Shield, Crown } from 'lucide-react';
import Tasks from './Tasks';
import CalendarComponent from './Calendar';
import Medications from './Medications';
import FamilyNotesBoard from './FamilyNotesBoard';
import { getMonthlyPremiumPriceLabel, openPremiumCheckout } from '../services/billing';
import { useI18n } from '../i18n';

interface DashboardProps {
  user: User;
  medications: Medication[];
  appointments: Appointment[];
  tasks: Task[];
  summaries: AICareSummary[];
  family: Family;
  billingStatus: BillingStatus;
  onGenerateSummary: () => Promise<void>;
  onNavigate: (tab: string) => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function Dashboard({
  user,
  medications,
  appointments,
  tasks,
  summaries,
  family,
  billingStatus,
  onGenerateSummary,
  onNavigate,
  apiFetch,
  onRefreshData,
}: DashboardProps) {
  const { t } = useI18n();
  const [generating, setGenerating] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'overview' | 'tasks' | 'calendar' | 'medications'>('overview');

  const handleGenerateSummary = async () => {
    setGenerating(true);
    setSummaryError(null);
    try {
      await onGenerateSummary();
    } catch (err: any) {
      setSummaryError(err.message || 'Could not generate care summary. Check your server.');
    } finally {
      setGenerating(false);
    }
  };

  // Filter tasks to pending and assigned to the current user
  const myPendingTasks = tasks.filter((t) => !t.completed && t.assignedToId === user.id);

  // Sort appointments by date & time ascending, filtered to those assigned to the current user
  const myUpcomingAppointments = [...appointments]
    .filter((a) => a.assignedToId === user.id && new Date(a.date) >= new Date(new Date().toDateString()))
    .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());

  const isElder = user.role === 'elder';
  const isObserver = user.role === 'observer';
  const taskLimitText = billingStatus.limits.tasks === null ? t('Unlimited tasks') : `${billingStatus.usage.tasks}/${billingStatus.limits.tasks} ${t('tasks')}`;
  const aiLimitText = billingStatus.limits.aiUpdatesPerDay === null ? t('Unlimited AI updates') : `${billingStatus.usage.aiUpdatesToday}/${billingStatus.limits.aiUpdatesPerDay} ${t('AI updates today')}`;
  const monthlyPremiumPrice = getMonthlyPremiumPriceLabel();

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <div id="welcome-card" className="bg-gradient-to-r from-purple-800 to-purple-950 text-white rounded-2xl p-6 shadow-md border-b-4 border-emerald-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight">
                Hello, {user.name}!
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isElder ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40' :
                isObserver ? 'bg-rose-500/30 text-rose-200 border border-rose-400/40' :
                'bg-purple-500/30 text-purple-200 border border-purple-400/40'
              }`}>
                {isElder ? 'Elder' : isObserver ? 'Family Member Observer' : 'Primary Caregiver'}
              </span>
            </div>
            <p className="text-purple-100 text-sm max-w-xl">
              {isElder
                ? "CareLoop Companion is your warm helper. Reach out anytime with text or voice!"
                : isObserver
                ? "Stay connected with Lao Zhang's daily health & happiness without caregiver task management."
                : "CareLoop assists your family's coordination. Keep everyone synchronized, up to date, and prepared for daily care tasks."}
            </p>
          </div>
          <button
            onClick={onRefreshData}
            id="refresh-btn"
            className="flex items-center gap-2 px-4 py-2 bg-purple-900/60 hover:bg-purple-900 border border-purple-500/30 rounded-xl text-xs font-semibold tracking-wide uppercase transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Logs
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 rounded-xl p-2 ${billingStatus.isPremium ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-black text-slate-950">
              {family.name} {t('is on CareLoop')} {billingStatus.isPremium ? t('Premium') : t('Free plan')}
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {taskLimitText} · {aiLimitText}
            </p>
          </div>
        </div>
        {!billingStatus.isPremium && (
          <button
            type="button"
            onClick={() => openPremiumCheckout('monthly', { familyId: user.familyId, email: user.email })}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-xs font-black text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-300"
          >
            Upgrade - {monthlyPremiumPrice}
            <Crown className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Segmented Sub-Tab Navigation inside Dashboard */}
      <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200/50 w-full justify-around max-w-xl mx-auto shadow-sm">
        <button
          onClick={() => setSubTab('overview')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            subTab === 'overview'
              ? 'bg-purple-700 text-white shadow-md'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/50'
          }`}
        >
          <Heart className="h-4 w-4 shrink-0 text-current" />
          <span>Overview</span>
        </button>
        {!isObserver && (
          <button
            onClick={() => setSubTab('tasks')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
              subTab === 'tasks'
                ? 'bg-purple-700 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/50'
            }`}
          >
            <ClipboardList className="h-4 w-4 shrink-0 text-current" />
            <span>Tasks</span>
          </button>
        )}
        <button
          onClick={() => setSubTab('calendar')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            subTab === 'calendar'
              ? 'bg-purple-700 text-white shadow-md'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/50'
          }`}
        >
          <Calendar className="h-4 w-4 shrink-0 text-current" />
          <span>Calendar</span>
        </button>
        <button
          onClick={() => setSubTab('medications')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            subTab === 'medications'
              ? 'bg-purple-700 text-white shadow-md'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/50'
          }`}
        >
          <Clock className="h-4 w-4 shrink-0 text-current" />
          <span>Meds</span>
        </button>
      </div>

      {subTab === 'overview' && (
        <div className="space-y-6">
          
          {/* Family Love Notes Board */}
          <FamilyNotesBoard user={user} apiFetch={apiFetch} />

          {/* AI Care Summary Widget */}
          <div id="ai-summary-widget" className="bg-gradient-to-br from-white to-purple-50/30 rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-700" />
                  {isObserver ? 'Elder Daily Wellbeing Snapshot' : 'Caregiver Daily Care Summary'}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigate('ai')}
                    id="start-checkin-btn"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    CareLoop Companion Check-In
                  </button>
                  {!isObserver && (
                    <button
                      onClick={handleGenerateSummary}
                      disabled={generating}
                      id="generate-summary-btn"
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-950 font-semibold rounded-lg text-xs transition disabled:opacity-50 cursor-pointer"
                    >
                      {generating ? 'Summarizing...' : 'Generate AI Summary'}
                      <Sparkles className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {summaryError && (
                <div className="mt-4 p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-lg flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {summaryError}
                </div>
              )}

              <div className="mt-4">
                {summaries.length > 0 ? (
                  <div className="space-y-4">
                    <div className="bg-white/80 p-5 rounded-xl border border-purple-100/50 shadow-sm max-h-[280px] overflow-y-auto">
                      <p className="text-slate-500 text-[10px] uppercase font-mono tracking-wider mb-2">
                        Latest compilation - {new Date(summaries[0].timestamp).toLocaleString()}
                      </p>
                      <div className="prose prose-sm text-slate-700 text-sm whitespace-pre-line leading-relaxed">
                        {summaries[0].summary}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-white/50 rounded-xl border border-dashed border-purple-200/50">
                    <p className="text-sm text-slate-500 font-medium">No Care Summaries Generated Yet</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click "Generate AI Summary" above to let CareLoop compile today's appointments, medication updates, and task lists into an actionable brief!
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 mt-6 flex justify-between items-center text-xs text-slate-400">
              <span>Information is user-provided and should be verified with healthcare professionals.</span>
            </div>
          </div>

          {/* Grid of secondary items */}
          <div className={`grid grid-cols-1 ${isElder ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6`}>
            
            {/* Medications Widget - Only shown for Elder users */}
            {isElder && (
              <div id="medications-widget" className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                    <Clock className="h-4.5 w-4.5 text-purple-700" />
                    Upcoming Medications
                  </h3>
                  <button
                    onClick={() => setSubTab('medications')}
                    className="text-xs text-purple-700 hover:text-purple-900 font-semibold cursor-pointer"
                  >
                    View Tracker
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {medications.length > 0 ? (
                    medications.slice(0, 3).map((med) => (
                      <div key={med.id} className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                        <div>
                          <h4 className="text-xs font-bold text-slate-900">{med.name}</h4>
                          <p className="text-[11px] text-slate-500">{med.dosage} - {med.frequency}</p>
                        </div>
                        <span className="px-2 py-1 bg-purple-50 text-purple-700 font-mono text-[10px] font-bold rounded-md">
                          {med.reminderTime}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-4">No medications configured yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* Appointments Widget - Filtered to items assigned to user */}
            <div id="appointments-widget" className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                  <Calendar className="h-4.5 w-4.5 text-purple-700" />
                  My Upcoming Appointments
                </h3>
                <button
                  onClick={() => setSubTab('calendar')}
                  className="text-xs text-purple-700 hover:text-purple-900 font-semibold cursor-pointer"
                >
                  View Calendar
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {myUpcomingAppointments.length > 0 ? (
                  myUpcomingAppointments.slice(0, 3).map((app) => (
                    <div key={app.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-bold text-slate-900">{app.doctorType}</h4>
                        <span className="text-[10px] font-semibold text-emerald-700">{app.time}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-slate-500">
                        <span>{new Date(app.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        <span className="bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded text-[9px] font-semibold">
                          Assigned to you
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 text-center py-6">No upcoming appointments assigned to you.</p>
                )}
              </div>
            </div>

            {/* Shared Task Widget - Filtered to tasks assigned to user */}
            <div id="tasks-widget" className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                  <ClipboardList className="h-4.5 w-4.5 text-purple-700" />
                  My Responsibilities
                </h3>
                <button
                  onClick={() => setSubTab('tasks')}
                  className="text-xs text-purple-700 hover:text-purple-900 font-semibold cursor-pointer"
                >
                  View Shared Tasks
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {myPendingTasks.length > 0 ? (
                  myPendingTasks.slice(0, 3).map((task) => (
                    <div key={task.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                      <div className="flex items-start gap-2">
                        <div className="h-2 w-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <h4 className="text-xs font-bold text-slate-800 leading-snug line-clamp-1">{task.name}</h4>
                      </div>
                      <div className="flex justify-between items-center text-[9px] text-slate-500 pl-4">
                        <span>Due: {task.dueDate}</span>
                        <span className="bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded">
                          Assigned to you
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-xs text-slate-400 flex flex-col items-center gap-1">
                    <CheckCircle className="h-6 w-6 text-emerald-600" />
                    No active tasks assigned to you!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'tasks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSubTab('overview')}
              className="text-xs font-bold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              ← Back to Careboard Overview
            </button>
          </div>
          <Tasks user={user} tasks={tasks} billingStatus={billingStatus} apiFetch={apiFetch} onRefreshData={onRefreshData} />
        </div>
      )}

      {subTab === 'calendar' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSubTab('overview')}
              className="text-xs font-bold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              ← Back to Careboard Overview
            </button>
          </div>
          <CalendarComponent user={user} appointments={appointments} apiFetch={apiFetch} onRefreshData={onRefreshData} />
        </div>
      )}

      {subTab === 'medications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSubTab('overview')}
              className="text-xs font-bold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              ← Back to Careboard Overview
            </button>
          </div>
          <Medications user={user} medications={medications} apiFetch={apiFetch} onRefreshData={onRefreshData} />
        </div>
      )}
    </div>
  );
}
