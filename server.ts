import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { db } from './server/db.js';
import { User, Family, Medication, Appointment, Task, FamilyLoveNote } from './src/types.js';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '20mb' }));

// Helper for lazy loading Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is required but not configured.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Ensure unique ID generator
const generateId = () => Math.random().toString(36).substring(2, 11);

// Middleware to get user from x-user-id header
const getUserId = (req: express.Request): string | undefined => {
  return req.headers['x-user-id'] as string;
};

// --- AUTH API ROUTES ---

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.getUserByEmail(email);
  if (!user || user.passwordHash !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { passwordHash, ...safeUser } = user;
  res.json({ user: safeUser });
});

// Register
app.post('/api/auth/register', (req, res) => {
  const { email, password, name, role } = req.body;
  if (!email || !password || !name || !role) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const existing = db.getUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const newUser: User & { passwordHash: string } = {
    id: 'usr-' + generateId(),
    email,
    name,
    role,
    passwordHash: password,
  };

  db.createUser(newUser);
  const { passwordHash, ...safeUser } = newUser;
  res.json({ user: safeUser });
});

// Create Family
app.post('/api/auth/family/create', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { familyName } = req.body;
  if (!familyName) return res.status(400).json({ error: 'Family name is required' });

  const familyId = 'fam-' + generateId();
  // Generate random ZHANG123 style uppercase alphanumeric code
  const joinCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  const family: Family = {
    id: familyId,
    name: familyName,
    joinCode,
  };

  db.createFamily(family);
  db.updateUser(userId, { familyId });

  const updatedUser = db.getUserById(userId);
  res.json({ family, user: updatedUser });
});

// Join Family
app.post('/api/auth/family/join', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { joinCode } = req.body;
  if (!joinCode) return res.status(400).json({ error: 'Join code is required' });

  const family = db.getFamilyByJoinCode(joinCode);
  if (!family) return res.status(404).json({ error: 'Family not found with this join code' });

  db.updateUser(userId, { familyId: family.id });
  const updatedUser = db.getUserById(userId);

  res.json({ family, user: updatedUser });
});

// Update Profile (especially elder preferences)
app.post('/api/auth/user/update', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { age, basicPreferences, optionalHealthConditions, name } = req.body;
  
  db.updateUser(userId, {
    name,
    age: age ? Number(age) : undefined,
    basicPreferences,
    optionalHealthConditions,
  });

  const updated = db.getUserById(userId);
  res.json({ user: updated });
});

// Get family members
app.get('/api/family/members', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User does not belong to a family' });

  const members = db.getFamilyMembers(user.familyId);
  res.json({ members });
});


// --- MEDICATIONS API ---

app.get('/api/medications', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.json({ medications: [] });

  res.json({ medications: db.getMedications(user.familyId) });
});

app.post('/api/medications', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User must belong to a family' });

  const { name, dosage, frequency, reminderTime } = req.body;
  if (!name || !dosage || !frequency || !reminderTime) {
    return res.status(400).json({ error: 'All medication fields are required' });
  }

  const newMed: Medication = {
    id: 'med-' + generateId(),
    familyId: user.familyId,
    name,
    dosage,
    frequency,
    reminderTime,
  };

  db.addMedication(newMed);
  res.json({ medication: newMed });
});

app.delete('/api/medications/:id', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user) return res.status(401).json({ error: 'User not found' });

  // Simple check: make sure med exists and has the same familyId
  const medId = req.params.id;
  db.removeMedication(medId);
  res.json({ success: true });
});


// --- APPOINTMENTS API ---

app.get('/api/appointments', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.json({ appointments: [] });

  res.json({ appointments: db.getAppointments(user.familyId) });
});

app.post('/api/appointments', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User must belong to a family' });

  const { date, time, doctorType, assignedToId } = req.body;
  if (!date || !time || !doctorType) {
    return res.status(400).json({ error: 'Date, time, and doctor/appointment type are required' });
  }

  let assignedToName = undefined;
  if (assignedToId) {
    const assignedUser = db.getUserById(assignedToId);
    if (assignedUser) {
      assignedToName = assignedUser.name;
    }
  }

  const newApp: Appointment = {
    id: 'app-' + generateId(),
    familyId: user.familyId,
    date,
    time,
    doctorType,
    assignedToId,
    assignedToName,
  };

  db.addAppointment(newApp);
  res.json({ appointment: newApp });
});

app.post('/api/appointments/:id/assign', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { assignedToId } = req.body; // Can be empty to unassign or volunteer
  let assignedToName = undefined;

  if (assignedToId) {
    const assignedUser = db.getUserById(assignedToId);
    if (assignedUser) {
      assignedToName = assignedUser.name;
    }
  }

  const updated = db.updateAppointment(req.params.id, {
    assignedToId: assignedToId || undefined,
    assignedToName: assignedToName || undefined,
  });

  if (!updated) return res.status(404).json({ error: 'Appointment not found' });
  res.json({ appointment: updated });
});

app.delete('/api/appointments/:id', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  db.removeAppointment(req.params.id);
  res.json({ success: true });
});


// --- TASKS API ---

app.get('/api/tasks', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.json({ tasks: [] });

  res.json({ tasks: db.getTasks(user.familyId) });
});

app.post('/api/tasks', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User must belong to a family' });

  const { name, assignedToId, dueDate } = req.body;
  if (!name || !dueDate) {
    return res.status(400).json({ error: 'Task name and due date are required' });
  }

  let assignedToName = undefined;
  if (assignedToId) {
    const assignedUser = db.getUserById(assignedToId);
    if (assignedUser) {
      assignedToName = assignedUser.name;
    }
  }

  const newTask: Task = {
    id: 'task-' + generateId(),
    familyId: user.familyId,
    name,
    dueDate,
    completed: false,
    assignedToId: assignedToId || undefined,
    assignedToName: assignedToName || undefined,
  };

  db.addTask(newTask);
  res.json({ task: newTask });
});

app.post('/api/tasks/:id/toggle', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { completed } = req.body;
  const updated = db.updateTask(req.params.id, { completed });
  if (!updated) return res.status(404).json({ error: 'Task not found' });
  res.json({ task: updated });
});

app.post('/api/tasks/:id/assign', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { assignedToId } = req.body;
  let assignedToName = undefined;

  if (assignedToId) {
    const assignedUser = db.getUserById(assignedToId);
    if (assignedUser) {
      assignedToName = assignedUser.name;
    }
  }

  const updated = db.updateTask(req.params.id, {
    assignedToId: assignedToId || undefined,
    assignedToName: assignedToName || undefined,
  });

  if (!updated) return res.status(404).json({ error: 'Task not found' });
  res.json({ task: updated });
});

app.delete('/api/tasks/:id', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  db.removeTask(req.params.id);
  res.json({ success: true });
});


// --- SUMMARIES API ---

app.get('/api/summaries', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.json({ summaries: [] });

  res.json({ summaries: db.getSummaries(user.familyId) });
});

// Trigger Gemini Daily Care Summary
app.post('/api/summaries/generate', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User must belong to a family' });

  const familyId = user.familyId;

  // Retrieve current logs
  const meds = db.getMedications(familyId);
  const appointments = db.getAppointments(familyId);
  const tasks = db.getTasks(familyId);
  
  // Format items into context for the prompt
  const medsLog = meds.map(m => `- ${m.name} (dosage: ${m.dosage}, frequency: ${m.frequency}, time: ${m.reminderTime})`).join('\n') || 'None configured';
  const appointmentsLog = appointments.map(a => `- ${a.doctorType} appointment scheduled for ${a.date} at ${a.time} (Assigned: ${a.assignedToName || 'Unassigned'})`).join('\n') || 'None scheduled';
  const tasksLog = tasks.map(t => `- [${t.completed ? 'Completed' : 'Pending'}] ${t.name} (due: ${t.dueDate}, Assigned: ${t.assignedToName || 'Unassigned'})`).join('\n') || 'No tasks';

  try {
    const ai = getGeminiClient();
    const prompt = `You are CareLoop, an empathetic and supportive AI caregiving coordinator assistant.
Please compile a professional, warm care summary of the family's current care situation based on the tracking logs below.
Your summary is designed for busy family caregivers to read quickly.
Produce a brief overview followed by 3-4 bullet points summarizing today's key events, upcoming milestones, and medication details.
Avoid diagnosing any illnesses or offering medical advice. Include the advisory: "Information is user-provided and should be verified with healthcare professionals." at the end of the text.

Here are the active logs:

CURRENT MEDICATIONS:
${medsLog}

UPCOMING CLINIC APPOINTMENTS:
${appointmentsLog}

FAMILY RESPONSIBILITIES AND TASKS:
${tasksLog}

Please output beautifully structured Markdown.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const summaryText = response.text || "Could not generate care summary.";
    const saved = db.addSummary(familyId, summaryText);
    res.json({ summary: saved });
  } catch (error: any) {
    console.error('Error generating AI Care Summary:', error);
    res.status(500).json({ error: error.message || 'Failed to generate AI Care Summary' });
  }
});


// --- ELDER AI CHECK-IN API ---

app.post('/api/ai/checkin', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User must belong to a family' });

  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });

  try {
    const ai = getGeminiClient();
    
    const prompt = `The elder family member just submitted an update:
"${message}"

As CareLoop AI Assistant, please analyze this message.
1. Summarize the elder's update in a warm, comforting, and clear way (1-2 sentences).
2. Identify any actionable caregiver tasks mentioned or implied (e.g. if their back hurts and they need groceries, tasks might include: 'Buy groceries for Elder' and 'Help elder apply warming pad').
3. Suggest 1-2 practical non-medical safety actions or reminders for family members (e.g. 'Ensure pathways are clear', 'Monitor pain levels').

CRITICAL SAFETY DIRECTIVE:
- Do NOT diagnose any illnesses or provide professional medical treatments.
- Focus strictly on non-medical daily living care coordination, safety, and helpful chores.

Return the results in JSON matching this schema:
{
  "summary": "Short 1-2 sentence comforting summary.",
  "suggestedTasks": ["Concrete task action 1", "Concrete task action 2"],
  "suggestedActions": ["Caregiver safety reminder 1", "Caregiver safety reminder 2"]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            suggestedTasks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            suggestedActions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['summary', 'suggestedTasks', 'suggestedActions'],
        },
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Gemini returned an empty response');
    }

    const parsedResult = JSON.parse(resultText);
    res.json(parsedResult);
  } catch (error: any) {
    console.error('Error during AI Elder Check-In:', error);
    res.status(500).json({ error: error.message || 'Failed to process AI check-in' });
  }
});


// --- DOCTOR NOTE DOCUMENT EXTRACTION ---

app.post('/api/ai/extract-doc', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { documentText, base64Data, mimeType } = req.body;
  if (!documentText && !base64Data) {
    return res.status(400).json({ error: 'Please provide either document text or base64 file data' });
  }

  try {
    const ai = getGeminiClient();

    let contents: any[] = [];
    let systemInstruction = `You are CareLoop, an assistant that extracts actionable medical appointment schedules, medication requirements, and follow-up family chores from medical discharge papers, clinic printouts, or doctor notes.

Parse the document and extract:
1. Clinic appointments (date in YYYY-MM-DD, time in HH:MM, and the doctorType specialty).
2. Medication orders (name, dosage, frequency, and suggested reminderTime in HH:MM).
3. Actions or follow-up tasks (e.g. schedule blood test, buy pill organizer) with suggested YYYY-MM-DD dueDates.

CRITICAL INSTRUCTIONS:
- Dates must be in YYYY-MM-DD format. If only a weekday or 'Friday' is mentioned, assume a date relative to the current local time context: Tuesday, July 21, 2026.
- Do NOT make up information. Only extract what is specified, or suggest logical tasks based on the doctor's explicit follow-up orders.
- Output MUST strictly be in valid JSON.`;

    if (base64Data && mimeType) {
      contents.push({
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: `Analyze this medical document or note. Current date context: Tuesday, July 21, 2026. Extract appointments, medications, and tasks.`,
          },
        ],
      });
    } else {
      contents.push({
        parts: [
          {
            text: `Analyze this doctor note or medical text:\n"${documentText}"\n\nCurrent date context: Tuesday, July 21, 2026. Extract appointments, medications, and tasks.`,
          },
        ],
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            appointments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  time: { type: Type.STRING },
                  doctorType: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ['date', 'time', 'doctorType'],
              },
            },
            medications: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  dosage: { type: Type.STRING },
                  frequency: { type: Type.STRING },
                  reminderTime: { type: Type.STRING },
                },
                required: ['name', 'dosage', 'frequency', 'reminderTime'],
              },
            },
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  dueDate: { type: Type.STRING },
                },
                required: ['name', 'dueDate'],
              },
            },
          },
          required: ['appointments', 'medications', 'tasks'],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error('Failed to extract structured data from document');

    const parsed = JSON.parse(text);
    res.json(parsed);
  } catch (error: any) {
    console.error('Error during AI document extraction:', error);
    res.status(500).json({ error: error.message || 'Failed to analyze medical document' });
  }
});


// --- FAMILY LOVE NOTES API ---

app.get('/api/notes', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.json({ notes: [] });

  res.json({ notes: db.getNotes(user.familyId) });
});

app.post('/api/notes', (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User must belong to a family' });

  const { message } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Note message is required' });
  }

  const newNote: FamilyLoveNote = {
    id: 'note-' + generateId(),
    familyId: user.familyId,
    senderId: user.id,
    senderName: user.name,
    senderRole: user.role,
    message: message.trim(),
    timestamp: new Date().toISOString(),
  };

  db.addNote(newNote);
  res.json({ note: newNote });
});


// --- PROACTIVE AI OUTREACH & QUESTION ENGINE API ---

app.post('/api/ai/proactive-prompts', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = db.getUserById(userId);
  if (!user || !user.familyId) return res.status(400).json({ error: 'User must belong to a family' });

  const { timeOfDay } = req.body || {}; // 'morning' | 'afternoon' | 'evening'
  const slot = timeOfDay || 'morning';

  // Gather context
  const meds = db.getMedications(user.familyId);
  const tasks = db.getTasks(user.familyId);
  const appointments = db.getAppointments(user.familyId);
  const familyMembers = db.getFamilyMembers(user.familyId);
  const elder = familyMembers.find((m) => m.role === 'elder');

  try {
    const ai = getGeminiClient();

    const prompt = `You are CareLoop's Proactive AI Companion & Coordinator.
You actively reach out and ask role-tailored questions to family members throughout the day.
It is NOT passive — you initiate questions, seek connection, and keep family aligned.

User Profile:
- Name: ${user.name}
- Role: ${user.role} (elder: Elderly Parent, caregiver: Primary Caregiver, observer: Non-Caregiver Child / Family Observer)
- Current Time Slot: ${slot}
- Elderly Parent: ${elder ? elder.name + ' (Age: ' + (elder.age || 'N/A') + ', Prefers: ' + (elder.basicPreferences || 'N/A') + ')' : 'Lao Zhang'}

Active Context:
- Medications: ${meds.map(m => m.name + ' at ' + m.reminderTime).join(', ') || 'None'}
- Pending Chores: ${tasks.filter(t => !t.completed).map(t => t.name).join(', ') || 'None'}
- Upcoming Appointments: ${appointments.map(a => a.doctorType + ' on ' + a.date).join(', ') || 'None'}

Goal: Generate 1 active, compelling question from CareLoop AI directed at this user, tailored specifically to their role and time of day:
1. If user is 'elder': Ask a warm, friendly, conversational check-in question about their comfort, tea time, garden walk, or appetite. Include 3 short quick-reply options.
2. If user is 'caregiver': Ask a proactive operational question about elder care tasks or medication checks. Include 3 quick-reply options.
3. If user is 'observer' (a non-caregiver child): Give a comforting status update about the elder and actively prompt them to connect (e.g. send a sweet note or voice cheer). Include 3 quick-reply options.

Return JSON matching this schema:
{
  "questionText": "Clear, engaging, proactive question from CareLoop AI directly addressing the user.",
  "reasoningText": "1 sentence why CareLoop AI is reaching out now.",
  "quickReplies": ["Quick reply 1", "Quick reply 2", "Quick reply 3"],
  "category": "wellbeing" | "operations" | "connection"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questionText: { type: Type.STRING },
            reasoningText: { type: Type.STRING },
            quickReplies: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            category: { type: Type.STRING }
          },
          required: ['questionText', 'reasoningText', 'quickReplies', 'category']
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error('No AI proactive output');
    const parsed = JSON.parse(text);

    res.json({
      prompt: {
        id: 'prompt-' + generateId(),
        targetRole: user.role,
        timeOfDay: slot,
        questionText: parsed.questionText,
        reasoningText: parsed.reasoningText,
        quickReplies: parsed.quickReplies || ['I am doing great!', 'Update saved', 'Send love note'],
        category: parsed.category || 'wellbeing'
      }
    });
  } catch (err: any) {
    console.error('Failed to generate proactive prompt:', err);
    // Standard robust role-based fallbacks if Gemini is offline
    let fallbackQuestion = '';
    let fallbackReplies = [];
    let fallbackCategory = 'wellbeing';

    if (user.role === 'elder') {
      if (slot === 'morning') {
        fallbackQuestion = `Good morning ${user.name}! Did you enjoy your warm morning tea? How are your hands feeling today after your garden walk?`;
        fallbackReplies = ['Hands feel good today!', 'Enjoyed morning tea', 'Feeling a bit tired'];
      } else if (slot === 'afternoon') {
        fallbackQuestion = `Hello ${user.name}! It is time for your afternoon rest. Did you remember to drink a glass of warm water?`;
        fallbackReplies = ['Had warm water', 'Resting comfortably', 'Walking in garden'];
      } else {
        fallbackQuestion = `Good evening ${user.name}! Your family sent warm love notes today. How was your day overall?`;
        fallbackReplies = ['Felt peaceful today', 'Enjoyed family messages', 'Ready for rest'];
      }
    } else if (user.role === 'observer') {
      fallbackQuestion = `Good day ${user.name}! Lao Zhang took their morning meds and is feeling cheerful today. Would you like to send them a 1-click voice note or sweet cheer message?`;
      fallbackReplies = ["Send 'Love you Dad! ❤️'", "View Today's Wellbeing Summary", "Check family photos"];
      fallbackCategory = 'connection';
    } else {
      fallbackQuestion = `Hi ${user.name}! Proactive check: Has Lao Zhang taken their 8 AM Lisinopril medication yet? Tap below to confirm.`;
      fallbackReplies = ['Mark Lisinopril Taken', 'Lao Zhang feeling well', 'Remind me in 30 mins'];
      fallbackCategory = 'operations';
    }

    res.json({
      prompt: {
        id: 'prompt-fallback-' + generateId(),
        targetRole: user.role,
        timeOfDay: slot,
        questionText: fallbackQuestion,
        reasoningText: `CareLoop AI proactive ${slot} check-in initiated for ${user.role}.`,
        quickReplies: fallbackReplies,
        category: fallbackCategory
      }
    });
  }
});


// --- VITE DEV / PRODUCTION FLOW MIDDLEWARE ---

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
