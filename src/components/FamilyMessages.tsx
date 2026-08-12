import { FormEvent, useEffect, useState } from 'react';
import { FamilyMessage, PinnedInfo, User } from '../types';
import { analyzeCheckInLocally } from '../services/localAi';
import { Bot, MessageCircle, Paperclip, Pin, Send, Sparkles, UsersRound } from 'lucide-react';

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

  const formatMessageTime = (timestamp: string) => {
    const parsed = new Date(timestamp);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  const initialsFor = (name: string) => name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.72fr_1.28fr]">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="rounded-2xl bg-amber-50 p-4">
          <h2 className="font-display text-xl font-black text-teal-950 flex items-center gap-2">
            <Pin className="h-5 w-5 text-amber-700" />
            Pinned for everyone
          </h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
            Shared essentials the whole care circle can edit.
          </p>
        </div>
        <textarea
          value={pinnedDraft}
          onChange={(event) => setPinnedDraft(event.target.value)}
          rows={9}
          className="mt-4 w-full rounded-2xl border border-teal-100 bg-teal-50/30 px-4 py-3 text-base font-semibold leading-7 text-teal-950 outline-none focus:ring-2 focus:ring-amber-400"
          placeholder="Example: Dad prefers calls after dinner. Bring insurance card to Tuesday appointment."
        />
        <button
          type="button"
          onClick={handleSavePinned}
          className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl bg-teal-600 px-4 text-sm font-black text-white shadow-sm shadow-teal-900/10 hover:bg-teal-700"
        >
          Save pinned info
        </button>
        {pinnedInfo.updatedByName && (
          <p className="mt-2 text-xs font-bold text-slate-400">Last updated by {pinnedInfo.updatedByName}</p>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-teal-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-teal-100 bg-gradient-to-r from-teal-50 via-[#fff7ed] to-purple-50 px-5 py-4 text-teal-950">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white">
              <UsersRound className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black">Family group chat</h2>
              <p className="mt-0.5 text-sm font-semibold text-slate-600">
                CareLoop pulls out action items without showing everything as a task.
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-black text-teal-800 sm:flex">
            <Bot className="h-4 w-4 text-teal-600" />
            AI watching
          </div>
        </div>

        {pinnedInfo.text && (
          <div className="border-b border-amber-100 bg-amber-50 px-5 py-3">
            <p className="flex items-center gap-2 text-xs font-black uppercase text-amber-800">
              <Pin className="h-4 w-4" />
              Pinned reminder
            </p>
            <p className="mt-1 whitespace-pre-line text-sm font-bold leading-6 text-slate-800">{pinnedInfo.text}</p>
          </div>
        )}

        <div className="max-h-[520px] space-y-4 overflow-y-auto bg-[#fbf7ef] p-5">
          {messages.length ? messages.map((message) => {
            const mine = message.senderId === user.id;
            const careloop = message.source === 'careloop';
            return (
              <div key={message.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                {!mine && (
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black text-white ${careloop ? 'bg-teal-600' : 'bg-purple-700'}`}>
                    {careloop ? <Bot className="h-4 w-4" /> : initialsFor(message.senderName)}
                  </div>
                )}
                <div className={`max-w-[82%] rounded-3xl px-4 py-3 shadow-sm ${
                  mine
                    ? 'rounded-br-md bg-teal-600 text-white'
                    : careloop
                      ? 'rounded-bl-md border border-teal-100 bg-teal-50 text-teal-950'
                      : 'rounded-bl-md bg-white text-teal-950'
                }`}>
                  <div className="flex items-center gap-2">
                    <p className={`text-xs font-black ${mine ? 'text-white/75' : careloop ? 'text-teal-800' : 'text-purple-800'}`}>
                      {mine ? 'You' : message.senderName}
                    </p>
                    <p className={`text-[11px] font-bold ${mine ? 'text-white/55' : 'text-slate-400'}`}>{formatMessageTime(message.timestamp)}</p>
                  </div>
                  <p className="mt-1 text-base font-semibold leading-7">{message.message}</p>
                </div>
                {mine && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-700 text-xs font-black text-white">
                    {initialsFor(user.name)}
                  </div>
                )}
              </div>
            );
          }) : (
            <div className="py-16 text-center">
              <MessageCircle className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base font-black text-slate-500">No family messages yet.</p>
              <p className="mt-1 text-sm font-semibold text-slate-400">Start with a quick update, request, or question.</p>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="flex items-end gap-3 border-t border-slate-100 bg-white p-4">
          <button
            type="button"
            className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 sm:inline-flex"
            aria-label="Attach a document"
            title="Document upload lives in the AI organizer"
          >
            <Paperclip className="h-5 w-5" />
          </button>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Message the family..."
            className="h-12 min-w-0 flex-1 rounded-2xl border border-teal-100 bg-teal-50/30 px-4 text-base font-semibold text-teal-950 outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-teal-600 px-5 text-sm font-black text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {loading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
        {status && <p className="px-5 pb-4 text-sm font-bold text-teal-800">{status}</p>}
      </section>
    </div>
  );
}
