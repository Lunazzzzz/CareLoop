import { useState, useEffect, FormEvent } from 'react';
import { User, Appointment, AvailabilityBlock } from '../types';
import { Calendar as CalendarIcon, Clock, UserCheck, PlusCircle, Trash2, CheckCircle2, Eye, EyeOff, ChevronLeft, ChevronRight } from 'lucide-react';
import { languageLocales, useI18n } from '../i18n';

interface CalendarProps {
  user: User;
  appointments: Appointment[];
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function CalendarComponent({ user, appointments, apiFetch, onRefreshData }: CalendarProps) {
  const { language, t } = useI18n();
  const [familyMembers, setFamilyMembers] = useState<User[]>([]);
  const [doctorType, setDoctorType] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [assignedToId, setAssignedToId] = useState('auto');
  const [loading, setLoading] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityBlock[]>([]);
  const [visibleMemberIds, setVisibleMemberIds] = useState<string[]>([]);
  const [blockDate, setBlockDate] = useState('');
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');
  const [blockNote, setBlockNote] = useState('');
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  useEffect(() => {
    const fetchFamily = async () => {
      try {
        const data = await apiFetch('/api/family/members');
        if (data.members) {
          setFamilyMembers(data.members);
          setVisibleMemberIds(data.members.map((member: User) => member.id));
        }
        const availabilityData = await apiFetch('/api/availability');
        if (availabilityData.availability) setAvailability(availabilityData.availability);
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
      setAssignedToId('auto');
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

  const refreshAvailability = async () => {
    const availabilityData = await apiFetch('/api/availability');
    if (availabilityData.availability) setAvailability(availabilityData.availability);
  };

  const handleAddAvailability = async (event: FormEvent) => {
    event.preventDefault();
    if (!blockDate || !blockStart || !blockEnd) return;
    try {
      await apiFetch('/api/availability', {
        method: 'POST',
        body: JSON.stringify({
          date: blockDate,
          startTime: blockStart,
          endTime: blockEnd,
          note: blockNote,
        }),
      });
      setBlockDate('');
      setBlockStart('');
      setBlockEnd('');
      setBlockNote('');
      await refreshAvailability();
    } catch (err: any) {
      alert(err.message || 'Failed to save unavailable time');
    }
  };

  const handleDeleteAvailability = async (id: string) => {
    await apiFetch(`/api/availability/${id}`, { method: 'DELETE' });
    await refreshAvailability();
  };

  const toggleMemberVisibility = (memberId: string) => {
    setVisibleMemberIds((current) => (
      current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId]
    ));
  };

  // Group appointments by Month / Year or sort chronological
  const sortedAppointments = [...appointments]
    .filter((app) => !app.assignedToId || visibleMemberIds.includes(app.assignedToId))
    .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
  const visibleAvailability = availability
    .filter((block) => visibleMemberIds.includes(block.userId))
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));

  const locale = languageLocales[language];
  const monthLabel = currentMonth.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
  const calendarStart = new Date(firstDay);
  calendarStart.setDate(firstDay.getDate() - firstDay.getDay());
  const monthCells = Array.from({ length: 42 }, (_, index) => {
    const cellDate = new Date(calendarStart);
    cellDate.setDate(calendarStart.getDate() + index);
    return cellDate;
  });
  const dateKeyFor = (nextDate: Date) => {
    const year = nextDate.getFullYear();
    const month = String(nextDate.getMonth() + 1).padStart(2, '0');
    const day = String(nextDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const appointmentsByDate = sortedAppointments.reduce<Record<string, Appointment[]>>((groups, appointment) => {
    groups[appointment.date] = [...(groups[appointment.date] || []), appointment];
    return groups;
  }, {});
  const todayKey = dateKeyFor(new Date());
  const changeMonth = (offset: number) => {
    setCurrentMonth((month) => new Date(month.getFullYear(), month.getMonth() + offset, 1));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Appointment Listings */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="font-display font-black text-slate-900 text-2xl flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-purple-700" />
              Shared Appointment Calendar
            </h2>
            <p className="text-slate-500 text-base font-semibold mt-1">
              Synchronized view of medical visits, clinical follow-ups, and family outings.
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-black uppercase text-slate-500">Show calendars</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {familyMembers.map((member) => {
                const visible = visibleMemberIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => toggleMemberVisibility(member.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${
                      visible ? 'border-purple-200 bg-white text-purple-900' : 'border-slate-200 bg-slate-100 text-slate-400'
                    }`}
                  >
                    {visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {member.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-3 px-1 pb-3">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="text-center">
                <p className="font-display text-2xl font-black text-slate-950">{monthLabel}</p>
                <p className="text-xs font-bold text-slate-500">
                  {sortedAppointments.length} {t(sortedAppointments.length === 1 ? 'visible appointment' : 'visible appointments')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                aria-label="Next month"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 border-t border-slate-100 pt-3 text-center text-[11px] font-black uppercase text-slate-400 sm:gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <span key={day} className="py-1">{day}</span>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-2">
              {monthCells.map((cellDate) => {
                const key = dateKeyFor(cellDate);
                const cellAppointments = appointmentsByDate[key] || [];
                const inMonth = cellDate.getMonth() === currentMonth.getMonth();
                const isToday = key === todayKey;

                return (
                  <div
                    key={key}
                    className={`min-h-24 rounded-xl border p-2 transition sm:min-h-32 ${
                      inMonth ? 'border-slate-200 bg-slate-50' : 'border-slate-100 bg-slate-50/40 text-slate-300'
                    } ${isToday ? 'ring-2 ring-teal-300' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-black ${inMonth ? 'text-slate-800' : 'text-slate-300'}`}>
                        {cellDate.getDate()}
                      </span>
                      {cellAppointments.length > 0 && (
                        <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-black text-purple-800">
                          {cellAppointments.length}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 space-y-1">
                      {cellAppointments.slice(0, 2).map((appointment) => (
                        <button
                          key={appointment.id}
                          type="button"
                          onClick={() => document.getElementById(`app-item-${appointment.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                          className="block w-full truncate rounded-lg bg-purple-700 px-2 py-1 text-left text-[11px] font-black text-white shadow-sm transition hover:bg-purple-800"
                          title={`${appointment.time} ${appointment.doctorType}`}
                        >
                          {appointment.time} {appointment.doctorType}
                        </button>
                      ))}
                      {cellAppointments.length > 2 && (
                        <p className="text-[10px] font-black text-slate-500">+{cellAppointments.length - 2} more</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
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
                          {appDate.toLocaleDateString(locale, { month: 'short' })}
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
                            {appDate.toLocaleDateString(locale, { weekday: 'long' })}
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

        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2 pb-4 border-b border-slate-100">
            <Clock className="h-5 w-5 text-purple-700" />
            Synced Unavailable Time
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {visibleAvailability.length > 0 ? visibleAvailability.map((block) => (
              <div key={block.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black text-slate-950">{block.userName}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">{block.date} · {block.startTime}-{block.endTime}</p>
                    {block.note && <p className="mt-1 text-[11px] font-medium text-slate-500">{block.note}</p>}
                  </div>
                  {block.userId === user.id && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAvailability(block.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Delete unavailable block"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )) : (
              <p className="text-sm font-medium text-slate-500">No unavailable time for the selected calendars.</p>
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
                <option value="auto">CareLoop chooses based on calendar availability</option>
                <option value="">No driver assigned (Family can volunteer)</option>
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

        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2 pb-4 border-b border-slate-100">
            <Clock className="h-5 w-5 text-purple-700" />
            Mark Unavailable
          </h2>
          <form onSubmit={handleAddAvailability} className="mt-4 space-y-4">
            <div>
              <label htmlFor="blockDate" className="block text-xs font-semibold text-slate-700 uppercase">Date</label>
              <input id="blockDate" type="date" required value={blockDate} onChange={(event) => setBlockDate(event.target.value)} className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="blockStart" className="block text-xs font-semibold text-slate-700 uppercase">Start</label>
                <input id="blockStart" type="time" required value={blockStart} onChange={(event) => setBlockStart(event.target.value)} className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 text-sm" />
              </div>
              <div>
                <label htmlFor="blockEnd" className="block text-xs font-semibold text-slate-700 uppercase">End</label>
                <input id="blockEnd" type="time" required value={blockEnd} onChange={(event) => setBlockEnd(event.target.value)} className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 text-sm" />
              </div>
            </div>
            <div>
              <label htmlFor="blockNote" className="block text-xs font-semibold text-slate-700 uppercase">Note</label>
              <input id="blockNote" value={blockNote} onChange={(event) => setBlockNote(event.target.value)} placeholder="School pickup, work shift, resting" className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 text-sm" />
            </div>
            <button type="submit" className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white bg-slate-950 hover:bg-teal-800">
              Save unavailable time
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
