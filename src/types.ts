export type UserRole = 'elder' | 'caregiver' | 'observer';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  familyId?: string;
  age?: number;
  basicPreferences?: string;
  optionalHealthConditions?: string;
}

export interface ProactivePrompt {
  id: string;
  targetRole: UserRole;
  timeOfDay: 'morning' | 'afternoon' | 'evening';
  questionText: string;
  reasoningText: string;
  quickReplies: string[];
  category: 'wellbeing' | 'operations' | 'connection';
}

export interface FamilyLoveNote {
  id: string;
  familyId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  timestamp: string;
}

export interface Family {
  id: string;
  name: string;
  joinCode: string;
}

export interface Medication {
  id: string;
  familyId: string;
  name: string;
  dosage: string;
  frequency: string;
  reminderTime: string; // e.g. "08:00"
}

export interface Appointment {
  id: string;
  familyId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  doctorType: string; // e.g. "Cardiologist", "Routine Checkup"
  assignedToId?: string; // User ID of family member
  assignedToName?: string; // Name of family member
}

export interface Task {
  id: string;
  familyId: string;
  name: string;
  assignedToId?: string;
  assignedToName?: string;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface AIUpdateSuggestion {
  summary: string;
  suggestedTasks: string[];
  suggestedActions: string[];
}

export interface AICareSummary {
  summary: string;
  timestamp: string;
}

export interface DocumentExtractionResult {
  appointments: {
    date: string;
    time: string;
    doctorType: string;
    description?: string;
  }[];
  medications: {
    name: string;
    dosage: string;
    frequency: string;
    reminderTime: string;
  }[];
  tasks: {
    name: string;
    dueDate: string;
  }[];
}
