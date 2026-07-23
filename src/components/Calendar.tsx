import { useState, useEffect, FormEvent } from 'react';
import { User, Appointment } from '../types';
import { Calendar as CalendarIcon, Clock, UserCheck, PlusCircle, Trash2, CheckCircle2, ChevronRight } from 'lucide-react';

interface CalendarProps {
  user: User;
  appointments: Appointment[];
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function CalendarComponent({ user, appointments, apiFetch, onRefreshData }: CalendarProps) {
  const [familyMembers, setFamilyMembers] = useState<User[]>([]);
  const [doctorType, setDoctorType] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [assignedToId, setAssignedToId] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchFamily = async () => {
      try {
        const data = await apiFetch('/api/family/members');
        if (data.members) setFamilyMembers(data.members);
      } catch (err) {
        console.error('Failed to load family members', err);
      }
    };
    fetchFamily();
  }, [apiFetch]);

  const handleAddAppointment = async (e: FormEvent) => {
    e.preventDefault();
    if (!doctorType.trim() || !date || !time) return;
    setLoading(true);

    try {
      const data = await apiFetch('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorType,
          date,
          time,
          assignedToId: assignedToId || undefined,
        }),
      });
      if (data.error) throw new Error(data.error);

      setDoctorType('');
      setDate('');
      setTime('');
      setAssignedToId('');
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to schedule appointment');
    } finally {
      setLoading(false);
    }
  };

  const handleVolunteer = async (appId: string) => {
    try {
      const data = await apiFetch(`/api/appointments/${appId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignedToId: user.id }),
      });
      if (data.error) throw new Error(data.error);
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to volunteer for appointment');
    }
  };

  const handleAssignAppointment = async (appId: string, memberId: string) => {
    try {
      const data = await apiFetch(`/api/appointments/${appId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignedToId: memberId || undefined }),
      });
      if (data.error) throw new Error(data.error);
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to assign appointment');
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    if (!confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await apiFetch(`/api/appointments/${id}`, { method: 'DELETE' });
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete appointment');
    }
  };

  // Group appointments by Month / Year or sort chronological
  const sortedAppointments = [...appointments].sort((a, b) => {
    return new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime();
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Appointment Listings */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-purple-700" />
              Shared Appointment Calendar
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Synchronized view of medical visits, clinical follow-ups, and family outings.
            </p>
          </div>

          <div className="mt-6 space-y-4">
            {sortedAppointments.length > 0 ? (
              sortedAppointments.map((app) => {
                const appDate = new Date(`${app.date}T00:00:00`);
                const isAssignedToMe = app.assignedToId === user.id;

                return (
                  <div
                    key={app.id}
                    id={`app-item-${app.id}`}
                    className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                      isAssignedToMe
                        ? 'bg-purple-50/50 border-purple-100'
                        : 'bg-white border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    {/* Date Block & Basic Info */}
                    <div className="flex items-start gap-4">
                      {/* Modern Date Badge */}
                      <div className="h-14 w-14 rounded-xl bg-purple-100 flex flex-col items-center justify-center text-purple-900 shrink-0 select-none shadow-sm">
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          {appDate.toLocaleDateString(undefined, { month: 'short' })}
                        </span>
                        <span className="text-lg font-extrabold -mt-1">
                          {appDate.getDate()}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-900">{app.doctorType}</h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1 font-semibold text-emerald-800">
                            <Clock className="h-3.5 w-3.5" />
                            {app.time}
                          </span>
                          <span>
                            {appDate.toLocaleDateString(undefined, { weekday: 'long' })}
                          </span>
                          <span className="flex items-center gap-1 font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full text-[10px]">
                            <UserCheck className="h-3 w-3 text-purple-700" />
                            {app.assignedToName ? (
                              <span>Driver: <strong className={isAssignedToMe ? 'text-purple-700 font-extrabold' : 'text-slate-700 font-semibold'}>{isAssignedToMe ? 'Me' : app.assignedToName}</strong></span>
                            ) : (
                              <span className="text-amber-700 font-semibold uppercase">No driver assigned</span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pl-18 md:pl-0">
                      {/* Volunteer to attend / drive */}
                      {!isAssignedToMe && (
                        <button
                          type="button"
                          onClick={() => handleVolunteer(app.id)}
                          className="px-3 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Volunteer as Driver
                        </button>
                      )}

                      {/* Dropdown Reassignment */}
                      <select
                        value={app.assignedToId || ''}
                        onChange={(e) => handleAssignAppointment(app.id, e.target.value)}
                        className="px-2 py-1 border border-slate-200 rounded-lg text-xs bg-slate-50 text-slate-700"
                      >
                        <option value="">Reassign driver...</option>
                        {familyMembers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name} ({member.role})
                          </option>
                        ))}
                      </select>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => handleDeleteAppointment(app.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                        title="Delete Appointment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm text-slate-500 font-medium">No appointments scheduled</p>
                <p className="text-xs text-slate-400 mt-1">Get started by creating a scheduled clinic visit.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Schedule Appointment Form */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2 pb-4 border-b border-slate-100">
            <PlusCircle className="h-5 w-5 text-purple-700" />
            Schedule Clinic Visit
          </h2>

          <form onSubmit={handleAddAppointment} className="mt-4 space-y-4">
            <div>
              <label htmlFor="doctorType" className="block text-xs font-semibold text-slate-700 uppercase">
                Doctor / Appointment Specialty
              </label>
              <input
                id="doctorType"
                type="text"
                required
                placeholder="e.g. Dr. Smith Cardiologist, Dentist, Eye Exam"
                value={doctorType}
                onChange={(e) => setDoctorType(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="appDate" className="block text-xs font-semibold text-slate-700 uppercase">
                  Appointment Date
                </label>
                <input
                  id="appDate"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
                />
              </div>

              <div>
                <label htmlFor="appTime" className="block text-xs font-semibold text-slate-700 uppercase">
                  Time
                </label>
                <input
                  id="appTime"
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
                />
              </div>
            </div>

            <div>
              <label htmlFor="driveAssign" className="block text-xs font-semibold text-slate-700 uppercase">
                Assigned Driver (Optional)
              </label>
              <select
                id="driveAssign"
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              >
                <option value="">-- No driver assigned (Family can volunteer) --</option>
                {familyMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 transition cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {loading ? 'Scheduling...' : 'Save Appointment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
