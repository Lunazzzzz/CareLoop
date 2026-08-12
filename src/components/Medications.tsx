import { useState, FormEvent } from 'react';
import { User, Medication } from '../types';
import { Clock, PlusCircle, Trash2, AlertCircle, Pill, ShieldAlert } from 'lucide-react';

interface MedicationsProps {
  user: User;
  medications: Medication[];
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function Medications({ user, medications, apiFetch, onRefreshData }: MedicationsProps) {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddMedication = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !dosage.trim() || !frequency.trim() || !reminderTime) return;
    setLoading(true);

    try {
      const data = await apiFetch('/api/medications', {
        method: 'POST',
        body: JSON.stringify({ name, dosage, frequency, reminderTime }),
      });
      if (data.error) throw new Error(data.error);

      setName('');
      setDosage('');
      setFrequency('');
      setReminderTime('');
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to add medication');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMedication = async (id: string) => {
    if (!confirm('Are you sure you want to delete this medication reminder?')) return;
    try {
      await apiFetch(`/api/medications/${id}`, { method: 'DELETE' });
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete medication');
    }
  };

  const handleMarkTaken = async (id: string) => {
    try {
      await apiFetch(`/api/medications/${id}/taken`, { method: 'POST' });
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to confirm medication.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Current Medications List */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
              <Pill className="h-5 w-5 text-purple-700" />
              Active Medication Tracker
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Active prescriptions and supplemental dosing schedules for the elder.
            </p>
          </div>

          {/* Professional Healthcare Advisory Warning */}
          <div className="p-4 bg-amber-50 border-l-4 border-amber-500 text-amber-900 rounded-r-xl flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <span className="font-bold block text-amber-950 uppercase tracking-wider text-[10px]">Important Medical Notice</span>
              <p className="leading-relaxed">
                Information is user-provided and should be verified with healthcare professionals. This platform is purely a coordination assistant, not a clinical recommendation tool.
              </p>
            </div>
          </div>

          {/* Medication List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {medications.length > 0 ? (
              medications.map((med) => (
                <div
                  key={med.id}
                  id={`med-item-${med.id}`}
                  className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:border-slate-200 transition flex items-start justify-between gap-4"
                >
                  <div className="flex gap-3">
                    <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 shadow-sm">
                      <Pill className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">{med.name}</h4>
                      <p className="text-xs text-slate-600 font-medium">Dosage: {med.dosage}</p>
                      <p className="text-slate-400 text-[11px]">{med.frequency}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between h-full min-h-[50px]">
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded font-mono font-bold text-[10px] flex items-center gap-1 shrink-0">
                      <Clock className="h-3 w-3" />
                      {med.reminderTime}
                    </span>
                    {med.lastTakenAt && (
                      <span className="mt-2 text-[10px] font-bold text-emerald-700 text-right">
                        Taken {new Date(med.lastTakenAt).toLocaleString()}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleMarkTaken(med.id)}
                      className="mt-3 rounded-lg bg-emerald-100 px-2 py-1 text-[10px] font-black text-emerald-800 hover:bg-emerald-200"
                    >
                      I took this
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMedication(med.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded mt-3 cursor-pointer"
                      title="Remove Medication"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center bg-slate-50/30 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm text-slate-500 font-medium">No medications configured</p>
                <p className="text-xs text-slate-400 mt-1">Get started by filling out the tracking form.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Medication Form */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2 pb-4 border-b border-slate-100">
            <PlusCircle className="h-5 w-5 text-purple-700" />
            Configure Reminder
          </h2>

          <form onSubmit={handleAddMedication} className="mt-4 space-y-4">
            <div>
              <label htmlFor="medName" className="block text-xs font-semibold text-slate-700 uppercase">
                Medication Name
              </label>
              <input
                id="medName"
                type="text"
                required
                placeholder="e.g. Lisinopril, Metformin"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <div>
              <label htmlFor="dosage" className="block text-xs font-semibold text-slate-700 uppercase">
                Dosage Amount
              </label>
              <input
                id="dosage"
                type="text"
                required
                placeholder="e.g. 10mg, 1 tablet, 5ml"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <div>
              <label htmlFor="frequency" className="block text-xs font-semibold text-slate-700 uppercase">
                Frequency Description
              </label>
              <input
                id="frequency"
                type="text"
                required
                placeholder="e.g. Once daily, twice daily with food"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <div>
              <label htmlFor="reminderTime" className="block text-xs font-semibold text-slate-700 uppercase">
                Reminder Time
              </label>
              <input
                id="reminderTime"
                type="time"
                required
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 transition cursor-pointer"
            >
              <Clock className="h-4 w-4" />
              {loading ? 'Adding Reminder...' : 'Save Medication Reminder'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
