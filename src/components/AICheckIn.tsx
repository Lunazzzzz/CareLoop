import { useState, useRef, FormEvent } from 'react';
import { User, AIUpdateSuggestion } from '../types';
import { Sparkles, Mic, MicOff, Send, CheckCircle, AlertTriangle, Plus, ClipboardList, RefreshCw } from 'lucide-react';

interface AICheckInProps {
  user: User;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function AICheckIn({ user, apiFetch, onRefreshData }: AICheckInProps) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // AI Results
  const [aiResult, setAiResult] = useState<AIUpdateSuggestion | null>(null);
  // Selected tasks from the AI's suggestions that the user wants to keep
  const [selectedTasks, setSelectedTasks] = useState<Record<string, boolean>>({});
  const [savingResult, setSavingResult] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Voice recording simulation
  const [isRecording, setIsRecording] = useState(false);
  const recordingTimer = useRef<NodeJS.Timeout | null>(null);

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

    setLoading(true);
    setError(null);
    setAiResult(null);
    setSaveSuccess(false);

    try {
      const data = await apiFetch('/api/ai/checkin', {
        method: 'POST',
        body: JSON.stringify({ message }),
      });
      if (data.error) throw new Error(data.error);

      setAiResult(data);
      // Select all suggested tasks by default for convenience
      const initialSelection: Record<string, boolean> = {};
      data.suggestedTasks.forEach((task: string) => {
        initialSelection[task] = true;
      });
      setSelectedTasks(initialSelection);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze check-in. Check your Gemini API connection.');
    } finally {
      setLoading(false);
    }
  };

  const toggleTaskSelection = (task: string) => {
    setSelectedTasks((prev) => ({
      ...prev,
      [task]: !prev[task],
    }));
  };

  const handleConfirmAndSave = async () => {
    if (!aiResult) return;
    setSavingResult(true);
    setError(null);

    try {
      // Save all checked tasks to the shared database
      const tasksToSave = Object.entries(selectedTasks)
        .filter(([_, checked]) => checked)
        .map(([taskName, _]) => taskName);

      for (const taskName of tasksToSave) {
        // Set tomorrow as default due date for new urgent tasks
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const formattedDate = tomorrow.toISOString().split('T')[0];

        const data = await apiFetch('/api/tasks', {
          method: 'POST',
          body: JSON.stringify({
            name: taskName,
            dueDate: formattedDate,
          }),
        });
        if (data.error) throw new Error(data.error);
      }

      // Add check-in notes as a summary log for the caregivers
      const summaryText = `Elderly Update Check-In:\n"${message}"\n\nAI Summary:\n${aiResult.summary}`;
      await apiFetch('/api/summaries/generate', {
        method: 'POST',
        body: JSON.stringify({ manualSummary: summaryText }), // Optional trigger
      });

      setSaveSuccess(true);
      setMessage('');
      setAiResult(null);
      onRefreshData();
    } catch (err: any) {
      setError(err.message || 'Failed to save confirmed tasks.');
    } finally {
      setSavingResult(false);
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
            CareLoop AI analyzes logs for non-medical coordination (errands, scheduling, chores). It does not diagnose illnesses or recommend treatment. Call local emergency services (e.g., 911) for immediate medical help.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Input Panel */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-700" />
              Elderly Parent Check-in Assistant
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Provide updates through text or simulated voice. CareLoop AI will organize needs into actionable family tasks.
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
              disabled={loading || isRecording}
              id="ai-analyze-btn"
              className="w-full py-3 px-4 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Analyzing Update with CareLoop AI...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Check-In
                </>
              )}
            </button>
          </form>

          {saveSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold text-emerald-950 block text-xs">Update Processed Successfully!</span>
                <p className="text-xs">Your confirmed tasks have been successfully saved to the shared family board, and are visible to everyone.</p>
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
                <span className="text-[10px] uppercase font-bold tracking-widest text-purple-700 block mb-1">AI Recommendation Results</span>
                <h3 className="font-display font-extrabold text-slate-900 text-base">Verify AI-Suggested Actions</h3>
                <p className="text-xs text-slate-500 mt-0.5">Please confirm or edit these items before saving them to the family dashboard.</p>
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
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">Actionable Tasks to Add</span>
                <div className="space-y-2">
                  {aiResult.suggestedTasks.map((task) => (
                    <button
                      key={task}
                      type="button"
                      id={`ai-task-${task}`}
                      onClick={() => toggleTaskSelection(task)}
                      className={`w-full p-3 rounded-lg border text-left text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                        selectedTasks[task]
                          ? 'bg-purple-50/50 border-purple-200 text-purple-900'
                          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Plus className={`h-4 w-4 ${selectedTasks[task] ? 'text-purple-700 font-bold' : 'text-slate-400'}`} />
                        {task}
                      </span>
                      {selectedTasks[task] && (
                        <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-[9px] font-bold">Selected</span>
                      )}
                    </button>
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

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleConfirmAndSave}
                  disabled={savingResult}
                  id="confirm-ai-tasks-btn"
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition cursor-pointer"
                >
                  <CheckCircle className="h-4.5 w-4.5" />
                  {savingResult ? 'Saving to Board...' : 'Confirm and Save Selected Chores'}
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
              <ClipboardList className="h-10 w-10 text-slate-300" />
              <div>
                <p className="text-sm font-bold text-slate-700">Waiting for Check-In Update</p>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Type or record an update (e.g. pain level, chores, request) on the left. The AI Assistant will parse it in real-time.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
