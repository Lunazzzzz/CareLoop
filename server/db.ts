import fs from 'fs';
import path from 'path';
import { User, Family, Medication, Appointment, Task, AICareSummary, FamilyLoveNote } from '../src/types.js';

interface DBState {
  users: Record<string, User & { passwordHash: string }>;
  families: Record<string, Family>;
  medications: Medication[];
  appointments: Appointment[];
  tasks: Task[];
  dailySummaries: Record<string, AICareSummary[]>;
  notes: FamilyLoveNote[];
}

const DB_FILE = path.join(process.cwd(), 'db.json');

const INITIAL_STATE: DBState = {
  users: {
    'elder-zhang': {
      id: 'elder-zhang',
      email: 'elder@careloop.com',
      name: 'Lao Zhang',
      role: 'elder',
      familyId: 'zhang-family',
      age: 78,
      basicPreferences: 'Prefers soft foods, enjoys morning tea at 8 AM and afternoon tea at 3 PM. Enjoys gardening in the sun.',
      optionalHealthConditions: 'Mild arthritis in hands, hypertension.',
      passwordHash: 'password'
    },
    'luna-zhang': {
      id: 'luna-zhang',
      email: 'luna.zhang@launchxsummer.com',
      name: 'Luna Zhang',
      role: 'caregiver',
      familyId: 'zhang-family',
      passwordHash: 'password'
    },
    'david-zhang': {
      id: 'david-zhang',
      email: 'david@careloop.com',
      name: 'David Zhang',
      role: 'caregiver',
      familyId: 'zhang-family',
      passwordHash: 'password'
    },
    'mei-zhang': {
      id: 'mei-zhang',
      email: 'mei@careloop.com',
      name: 'Mei Zhang',
      role: 'observer',
      familyId: 'zhang-family',
      passwordHash: 'password'
    }
  },
  families: {
    'zhang-family': {
      id: 'zhang-family',
      name: 'Zhang Family',
      joinCode: 'ZHANG123'
    }
  },
  medications: [
    {
      id: 'med-1',
      familyId: 'zhang-family',
      name: 'Lisinopril',
      dosage: '10mg',
      frequency: 'Once daily',
      reminderTime: '08:00'
    },
    {
      id: 'med-2',
      familyId: 'zhang-family',
      name: 'Glucosamine',
      dosage: '1500mg',
      frequency: 'With breakfast',
      reminderTime: '08:30'
    }
  ],
  appointments: [
    {
      id: 'app-1',
      familyId: 'zhang-family',
      date: '2026-07-24',
      time: '10:00',
      doctorType: 'Cardiologist Follow-up',
      assignedToId: 'luna-zhang',
      assignedToName: 'Luna Zhang'
    },
    {
      id: 'app-2',
      familyId: 'zhang-family',
      date: '2026-07-28',
      time: '14:30',
      doctorType: 'Eye Exam',
      assignedToId: 'david-zhang',
      assignedToName: 'David Zhang'
    },
    {
      id: 'app-3',
      familyId: 'zhang-family',
      date: '2026-07-25',
      time: '09:30',
      doctorType: 'Physical Therapy Session',
      assignedToId: 'elder-zhang',
      assignedToName: 'Lao Zhang'
    }
  ],
  tasks: [
    {
      id: 'task-1',
      familyId: 'zhang-family',
      name: 'Pick up Lisinopril prescription from pharmacy',
      assignedToId: 'luna-zhang',
      assignedToName: 'Luna Zhang',
      dueDate: '2026-07-22',
      completed: true
    },
    {
      id: 'task-2',
      familyId: 'zhang-family',
      name: 'Buy groceries (fresh spinach, soft tofu, bananas)',
      assignedToId: undefined,
      assignedToName: undefined,
      dueDate: '2026-07-23',
      completed: false
    },
    {
      id: 'task-3',
      familyId: 'zhang-family',
      name: 'Drive elder to Cardiology follow-up appointment',
      assignedToId: 'luna-zhang',
      assignedToName: 'Luna Zhang',
      dueDate: '2026-07-24',
      completed: false
    },
    {
      id: 'task-4',
      familyId: 'zhang-family',
      name: 'Call elder in the evening for a social check-in',
      assignedToId: 'david-zhang',
      assignedToName: 'David Zhang',
      dueDate: '2026-07-21',
      completed: false
    },
    {
      id: 'task-5',
      familyId: 'zhang-family',
      name: '15-minute gentle morning stretches & walk in garden',
      assignedToId: 'elder-zhang',
      assignedToName: 'Lao Zhang',
      dueDate: '2026-07-22',
      completed: false
    },
    {
      id: 'task-6',
      familyId: 'zhang-family',
      name: 'Log afternoon blood pressure reading in journal',
      assignedToId: 'elder-zhang',
      assignedToName: 'Lao Zhang',
      dueDate: '2026-07-23',
      completed: false
    }
  ],
  dailySummaries: {
    'zhang-family': [
      {
        summary: "Today's update:\n- Medication reminders completed (Lisinopril & Glucosamine taken).\n- Scheduled cardiologist follow-up on Friday.\n- Checked in on arthritis pain (elder feels better today).",
        timestamp: '2026-07-20T20:00:00Z'
      }
    ]
  },
  notes: [
    {
      id: 'note-1',
      familyId: 'zhang-family',
      senderId: 'mei-zhang',
      senderName: 'Mei Zhang',
      senderRole: 'observer',
      message: 'Hi Dad! Wishing you a peaceful sunny morning in the garden. Sending so much love from Chicago! ❤️',
      timestamp: '2026-07-22T08:15:00Z'
    },
    {
      id: 'note-2',
      familyId: 'zhang-family',
      senderId: 'david-zhang',
      senderName: 'David Zhang',
      senderRole: 'caregiver',
      message: 'Have a wonderful afternoon Lao Zhang! Will bring over fresh fruit tomorrow.',
      timestamp: '2026-07-22T12:30:00Z'
    }
  ]
};

class LocalDB {
  private state: DBState;

  constructor() {
    this.state = { ...INITIAL_STATE };
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(fileContent);
        // Ensure properties are set
        this.state = {
          users: parsed.users || {},
          families: parsed.families || {},
          medications: parsed.medications || [],
          appointments: parsed.appointments || [],
          tasks: parsed.tasks || [],
          dailySummaries: parsed.dailySummaries || {},
          notes: parsed.notes || INITIAL_STATE.notes
        };
      } else {
        this.save();
      }
    } catch (e) {
      console.error('Failed to load DB state, starting fresh or with seed data', e);
      this.state = { ...INITIAL_STATE };
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save DB state to file', e);
    }
  }

  // Auth & Users
  getUserByEmail(email: string) {
    return Object.values(this.state.users).find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  getUserById(id: string) {
    return this.state.users[id];
  }

  createUser(user: User & { passwordHash: string }) {
    this.state.users[user.id] = user;
    this.save();
    return user;
  }

  updateUser(id: string, updates: Partial<User>) {
    if (this.state.users[id]) {
      this.state.users[id] = { ...this.state.users[id], ...updates };
      this.save();
      return this.state.users[id];
    }
    return null;
  }

  // Families
  getFamily(id: string) {
    return this.state.families[id];
  }

  getFamilyByJoinCode(code: string) {
    return Object.values(this.state.families).find((f) => f.joinCode.toUpperCase() === code.toUpperCase());
  }

  createFamily(family: Family) {
    this.state.families[family.id] = family;
    this.save();
    return family;
  }

  // Medications
  getMedications(familyId: string) {
    return this.state.medications.filter((m) => m.familyId === familyId);
  }

  addMedication(med: Medication) {
    this.state.medications.push(med);
    this.save();
    return med;
  }

  removeMedication(id: string) {
    this.state.medications = this.state.medications.filter((m) => m.id !== id);
    this.save();
  }

  // Appointments
  getAppointments(familyId: string) {
    return this.state.appointments.filter((a) => a.familyId === familyId);
  }

  addAppointment(app: Appointment) {
    this.state.appointments.push(app);
    this.save();
    return app;
  }

  updateAppointment(id: string, updates: Partial<Appointment>) {
    const idx = this.state.appointments.findIndex((a) => a.id === id);
    if (idx !== -1) {
      this.state.appointments[idx] = { ...this.state.appointments[idx], ...updates };
      this.save();
      return this.state.appointments[idx];
    }
    return null;
  }

  removeAppointment(id: string) {
    this.state.appointments = this.state.appointments.filter((a) => a.id !== id);
    this.save();
  }

  // Tasks
  getTasks(familyId: string) {
    return this.state.tasks.filter((t) => t.familyId === familyId);
  }

  addTask(task: Task) {
    this.state.tasks.push(task);
    this.save();
    return task;
  }

  updateTask(id: string, updates: Partial<Task>) {
    const idx = this.state.tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      this.state.tasks[idx] = { ...this.state.tasks[idx], ...updates };
      this.save();
      return this.state.tasks[idx];
    }
    return null;
  }

  removeTask(id: string) {
    this.state.tasks = this.state.tasks.filter((t) => t.id !== id);
    this.save();
  }

  // Summaries
  getSummaries(familyId: string) {
    return this.state.dailySummaries[familyId] || [];
  }

  addSummary(familyId: string, summaryText: string) {
    if (!this.state.dailySummaries[familyId]) {
      this.state.dailySummaries[familyId] = [];
    }
    const newSummary = {
      summary: summaryText,
      timestamp: new Date().toISOString()
    };
    this.state.dailySummaries[familyId].unshift(newSummary);
    this.save();
    return newSummary;
  }

  // Family Love Notes
  getNotes(familyId: string) {
    return (this.state.notes || []).filter((n) => n.familyId === familyId);
  }

  addNote(note: FamilyLoveNote) {
    if (!this.state.notes) this.state.notes = [];
    this.state.notes.unshift(note);
    this.save();
    return note;
  }

  // Get family member names & profiles for dropdown selection
  getFamilyMembers(familyId: string) {
    return Object.values(this.state.users).filter((u) => u.familyId === familyId);
  }
}

export const db = new LocalDB();
