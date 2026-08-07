import { FormEvent, useEffect, useState } from 'react';
import { FamilyMessage, PinnedInfo, User } from '../types';
import { analyzeCheckInLocally } from '../services/localAi';
import { MessageCircle, Pin, Send, Sparkles } from 'lucide-react';

interface FamilyMessagesProps {
  user: User;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function FamilyMessages({ user, apiFetch, onRefreshData }: FamilyMessagesProps) {
  const [messages, setMessages] = useState<FamilyMessage[]>([]);
  const [pinnedInfo, setPinnedInfo] = useState<PinnedInfo>({ text: '' });
  const [draft, setDraft] = useState('');
  const [pinnedDraft, setPinnedDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const loadMessages = async () => {
    const [messagesData, pinnedData] = await Promise.all([
      apiFetch('/api/messages'),
      apiFetch('/api/pinned-info'),
    ]);
    setMessages(messagesData.messages || []);
    setPinnedInfo(pinnedData.pinnedInfo || { text: '' });
    setPinnedDraft(pinnedData.pinnedInfo?.text || '');
  };

  useEffect(() => {
    loadMessages().catch((error) => console.error('Failed to load family messages', error));
  }, [apiFetch]);

  const handleSavePinned = async () => {
    const data = await apiFetch('/api/pinned-info', {
      method: 'PUT',
      body: JSON.stringify({ text: pinnedDraft }),
    });
    setPinnedInfo(data.pinnedInfo);
    setStatus('Pinned family info updated.');
  };

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    setLoading(true);
    setStatus('');

    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ message: draft.trim() }),
      });

      const analysis = analyzeCheckInLocally(draft);
      const shouldCreateTasks = analysis.suggestedTasks.length > 0 && /(need|please|can someone|appointment|doctor|drive|ride|buy|pick up|medicine|prescription|call|visit|remind)/i.test(draft);
      const createdTasks: string[] = [];

      if (shouldCreateTasks) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dueDate = tomorrow.toISOString().slice(0, 10);

        for (const taskName of analysis.suggestedTasks.slice(0, 3)) {
          const created = await apiFetch('/api/tasks', {
            method: 'POST',
            body: JSON.stringify({
              name: taskName,
              dueDate,
              assignedToId: 'auto',
              requestedBy: 'careloop',
            }),
          });
          if (created.task?.name) createdTasks.push(created.task.name);
        }

        const nextPinned = [
          pinnedInfo.text,
          '',
          `CareLoop noticed: ${analysis.summary}`,
          ...createdTasks.map((taskName) => `Reminder/task: ${taskName}`),
        ].filter(Boolean).join('\n').trim();

        await apiFetch('/api/pinned-info', {
          method: 'PUT',
          body: JSON.stringify({ text: nextPinned }),
        });
      }

      setDraft('');
      await loadMessages();
      await onRefreshData();
      setStatus(createdTasks.length ? `CareLoop created ${createdTasks.length} task${createdTasks.length === 1 ? '' : 's'} from chat.` : 'Message sent.');
    } catch (err: any) {
      setStatus(err.message || 'Could not send message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <Pin className="h-5 w-5 text-purple-700" />
          Pinned Family Info
        </h2>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          Important reminders, context, and AI-extracted follow-ups everyone can edit.
        </p>
        <textarea
          value={pinnedDraft}
          onChange={(event) => setPinnedDraft(event.target.value)}
          rows={10}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium leading-6 text-slate-900 outline-none focus:ring-2 focus:ring-purple-500"
          placeholder="Example: Dad prefers calls after dinner. Bring insurance card to Tuesday appointment."
        />
        <button
          type="button"
          onClick={handleSavePinned}
          className="mt-3 inline-flex h-10 items-center justify-center rounded-lg bg-slate-950 px-4 text-xs font-black text-white hover:bg-teal-800"
        >
          Save pinned info
        </button>
        {pinnedInfo.updatedByName && (
          <p className="mt-2 text-[11px] font-bold text-slate-400">Last updated by {pinnedInfo.updatedByName}</p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-purple-700" />
          Family Messages
        </h2>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          Chat with the care circle. CareLoop watches for practical needs and can organize tasks automatically.
        </p>

        <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-4">
          {messages.length ? messages.map((message) => {
            const mine = message.senderId === user.id;
            return (
              <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-xl px-4 py-3 ${mine ? 'bg-purple-700 text-white' : 'bg-white text-slate-800 border border-slate-100'}`}>
                  <p className="text-[10px] font-black uppercase opacity-70">{message.senderName}</p>
                  <p className="mt-1 text-sm font-semibold leading-6">{message.message}</p>
                  <p className="mt-1 text-[10px] opacity-60">{new Date(message.timestamp).toLocaleString()}</p>
                </div>
              </div>
            );
          }) : (
            <p className="py-10 text-center text-sm font-semibold text-slate-400">No family messages yet.</p>
          )}
        </div>

        <form onSubmit={handleSend} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Message the family..."
            className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-purple-700 px-5 text-sm font-black text-white hover:bg-purple-800 disabled:opacity-60"
          >
            {loading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </form>
        {status && <p className="mt-3 text-xs font-bold text-teal-800">{status}</p>}
      </section>
    </div>
  );
}
