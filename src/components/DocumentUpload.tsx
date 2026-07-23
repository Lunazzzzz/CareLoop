import { useState, FormEvent, DragEvent } from 'react';
import { User, DocumentExtractionResult } from '../types';
import { FileText, UploadCloud, CheckCircle, RefreshCw, AlertTriangle, Pill, Calendar, ClipboardCheck, ArrowRight, ShieldAlert } from 'lucide-react';

interface DocumentUploadProps {
  user: User;
  apiFetch: (url: string, options?: RequestInit) => Promise<any>;
  onRefreshData: () => void;
}

export default function DocumentUpload({ user, apiFetch, onRefreshData }: DocumentUploadProps) {
  const [docText, setDocText] = useState('');
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extraction results state
  const [extractedData, setExtractedData] = useState<DocumentExtractionResult | null>(null);
  const [selectedMeds, setSelectedMeds] = useState<Record<number, boolean>>({});
  const [selectedApps, setSelectedApps] = useState<Record<number, boolean>>({});
  const [selectedTasks, setSelectedTasks] = useState<Record<number, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Drag and drop state
  const [isDragging, setIsDragging] = useState(false);

  // Handle local file reading
  const handleFileChange = (file: File) => {
    if (!file) return;
    setFileName(file.name);
    setFileMimeType(file.type);
    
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

    setLoading(true);
    setError(null);
    setExtractedData(null);
    setSaveSuccess(false);

    try {
      const data = await apiFetch('/api/ai/extract-doc', {
        method: 'POST',
        body: JSON.stringify({
          documentText: docText || undefined,
          base64Data: fileBase64 || undefined,
          mimeType: fileMimeType || undefined,
        }),
      });

      if (data.error) throw new Error(data.error);

      setExtractedData(data);
      
      // Select all items by default for user review
      const medsSelection: Record<number, boolean> = {};
      data.medications?.forEach((_: any, idx: number) => { medsSelection[idx] = true; });
      setSelectedMeds(medsSelection);

      const appsSelection: Record<number, boolean> = {};
      data.appointments?.forEach((_: any, idx: number) => { appsSelection[idx] = true; });
      setSelectedApps(appsSelection);

      const tasksSelection: Record<number, boolean> = {};
      data.tasks?.forEach((_: any, idx: number) => { tasksSelection[idx] = true; });
      setSelectedTasks(tasksSelection);
    } catch (err: any) {
      setError(err.message || 'Analysis failed. Make sure your server and Gemini configurations are correct.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAndSave = async () => {
    if (!extractedData) return;
    setSaving(true);
    setError(null);

    try {
      // Save Confirmed Medications
      const medsToSave = extractedData.medications.filter((_, idx) => selectedMeds[idx]);
      for (const med of medsToSave) {
        await apiFetch('/api/medications', {
          method: 'POST',
          body: JSON.stringify(med),
        });
      }

      // Save Confirmed Appointments
      const appsToSave = extractedData.appointments.filter((_, idx) => selectedApps[idx]);
      for (const app of appsToSave) {
        await apiFetch('/api/appointments', {
          method: 'POST',
          body: JSON.stringify(app),
        });
      }

      // Save Confirmed Tasks
      const tasksToSave = extractedData.tasks.filter((_, idx) => selectedTasks[idx]);
      for (const task of tasksToSave) {
        await apiFetch('/api/tasks', {
          method: 'POST',
          body: JSON.stringify(task),
        });
      }

      setSaveSuccess(true);
      setExtractedData(null);
      setDocText('');
      setFileBase64(null);
      setFileName(null);
      onRefreshData();
    } catch (err: any) {
      setError(err.message || 'Failed to save confirmed items.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-purple-900 text-white p-5 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-display font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-emerald-400" />
            AI Doctor Note & Discharge Summarizer
          </h1>
          <p className="text-xs text-purple-100 max-w-2xl mt-1">
            Optionally upload an image of a clinical note, discharge instructions, or type in clinic prescriptions. CareLoop AI extracts medication schedules, tasks, and appointments.
          </p>
        </div>
      </div>

      <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-xl p-4 flex gap-3 text-amber-900">
        <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs">
          <span className="font-bold block text-amber-950 uppercase tracking-wider text-[10px]">Information Verification Rule</span>
          <p className="leading-relaxed">
            AI-extracted medical parameters are user-provided. They will NOT be automatically saved to your profile or medication lists. You must carefully review, adjust, and confirm each item before adding them.
          </p>
        </div>
      </div>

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
              disabled={loading}
              id="analyze-doc-btn"
              className="w-full py-3 px-4 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Analyzing Note with CareLoop AI...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Analyze Medical Note
                </>
              )}
            </button>
          </form>

          {saveSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold text-emerald-950 block text-xs">Medical Records Saved!</span>
                <p className="text-xs">Your confirmed appointments, medication orders, and tasks have been compiled and safely recorded.</p>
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
                <h3 className="font-display font-extrabold text-slate-900 text-base">Select Items to Confirm</h3>
                <p className="text-xs text-slate-500 mt-0.5">Check any items you verified. Unchecked items will be discarded.</p>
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
                        onClick={() => setSelectedApps(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                          selectedApps[idx]
                            ? 'bg-purple-50/50 border-purple-200 text-purple-900'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={!!selectedApps[idx]}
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
                        onClick={() => setSelectedMeds(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                          selectedMeds[idx]
                            ? 'bg-purple-50/50 border-purple-200 text-purple-900'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={!!selectedMeds[idx]}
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
                        onClick={() => setSelectedTasks(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                          selectedTasks[idx]
                            ? 'bg-purple-50/50 border-purple-200 text-purple-900'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={!!selectedTasks[idx]}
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
                <button
                  type="button"
                  onClick={handleConfirmAndSave}
                  disabled={saving}
                  id="confirm-extracted-records-btn"
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition cursor-pointer"
                >
                  <CheckCircle className="h-4.5 w-4.5" />
                  {saving ? 'Saving Confirmed Records...' : 'Confirm and Save Confirmed Items'}
                </button>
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
