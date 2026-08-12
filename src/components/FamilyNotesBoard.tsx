import { useState, useEffect, useCallback, FormEvent } from 'react';
import { User, FamilyLoveNote } from '../types';
import { Heart, Send, MessageCircle, UserCheck } from 'lucide-react';
import { languageLocales, useI18n } from '../i18n';

interface FamilyNotesBoardProps {
  user: User;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
}

export default function FamilyNotesBoard({ user, apiFetch }: FamilyNotesBoardProps) {
  const { language, t } = useI18n();
  const [notes, setNotes] = useState<FamilyLoveNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/notes');
      if (data.notes) {
        setNotes(data.notes);
      }
    } catch (err) {
      console.error('Failed to fetch notes', err);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handlePostNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setPosting(true);
    try {
      const data = await apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({ message: message.trim() }),
      });
      if (data.note) {
        setNotes((prev) => [data.note, ...prev]);
        setMessage('');
      }
    } catch (err) {
      console.error('Failed to post love note', err);
    } finally {
      setPosting(false);
    }
  };

  const handleQuickNote = async (quickText: string) => {
    setPosting(true);
    try {
      const data = await apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({ message: quickText }),
      });
      if (data.note) {
        setNotes((prev) => [data.note, ...prev]);
      }
    } catch (err) {
      console.error('Failed to post quick note', err);
    } finally {
      setPosting(false);
    }
  };

  const localizedRole = (role: User['role']) => {
    if (role === 'observer') return t('Family Observer');
    if (role === 'elder') return t('Elder');
    return t('Caregiver');
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
            <Heart className="h-5 w-5 text-rose-500 fill-rose-500" />
            {t('Family Love & Cheer Board')}
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">
            {t('Connect all children with Lao Zhang through warm messages & daily cheer.')}
          </p>
        </div>
        <span className="text-xs bg-rose-50 text-rose-800 font-bold px-2.5 py-1 rounded-full border border-rose-100">
          {notes.length} {t(notes.length === 1 ? 'Message' : 'Messages')}
        </span>
      </div>

      {/* Quick Cheer Chips */}
      <div>
        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">{t('1-Click Fast Cheer Notes:')}</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleQuickNote(t('Thinking of you Dad! Hope your morning walk was sunny.'))}
            disabled={posting}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200/80 rounded-xl text-xs font-medium transition cursor-pointer"
          >
            {t('Morning Walk Cheer')}
          </button>
          <button
            type="button"
            onClick={() => handleQuickNote(t('Sending big hugs from Chicago! Love you so much!'))}
            disabled={posting}
            className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200/80 rounded-xl text-xs font-medium transition cursor-pointer"
          >
            {t('Sending Big Hugs')}
          </button>
          <button
            type="button"
            onClick={() => handleQuickNote(t('Remember to enjoy your afternoon tea, Lao Zhang!'))}
            disabled={posting}
            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 rounded-xl text-xs font-medium transition cursor-pointer"
          >
            {t('Afternoon Tea Reminder')}
          </button>
        </div>
      </div>

      {/* Post Form */}
      <form onSubmit={handlePostNote} className="flex items-center gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t('Write a sweet note or update for Lao Zhang & the family...')}
          className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
        />
        <button
          type="submit"
          disabled={posting || !message.trim()}
          className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50 shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{t('Post')}</span>
        </button>
      </form>

      {/* Notes Stream */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
        {loading ? (
          <p className="text-xs text-slate-400 text-center py-4">{t('Loading family messages...')}</p>
        ) : notes.length > 0 ? (
          notes.map((note) => (
            <div key={note.id} className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-100 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${note.senderRole === 'observer' ? 'bg-rose-500' : 'bg-purple-600'}`} />
                  <span className="font-bold text-xs text-slate-900">{note.senderName}</span>
                  <span className="text-[10px] text-slate-500 font-semibold bg-white px-1.5 py-0.2 rounded border border-slate-200">
                    {localizedRole(note.senderRole)}
                  </span>
                </div>
                <span className="text-[9px] text-slate-400">
                  {new Date(note.timestamp).toLocaleTimeString(languageLocales[language], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed font-medium pl-3 border-l-2 border-rose-300">
                "{note.message}"
              </p>
            </div>
          ))
        ) : (
          <div className="text-center py-6 text-slate-400 text-xs">
            <MessageCircle className="h-8 w-8 text-slate-300 mx-auto mb-1" />
            {t('No notes posted yet. Be the first to post a warm message!')}
          </div>
        )}
      </div>
    </div>
  );
}
