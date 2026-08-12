import { useState, useEffect, FormEvent } from 'react';
import { BillingStatus, User, Task } from '../types';
import { ClipboardList, UserCheck, Calendar, CheckSquare, Square, Trash2, PlusCircle, Check, Pencil, X, Crown } from 'lucide-react';
import { getMonthlyPremiumPriceLabel, openPremiumCheckout } from '../services/billing';

interface TasksProps {
  user: User;
  tasks: Task[];
  billingStatus: BillingStatus;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function Tasks({ user, tasks, billingStatus, apiFetch, onRefreshData }: TasksProps) {
  const monthlyPremiumPrice = getMonthlyPremiumPriceLabel();
  const [familyMembers, setFamilyMembers] = useState<User[]>([]);
  const [newTaskName, setNewTaskName] = useState('');
  const [assignedToId, setAssignedToId] = useState('auto');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'completed'>('pending');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskName, setEditingTaskName] = useState('');
  const [editingDueDate, setEditingDueDate] = useState('');

  useEffect(() => {
    // Fetch family members for the assignment dropdown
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

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim() || !dueDate) return;
    setLoading(true);

    try {
      const data = await apiFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          name: newTaskName,
          assignedToId: assignedToId || undefined,
          dueDate,
        }),
      });
      if (data.error) throw new Error(data.error);
      
      setNewTaskName('');
      setAssignedToId('auto');
      setDueDate('');
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to add task');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (id: string, currentStatus: boolean) => {
    try {
      const data = await apiFetch(`/api/tasks/${id}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ completed: !currentStatus }),
      });
      if (data.error) throw new Error(data.error);
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to update task status');
    }
  };

  const handleVolunteer = async (taskId: string) => {
    try {
      const data = await apiFetch(`/api/tasks/${taskId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignedToId: user.id }),
      });
      if (data.error) throw new Error(data.error);
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to volunteer for task');
    }
  };

  const handleAssignTask = async (taskId: string, memberId: string) => {
    try {
      const data = await apiFetch(`/api/tasks/${taskId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignedToId: memberId || undefined }),
      });
      if (data.error) throw new Error(data.error);
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to reassign task');
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await apiFetch(`/api/tasks/${id}`, { method: 'DELETE' });
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete task');
    }
  };

  const beginEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setEditingTaskName(task.name);
    setEditingDueDate(task.dueDate);
  };

  const handleSaveTaskEdit = async (taskId: string) => {
    if (!editingTaskName.trim() || !editingDueDate) return;
    try {
      const data = await apiFetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingTaskName.trim(),
          dueDate: editingDueDate,
        }),
      });
      if (data.error) throw new Error(data.error);
      setEditingTaskId(null);
      setEditingTaskName('');
      setEditingDueDate('');
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to edit task');
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (filterMode === 'pending') return !t.completed;
    if (filterMode === 'completed') return t.completed;
    return true;
  });
  const taskLimitReached = !billingStatus.isPremium && billingStatus.limits.tasks !== null && billingStatus.usage.tasks >= billingStatus.limits.tasks;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* List of Tasks */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-purple-700" />
                Shared Caregiving Responsibilities
              </h2>
              <p className="text-slate-500 text-xs mt-1">
                Everyone in the family group can see and volunteer for these synced chores.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start">
              <button
                type="button"
                onClick={() => setFilterMode('pending')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  filterMode === 'pending'
                    ? 'bg-purple-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pending
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('completed')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  filterMode === 'completed'
                    ? 'bg-purple-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Completed
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-purple-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
            </div>
          </div>

          {/* Tasks List */}
          <div className="mt-4 space-y-3">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task) => {
                const isAssignedToMe = task.assignedToId === user.id;
                const isEditing = editingTaskId === task.id;
                return (
                  <div
                    key={task.id}
                    id={`task-item-${task.id}`}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                      task.completed
                        ? 'bg-slate-50 border-slate-100 opacity-70'
                        : isAssignedToMe
                        ? 'bg-purple-50/50 border-purple-100'
                        : 'bg-white border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task.id, task.completed)}
                        className="text-slate-400 hover:text-purple-700 focus:outline-none shrink-0 mt-0.5 cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckSquare className="h-5 w-5 text-purple-700 fill-purple-100" />
                        ) : (
                          <Square className="h-5 w-5 text-slate-300" />
                        )}
                      </button>
                      {isEditing ? (
                        <div className="space-y-2 flex-1">
                          <input
                            value={editingTaskName}
                            onChange={(e) => setEditingTaskName(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600"
                          />
                          <input
                            type="date"
                            value={editingDueDate}
                            onChange={(e) => setEditingDueDate(e.target.value)}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <span className={`text-sm font-semibold leading-relaxed ${task.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                            {task.name}
                          </span>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Due: {task.dueDate}
                            </span>
                            <span className="flex items-center gap-1 font-medium">
                              <UserCheck className="h-3 w-3" />
                              {task.assignedToName ? (
                                <span className={isAssignedToMe ? 'text-purple-700 font-bold' : 'text-slate-600'}>
                                  {isAssignedToMe ? 'Assigned to Me' : `Assigned to ${task.assignedToName}`}
                                </span>
                              ) : (
                                <span className="text-amber-600 font-semibold uppercase text-[10px]">Unassigned</span>
                              )}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Task Actions */}
                    <div className="flex items-center gap-2 pl-8 sm:pl-0">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveTaskEdit(task.id)}
                            className="p-1 text-emerald-600 hover:text-emerald-700 rounded transition cursor-pointer"
                            title="Save Task"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                            title="Cancel Edit"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => beginEditTask(task)}
                          className="p-1 text-slate-400 hover:text-purple-700 rounded transition cursor-pointer"
                          title="Edit Task"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}

                      {/* Volunteer Button */}
                      {!isEditing && !task.completed && !isAssignedToMe && (
                        <button
                          type="button"
                          onClick={() => handleVolunteer(task.id)}
                          className="px-3 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Volunteer
                        </button>
                      )}

                      {/* Dropdown to assign or reassign task */}
                      {!isEditing && !task.completed && (
                        <select
                          value={task.assignedToId || ''}
                          onChange={(e) => handleAssignTask(task.id, e.target.value)}
                          className="px-2.5 py-1 border border-slate-200 rounded-lg text-xs bg-slate-50 text-slate-700 font-medium"
                        >
                          <option value="">Reassign...</option>
                          {familyMembers.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.name} ({member.role})
                            </option>
                          ))}
                        </select>
                      )}

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                        title="Delete Task"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm text-slate-500 font-medium">No tasks found</p>
                <p className="text-xs text-slate-400 mt-1">Try changing the filter or create a new task!</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Task Side Form */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2 pb-4 border-b border-slate-100">
            <PlusCircle className="h-5 w-5 text-purple-700" />
            Add New Chores
          </h2>

          {!billingStatus.isPremium && (
            <div className={`mt-4 rounded-xl border p-3 text-xs ${taskLimitReached ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-black text-slate-900">Free plan task limit</p>
                  <p className="mt-1 font-semibold">
                    {billingStatus.usage.tasks}/{billingStatus.limits.tasks} family tasks used.
                  </p>
                </div>
                {taskLimitReached && (
                  <button
                    type="button"
                    onClick={() => openPremiumCheckout('monthly', { familyId: user.familyId, email: user.email })}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-950 px-3 py-1.5 text-[10px] font-black text-white hover:bg-teal-800"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Upgrade - {monthlyPremiumPrice}
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleAddTask} className="mt-4 space-y-4">
            <div>
              <label htmlFor="taskName" className="block text-xs font-semibold text-slate-700 uppercase">
                Caregiving Task Name
              </label>
              <input
                id="taskName"
                type="text"
                required
                placeholder="e.g. Call elder, Pick up groceries, Drive to appointment"
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <div>
              <label htmlFor="assignTo" className="block text-xs font-semibold text-slate-700 uppercase">
                Assign Family Member (Optional)
              </label>
              <select
                id="assignTo"
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              >
                <option value="auto">CareLoop chooses based on calendar availability</option>
                <option value="">Leave unassigned (Family can volunteer)</option>
                {familyMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dueDate" className="block text-xs font-semibold text-slate-700 uppercase">
                Due Date
              </label>
              <input
                id="dueDate"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading || taskLimitReached}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 transition cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {loading ? 'Adding Task...' : taskLimitReached ? 'Task Limit Reached' : 'Save Family Task'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
