import { useState, useRef, FormEvent } from 'react';
import { BillingStatus, User, AIUpdateSuggestion } from '../types';
import { analyzeCheckInLocally } from '../services/localAi';
import { Sparkles, Mic, MicOff, Send, CheckCircle, AlertTriangle, Plus, ClipboardList, RefreshCw, Crown } from 'lucide-react';
import { getMonthlyPremiumPriceLabel, openPremiumCheckout } from '../services/billing';

interface AICheckInProps {
  user: User;
  billingStatus: BillingStatus;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function AICheckIn({ user, billingStatus, apiFetch, onRefreshData }: AICheckInProps) {
  const monthlyPremiumPrice = getMonthlyPremiumPriceLabel();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // AI Results
  const [aiResult, setAiResult] = useState<AIUpdateSuggestion | null>(null);
  const [autoSavedTasks, setAutoSavedTasks] = useState<string[]>([]);
  const [autoAssigneeName, setAutoAssigneeName] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Voice recording simulation
  const [isRecording, setIsRecording] = useState(false);
  const recordingTimer = useRef<NodeJS.Timeout | null>(null);
  const aiLimitReached = !billingStatus.isPremium && billingStatus.limits.aiUpdatesPerDay !== null && billingStatus.usage.aiUpdatesToday >= billingStatus.limits.aiUpdatesPerDay;

  const handleSimulateVoice = () => {
    if (isRecording) {
      // Stop recording and set a lovely elderly request
      if (recordingTimer.current) clearInterval(recordingTimer.current);
      setIsRecording(false);
      const standardElderMessages = [
        "My back hurts a bit today and I need someone to help buy groceries and pick up my arthritis prescription.",
        "I have a bit of a headache. Can someone remind me to take my hypertension pills and buy some soft bread?",
        "I would love to go to the park this afternoon, but my legs feel tired. I need someone to drive me.",
        "The doctor called about a routine dentist appointment next Tuesday. Can someone schedule it and drive me?"
      ];
      const randomMessage = standardElderMessages[Math.floor(Math.random() * standardElderMessages.length)];
      setMessage(randomMessage);
    } else {
      setIsRecording(true);
      // Simulate speech recording animation
      recordingTimer.current = setTimeout(() => {
        handleSimulateVoice();
      }, 3000);
    }
  };

  const handleProcessCheckIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    if (aiLimitReached) {
      setError(`Free families can use ${billingStatus.limits.aiUpdatesPerDay} CareLoop Companion updates per day. Upgrade for ${monthlyPremiumPrice} to unlock unlimited AI support.`);
      return;
    }

    setLoading(true);
    setError(null);
    setAiResult(null);
    setAutoSavedTasks([]);
    setAutoAssigneeName(null);
    setSaveSuccess(false);

    try {
      const data = analyzeCheckInLocally(message);
      const remainingTaskSlots = billingStatus.limits.tasks === null
        ? Number.POSITIVE_INFINITY
        : Math.max(billingStatus.limits.tasks - billingStatus.usage.tasks, 0);
      if (!billingStatus.isPremium && data.suggestedTasks.length > remainingTaskSlots) {
        throw new Error(`This check-in would create ${data.suggestedTasks.length} tasks, but the Free plan only has ${remainingTaskSlots} task slot${remainingTaskSlots === 1 ? '' : 's'} left. Upgrade for ${monthlyPremiumPrice} to unlock unlimited automatic task creation.`);
      }
      const assignedToId = 'auto';
      let assignedName = 'the best available caregiver';

      const savedTaskNames: string[] = [];
      for (const taskName of data.suggestedTasks) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const formattedDate = tomorrow.toISOString().split('T')[0];

        const created = await apiFetch('/api/tasks', {
          method: 'POST',
          body: JSON.stringify({
            name: taskName,
            dueDate: formattedDate,
            assignedToId,
            requestedBy: 'careloop',
          }),
        });
        if (created.error) throw new Error(created.error);
        if (created.task?.assignedToName) assignedName = created.task.assignedToName;
        savedTaskNames.push(taskName);
      }

      const assignedLine = `Assigned follow-up tasks to ${assignedName} based on availability and current workload.`;
      const summaryText = [
        'CareLoop Companion automatic check-in:',
        `"${message}"`,
        '',
        `Friendly summary: ${data.summary}`,
        assignedLine,
        '',
        'Tasks created:',
        ...savedTaskNames.map((taskName) => `- ${taskName}`),
        '',
        'Non-medical suggestions:',
        ...data.suggestedActions.map((action) => `- ${action}`),
      ].join('\n');

      await apiFetch('/api/summaries/generate', {
        method: 'POST',
        body: JSON.stringify({ manualSummary: summaryText }),
      });

      setAiResult(data);
      setAutoSavedTasks(savedTaskNames);
      setAutoAssigneeName(assignedName);
      setSaveSuccess(true);
      setMessage('');
      onRefreshData();
    } catch (err: any) {
      setError(err.message || 'Failed to process and save the check-in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Platform Disclaimer banner */}
      <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-xl p-4 flex gap-3 text-amber-900">
        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs">
          <span className="font-bold block text-amber-950 uppercase tracking-wider text-[10px]">Medical Safety Disclaimer</span>
          <p className="leading-relaxed">
            CareLoop Companion analyzes notes for non-medical coordination (errands, scheduling, chores). It does not diagnose illnesses or recommend treatment. Call local emergency services (e.g., 911) for immediate medical help.
          </p>
        </div>
      </div>

      {!billingStatus.isPremium && (
        <div className={`rounded-2xl border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${aiLimitReached ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
          <div>
            <p className="text-sm font-black text-slate-950">Free CareLoop Companion usage</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {billingStatus.usage.aiUpdatesToday}/{billingStatus.limits.aiUpdatesPerDay} AI updates used today. Premium removes this daily cap from {monthlyPremiumPrice}.
            </p>
          </div>
          {aiLimitReached && (
            <button
              type="button"
              onClick={() => openPremiumCheckout('monthly', { familyId: user.familyId, email: user.email })}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-xs font-black text-white hover:bg-teal-800"
            >
              Upgrade - {monthlyPremiumPrice}
              <Crown className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Input Panel */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-700" />
              CareLoop Companion Check-In
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Provide updates through text or simulated voice. CareLoop Companion will organize needs into friendly, actionable family tasks.
            </p>
          </div>

          <form onSubmit={handleProcessCheckIn} className="space-y-4 pt-2">
            <div className="relative">
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type anything here... (e.g. 'My back hurts today and I need someone to buy groceries and walk the dog.')"
                className="w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition pr-12"
              />
              
              {/* Voice Assist Button */}
              <button
                type="button"
                onClick={handleSimulateVoice}
                id="voice-assist-btn"
                className={`absolute right-3 bottom-3.5 p-2 rounded-full transition cursor-pointer ${
                  isRecording
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                }`}
                title="Tap to speak (Simulated Voice Recognition)"
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            </div>

            {isRecording && (
              <div className="p-3 bg-purple-50 border border-purple-100 text-purple-900 rounded-lg text-xs flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                  Capturing spoken audio...
                </span>
                <button
                  type="button"
                  onClick={handleSimulateVoice}
                  className="text-purple-700 font-bold hover:underline"
                >
                  Done (Stop)
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || isRecording || aiLimitReached}
              id="ai-analyze-btn"
              className="w-full py-3 px-4 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Organizing update with CareLoop Companion...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {aiLimitReached ? 'Daily AI Limit Reached' : 'Send Update to Family'}
                </>
              )}
            </button>
          </form>

          {saveSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold text-emerald-950 block text-xs">Update Processed Successfully!</span>
                <p className="text-xs">CareLoop Companion created the family update and assigned follow-up tasks automatically.</p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl">
              {error}
            </div>
          )}
        </div>

        {/* AI Suggestions Review Panel */}
        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200/60 shadow-sm flex flex-col justify-between">
          {aiResult ? (
            <div className="space-y-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-purple-700 block mb-1">CareLoop Companion Results</span>
                <h3 className="font-display font-extrabold text-slate-900 text-base">Actions Saved Automatically</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  The update was posted to the family dashboard and follow-ups were assigned{autoAssigneeName ? ` to ${autoAssigneeName}` : ''}.
                </p>
              </div>

              {/* Summary Section */}
              <div className="p-4 bg-white rounded-xl border border-slate-100 space-y-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">Comforting Summary</span>
                <p className="text-slate-800 text-sm leading-relaxed italic">
                  "{aiResult.summary}"
                </p>
              </div>

              {/* Tasks Checklist */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">Tasks Created</span>
                <div className="space-y-2">
                  {(autoSavedTasks.length > 0 ? autoSavedTasks : aiResult.suggestedTasks).map((task) => (
                    <div
                      key={task}
                      id={`ai-task-${task}`}
                      className="w-full p-3 rounded-lg border text-left text-xs font-semibold flex items-center justify-between transition bg-purple-50/50 border-purple-200 text-purple-900"
                    >
                      <span className="flex items-center gap-2">
                        <Plus className="h-4 w-4 text-purple-700 font-bold" />
                        {task}
                      </span>
                      <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-[9px] font-bold">Created</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Advisory Suggestions */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">Caregiver Non-Medical Suggestions</span>
                <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
                  {aiResult.suggestedActions.map((action, i) => (
                    <li key={i}>{action}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200 text-xs text-emerald-700 font-bold flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Family dashboard updated
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
              <ClipboardList className="h-10 w-10 text-slate-300" />
              <div>
                <p className="text-sm font-bold text-slate-700">Waiting for Check-In Update</p>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Type or record an update (e.g. mood, chores, request) on the left. CareLoop Companion will organize it in real time.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
