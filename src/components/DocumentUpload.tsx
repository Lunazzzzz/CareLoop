import { useState, FormEvent, DragEvent } from 'react';
import { BillingStatus, User, DocumentExtractionResult } from '../types';
import { extractDocumentLocally } from '../services/localAi';
import { FileText, UploadCloud, CheckCircle, RefreshCw, Pill, Calendar, ClipboardCheck, ShieldAlert, Crown } from 'lucide-react';
import { getMonthlyPremiumPriceLabel, openPremiumCheckout } from '../services/billing';

interface DocumentUploadProps {
  user: User;
  billingStatus: BillingStatus;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function DocumentUpload({ user, billingStatus, apiFetch, onRefreshData }: DocumentUploadProps) {
  const monthlyPremiumPrice = getMonthlyPremiumPriceLabel();
  const [docText, setDocText] = useState('');
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extraction results state
  const [extractedData, setExtractedData] = useState<DocumentExtractionResult | null>(null);
  const [autoAssigneeName, setAutoAssigneeName] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Drag and drop state
  const [isDragging, setIsDragging] = useState(false);
  const aiLimitReached = !billingStatus.isPremium && billingStatus.limits.aiUpdatesPerDay !== null && billingStatus.usage.aiUpdatesToday >= billingStatus.limits.aiUpdatesPerDay;

  // Handle local file reading
  const handleFileChange = (file: File) => {
    if (!file) return;
    setFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      setFileBase64(base64String);
    };
    reader.onerror = (err) => {
      console.error('File reading failed', err);
      setError('Failed to read file. Please try pasting the text instead.');
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleExtract = async (e: FormEvent) => {
    e.preventDefault();
    if (!docText.trim() && !fileBase64) {
      setError('Please provide a document text note or upload an image file of the note.');
      return;
    }
    if (aiLimitReached) {
      setError(`Free families can use ${billingStatus.limits.aiUpdatesPerDay} CareLoop Companion updates per day. Upgrade for ${monthlyPremiumPrice} to unlock unlimited AI support.`);
      return;
    }

    setLoading(true);
    setError(null);
    setExtractedData(null);
    setAutoAssigneeName(null);
    setSaveSuccess(false);

    try {
      const data = extractDocumentLocally({
        documentText: docText || undefined,
        base64Data: fileBase64 || undefined,
      });
      const remainingTaskSlots = billingStatus.limits.tasks === null
        ? Number.POSITIVE_INFINITY
        : Math.max(billingStatus.limits.tasks - billingStatus.usage.tasks, 0);
      if (!billingStatus.isPremium && data.tasks.length > remainingTaskSlots) {
        throw new Error(`This note would create ${data.tasks.length} tasks, but the Free plan only has ${remainingTaskSlots} task slot${remainingTaskSlots === 1 ? '' : 's'} left. Upgrade for ${monthlyPremiumPrice} to unlock unlimited automatic task creation.`);
      }

      const assignedToId = 'auto';
      let assignedName = 'the best available caregiver';

      for (const med of data.medications) {
        await apiFetch('/api/medications', {
          method: 'POST',
          body: JSON.stringify(med),
        });
      }

      for (const app of data.appointments) {
        const created = await apiFetch('/api/appointments', {
          method: 'POST',
          body: JSON.stringify({ ...app, assignedToId }),
        });
        if (created.appointment?.assignedToName) assignedName = created.appointment.assignedToName;
      }

      for (const task of data.tasks) {
        const created = await apiFetch('/api/tasks', {
          method: 'POST',
          body: JSON.stringify({ ...task, assignedToId, requestedBy: 'careloop' }),
        });
        if (created.task?.assignedToName) assignedName = created.task.assignedToName;
      }

      const summaryText = [
        'CareLoop Companion automatically organized a family note.',
        `Source: ${fileName ? `Uploaded file "${fileName}"` : 'Pasted text note'}.`,
        `Follow-up appointments and tasks were assigned to ${assignedName} based on availability and workload.`,
        '',
        `Appointments added: ${data.appointments.length}`,
        `Medication reminders added: ${data.medications.length}`,
        `Caregiving tasks added: ${data.tasks.length}`,
        '',
        'Please verify any medical details with the elder, clinic, or healthcare professional before acting on them.',
      ].join('\n');

      await apiFetch('/api/summaries/generate', {
        method: 'POST',
        body: JSON.stringify({ manualSummary: summaryText }),
      });

      setExtractedData(data);
      setAutoAssigneeName(assignedName);
      setSaveSuccess(true);
      setDocText('');
      setFileBase64(null);
      setFileName(null);
      onRefreshData();
    } catch (err: any) {
      setError(err.message || 'Failed to organize and save this note.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-purple-900 text-white p-5 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-display font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-emerald-400" />
            CareLoop Companion Note Organizer
          </h1>
          <p className="text-xs text-purple-100 max-w-2xl mt-1">
            Optionally upload an image of a clinical note, discharge instructions, or type in clinic prescriptions. CareLoop Companion organizes medication schedules, tasks, and appointments for the family automatically.
          </p>
        </div>
      </div>

      <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-xl p-4 flex gap-3 text-amber-900">
        <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs">
          <span className="font-bold block text-amber-950 uppercase tracking-wider text-[10px]">Information Verification Rule</span>
          <p className="leading-relaxed">
            AI-extracted medical details are user-provided and are saved for family coordination only. Families should verify medications, appointments, and care instructions with the elder, clinic, or healthcare professional.
          </p>
        </div>
      </div>

      {!billingStatus.isPremium && (
        <div className={`rounded-2xl border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${aiLimitReached ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
          <div>
            <p className="text-sm font-black text-slate-950">Free CareLoop Companion usage</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {billingStatus.usage.aiUpdatesToday}/{billingStatus.limits.aiUpdatesPerDay} AI updates used today. Premium removes this daily cap from {monthlyPremiumPrice}.
            </p>
          </div>
          {aiLimitReached && (
            <button
              type="button"
              onClick={() => openPremiumCheckout('monthly', { familyId: user.familyId, email: user.email })}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-xs font-black text-white hover:bg-teal-800"
            >
              Upgrade - {monthlyPremiumPrice}
              <Crown className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Upload & Paste Area */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-base">Input Doctor Note / Clinic Printout</h2>
          
          <form onSubmit={handleExtract} className="space-y-4">
            {/* File Drag and Drop */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`p-6 rounded-xl border-2 border-dashed text-center transition flex flex-col items-center justify-center gap-2 cursor-pointer ${
                isDragging
                  ? 'border-purple-600 bg-purple-50'
                  : fileName
                  ? 'border-emerald-500 bg-emerald-50/20'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-50/50'
              }`}
            >
              <input
                id="file-upload"
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => e.target.files && handleFileChange(e.target.files[0])}
                className="hidden"
              />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                <UploadCloud className={`h-8 w-8 mb-2 ${fileName ? 'text-emerald-600' : 'text-slate-400'}`} />
                {fileName ? (
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-800">{fileName}</p>
                    <p className="text-[10px] text-emerald-700">File loaded. Ready to analyze.</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-slate-700">Drag & drop doctor note image, or click to upload</p>
                    <p className="text-[10px] text-slate-400 mt-1">Supports JPG, PNG images of prescription notes</p>
                  </div>
                )}
              </label>
            </div>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-xs font-semibold uppercase">Or Paste text</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <div>
              <label htmlFor="docText" className="block text-xs font-semibold text-slate-700 uppercase">
                Pasted Medical Note Text
              </label>
              <textarea
                id="docText"
                rows={5}
                value={docText}
                onChange={(e) => setDocText(e.target.value)}
                placeholder="Paste clinic printout text... e.g. 'Discharge instructions: Take Lisinopril 10mg once daily in the morning. Return for cardiologist follow-up on Friday, July 24 at 10:00 AM.'"
                className="mt-1 block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm transition"
              />
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || aiLimitReached}
              id="analyze-doc-btn"
              className="w-full py-3 px-4 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Organizing note with CareLoop Companion...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  {aiLimitReached ? 'Daily AI Limit Reached' : 'Organize and Save Note'}
                </>
              )}
            </button>
          </form>

          {saveSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold text-emerald-950 block text-xs">Medical Records Saved!</span>
                <p className="text-xs">CareLoop Companion organized the note, saved the records, assigned follow-ups, and posted a family update automatically.</p>
              </div>
            </div>
          )}
        </div>

        {/* Side-by-Side Review Panel */}
        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200/60 shadow-sm flex flex-col justify-between">
          {extractedData ? (
            <div className="space-y-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-purple-700 block mb-1">Extracted Prescription Details</span>
                <h3 className="font-display font-extrabold text-slate-900 text-base">Items Saved Automatically</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  CareLoop Companion saved these items and assigned follow-ups{autoAssigneeName ? ` to ${autoAssigneeName}` : ''}.
                </p>
              </div>

              {/* Extracted Appointments */}
              {extractedData.appointments && extractedData.appointments.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-purple-700" />
                    Clinic Appointments
                  </span>
                  <div className="space-y-2">
                    {extractedData.appointments.map((app, idx) => (
                      <button
                        key={idx}
                        type="button"
                        id={`review-app-${idx}`}
                        className="w-full p-3 rounded-xl border text-left flex items-start gap-3 transition bg-purple-50/50 border-purple-200 text-purple-900"
                      >
                        <input
                          type="checkbox"
                          checked
                          readOnly
                          className="mt-1 h-3.5 w-3.5 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <div className="text-xs space-y-0.5">
                          <p className="font-bold">{app.doctorType}</p>
                          <p className="text-[10px] font-medium text-slate-500">Date: {app.date} | Time: {app.time}</p>
                          {app.description && <p className="text-[10px] italic text-slate-400 mt-0.5">{app.description}</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Medications */}
              {extractedData.medications && extractedData.medications.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block flex items-center gap-1.5">
                    <Pill className="h-4 w-4 text-purple-700" />
                    Medication Orders
                  </span>
                  <div className="space-y-2">
                    {extractedData.medications.map((med, idx) => (
                      <button
                        key={idx}
                        type="button"
                        id={`review-med-${idx}`}
                        className="w-full p-3 rounded-xl border text-left flex items-start gap-3 transition bg-purple-50/50 border-purple-200 text-purple-900"
                      >
                        <input
                          type="checkbox"
                          checked
                          readOnly
                          className="mt-1 h-3.5 w-3.5 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <div className="text-xs space-y-0.5">
                          <p className="font-bold">{med.name} - {med.dosage}</p>
                          <p className="text-[10px] text-slate-500">Take: {med.frequency} | Reminder time: {med.reminderTime || 'None configured'}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Tasks */}
              {extractedData.tasks && extractedData.tasks.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block flex items-center gap-1.5">
                    <ClipboardCheck className="h-4 w-4 text-purple-700" />
                    Caregiving Chores & Follow-ups
                  </span>
                  <div className="space-y-2">
                    {extractedData.tasks.map((task, idx) => (
                      <button
                        key={idx}
                        type="button"
                        id={`review-task-${idx}`}
                        className="w-full p-3 rounded-xl border text-left flex items-start gap-3 transition bg-purple-50/50 border-purple-200 text-purple-900"
                      >
                        <input
                          type="checkbox"
                          checked
                          readOnly
                          className="mt-1 h-3.5 w-3.5 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <div className="text-xs space-y-0.5">
                          <p className="font-bold">{task.name}</p>
                          <p className="text-[10px] text-slate-500">Suggested Deadline: {task.dueDate}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200">
                <div
                  id="confirm-extracted-records-btn"
                  className="w-full py-2.5 px-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                >
                  <CheckCircle className="h-4.5 w-4.5" />
                  Saved Automatically to CareLoop
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-3">
              <FileText className="h-10 w-10 text-slate-300" />
              <div>
                <p className="text-sm font-bold text-slate-700">Waiting for clinical note upload</p>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Upload an image of your clinical discharge paper, or paste doctor recommendations on the left.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
