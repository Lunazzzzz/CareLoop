import { AIUpdateSuggestion, DocumentExtractionResult } from '../types';

const tomorrowDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
};

const nextWeekDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date.toISOString().slice(0, 10);
};

const unique = (items: string[]) => Array.from(new Set(items.filter(Boolean)));

export function analyzeCheckInLocally(message: string): AIUpdateSuggestion {
  const lower = message.toLowerCase();
  const suggestedTasks: string[] = [];
  const suggestedActions: string[] = [];

  if (/(grocery|groceries|food|bread|fruit|milk|tofu|spinach)/.test(lower)) {
    suggestedTasks.push('Buy the groceries or food items requested in the check-in');
  }

  if (/(prescription|pharmacy|medicine|medication|pills|refill)/.test(lower)) {
    suggestedTasks.push('Check the prescription or medication request with the elder');
  }

  if (/(drive|ride|appointment|doctor|dentist|clinic|park)/.test(lower)) {
    suggestedTasks.push('Arrange transportation or scheduling support');
  }

  if (/(call|lonely|bored|tired|sad|visit|video)/.test(lower)) {
    suggestedTasks.push('Make a short friendly call or visit');
  }

  if (/(hurt|pain|ache|headache|back|leg|dizzy|fall)/.test(lower)) {
    suggestedActions.push('Ask a caregiver to check in kindly and help the elder decide whether to contact a healthcare professional.');
  }

  if (/(tired|bored|lonely|sad)/.test(lower)) {
    suggestedActions.push('Offer a short, low-pressure activity such as a call, music, tea, or a few minutes outside.');
  }

  if (/(groceries|food|medicine|prescription|appointment|drive|ride)/.test(lower)) {
    suggestedActions.push('Confirm who in the family can help, then update the shared CareLoop board.');
  }

  const tasks = unique(suggestedTasks);
  const actions = unique(suggestedActions);

  return {
    summary: `Thanks for sharing this update. CareLoop Companion found a few practical ways the family can help, while keeping the elder's experience warm, short, and low-pressure.`,
    suggestedTasks: tasks.length > 0 ? tasks : ['Send a warm family check-in and ask what would make today easier'],
    suggestedActions: actions.length > 0
      ? actions
      : ['Keep the conversation friendly and brief, and avoid pressuring the elder to respond if they seem tired.'],
  };
}

const normalizeTime = (raw?: string) => {
  if (!raw) return '09:00';
  const match = raw.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!match) return '09:00';

  let hour = Number(match[1]);
  const minute = match[2] || '00';
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;

  return `${String(hour).padStart(2, '0')}:${minute}`;
};

const inferDate = (text: string) => {
  const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];

  const slashDate = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slashDate) {
    const currentYear = new Date().getFullYear();
    const year = slashDate[3] ? Number(slashDate[3].length === 2 ? `20${slashDate[3]}` : slashDate[3]) : currentYear;
    return `${year}-${slashDate[1].padStart(2, '0')}-${slashDate[2].padStart(2, '0')}`;
  }

  if (/tomorrow/i.test(text)) return tomorrowDate();
  if (/next week|follow.?up/i.test(text)) return nextWeekDate();
  return tomorrowDate();
};

export function extractDocumentLocally(input: { documentText?: string; base64Data?: string }): DocumentExtractionResult {
  const text = (input.documentText || '').trim();
  const lines = text.split(/\n|\.|;/).map((line) => line.trim()).filter(Boolean);
  const source = text || 'Uploaded document image';
  const lower = source.toLowerCase();

  const medications = lines
    .filter((line) => /(take|tablet|capsule|mg|ml|medication|prescription|daily|twice|once)/i.test(line))
    .slice(0, 4)
    .map((line) => {
      const medMatch = line.match(/(?:take\s+)?([A-Z][a-zA-Z-]+|[a-zA-Z-]+)\s+(\d+\s?(?:mg|ml|tablet|tablets|capsule|capsules))/i);
      return {
        name: medMatch?.[1] || 'Medication from note',
        dosage: medMatch?.[2] || 'Review dosage in note',
        frequency: /twice/i.test(line) ? 'Twice daily' : /once|daily/i.test(line) ? 'Once daily' : 'Review frequency in note',
        reminderTime: normalizeTime(line),
      };
    });

  const appointmentLines = lines.filter((line) => /(appointment|follow.?up|doctor|clinic|dentist|cardiologist|exam|visit|return)/i.test(line));
  const appointments = appointmentLines.slice(0, 4).map((line) => {
    const time = line.match(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/i)?.[0];
    const specialty = line.match(/(cardiologist|dentist|eye exam|doctor|clinic|physical therapy|follow-up|follow up)/i)?.[0];
    return {
      date: inferDate(line),
      time: normalizeTime(time),
      doctorType: specialty ? specialty.replace(/\b\w/g, (char) => char.toUpperCase()) : 'Clinic Follow-up',
      description: line,
    };
  });

  const taskLines = lines.filter((line) => /(schedule|buy|pick up|call|bring|review|arrange|follow|monitor|remind)/i.test(line));
  const tasks = taskLines.slice(0, 5).map((line) => ({
    name: line.length > 90 ? `${line.slice(0, 87)}...` : line,
    dueDate: inferDate(line),
  }));

  if (!text && input.base64Data) {
    return {
      appointments: [],
      medications: [],
      tasks: [
        {
          name: 'Review uploaded document image and enter confirmed care items',
          dueDate: tomorrowDate(),
        },
      ],
    };
  }

  return {
    appointments,
    medications,
    tasks: tasks.length > 0
      ? tasks
      : lower
      ? [{ name: 'Review note with family and confirm next care steps', dueDate: tomorrowDate() }]
      : [],
  };
}
