export type UserRole = 'elder' | 'caregiver' | 'observer';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  caregiverType?: 'family' | 'professional';
  aiCheckInsPerDay?: number;
  familyId?: string;
  age?: number;
  basicPreferences?: string;
  optionalHealthConditions?: string;
  admin?: boolean;
  complimentaryPremium?: boolean;
  complimentaryPremiumReason?: string;
  complimentaryPremiumUntil?: unknown;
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
  plan?: 'free' | 'premium';
  ownerId?: string;
  billingStatus?: 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid';
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeCheckoutSessionId?: string;
  premiumActivatedAt?: unknown;
  billingUpdatedAt?: unknown;
  currentPeriodEnd?: unknown;
}

export interface BillingStatus {
  plan: 'free' | 'premium';
  isPremium: boolean;
  billingStatus?: Family['billingStatus'];
  currentPeriodEnd?: unknown;
  limits: {
    tasks: number | null;
    aiUpdatesPerDay: number | null;
  };
  usage: {
    tasks: number;
    aiUpdatesToday: number;
  };
}

export interface ElderProfile {
  id: string;
  name: string;
  age?: number;
  basicPreferences?: string;
  optionalHealthConditions?: string;
}

export interface Medication {
  id: string;
  familyId: string;
  name: string;
  dosage: string;
  frequency: string;
  reminderTime: string; // e.g. "08:00"
  lastTakenAt?: string;
  lastConfirmedBy?: string;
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

export interface AvailabilityBlock {
  id: string;
  familyId: string;
  userId: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  note?: string;
}

export interface FamilyMessage {
  id: string;
  familyId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  timestamp: string;
  source?: 'user' | 'careloop';
}

export interface PinnedInfo {
  text: string;
  updatedAt?: string;
  updatedByName?: string;
}

export interface Task {
  id: string;
  familyId: string;
  name: string;
  assignedToId?: string;
  assignedToName?: string;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  assignmentStatus?: 'unassigned' | 'requested' | 'accepted' | 'declined';
  requestedBy?: 'careloop' | 'family';
  declinedByIds?: string[];
}

export interface CareLoopMemory {
  id: string;
  familyId: string;
  elderUserId: string;
  category: 'name' | 'language' | 'relationship' | 'routine' | 'preference' | 'communication' | 'concern' | 'task';
  text: string;
  confirmed: boolean;
  updatedAt: string;
}

export interface ConversationMessage {
  role: 'elder' | 'careloop';
  text: string;
  timestamp: string;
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
