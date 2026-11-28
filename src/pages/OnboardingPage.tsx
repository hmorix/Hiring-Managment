import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ClipboardList, ExternalLink, Loader2, Upload } from 'lucide-react';
import { supabase, uploadToBucket } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface OnboardingTask {
  id: string;
  title: string;
  description: string;
  is_completed: boolean;
  phase: 'onboarding' | 'offboarding' | string;
  document_url?: string | null;
}

export function OnboardingPage() {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<OnboardingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [phaseFilter, setPhaseFilter] = useState<'all' | 'onboarding' | 'offboarding'>('all');
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    supabase
      .from('onboarding_tasks')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at')
      .then(({ data }) => {
        setTasks((data as OnboardingTask[]) || []);
        setLoading(false);
      });
  }, [profile]);

  const toggle = async (task: OnboardingTask) => {
    const newVal = !task.is_completed;
    await supabase.from('onboarding_tasks').update({
      is_completed: newVal,
      completed_at: newVal ? new Date().toISOString() : null
    }).eq('id', task.id);
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, is_completed: newVal } : t));
  };

  const handleTaskUpload = async (taskId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploadingId(taskId);
    try {
      const { publicUrl } = await uploadToBucket('hmorix-documents', `onboarding/${profile.id}`, file);
      await supabase.from('onboarding_tasks').update({ document_url: publicUrl }).eq('id', taskId);
      setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, document_url: publicUrl } : t));
    } finally {
      setUploadingId(null);
    }
  };

  const visibleTasks = tasks.filter((t) => phaseFilter === 'all' || t.phase === phaseFilter);
  const done = visibleTasks.filter((t) => t.is_completed).length;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <p className="font-mono text-xs text-lime uppercase tracking-widest mb-2">New Member &amp; Exit Setup</p>
      <h1 className="font-display text-3xl font-bold text-cream mb-2">Onboarding &amp; Offboarding Checklist</h1>
      <p className="text-cream/60 text-sm mb-6">Complete all tasks and upload any required proofs to activate your HMorix workspace or complete clearance.</p>

      {/* Phase Filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        {(['all', 'onboarding', 'offboarding'] as const).map((phase) => (
          <button
            key={phase}
            onClick={() => setPhaseFilter(phase)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono capitalize transition ${
              phaseFilter === phase
                ? 'bg-lime text-obsidian font-semibold'
                : 'bg-obsidian-2 text-cream/65 hover:text-cream border border-cream/10'
            }`}
          >
            {phase === 'all' ? 'All Tasks' : phase}
          </button>
        ))}
      </div>

      {/* Progress */}
      <div className="hm-card p-5 mb-8 flex items-center gap-6">
        <div className="text-4xl font-display font-bold text-lime">{done}/{visibleTasks.length}</div>
        <div className="flex-1">
          <div className="text-sm text-cream/70 mb-2">Tasks completed</div>
          <div className="w-full bg-obsidian-3 rounded-full h-3">
            <div
              className="h-3 rounded-full bg-lime transition-all duration-500"
              style={{ width: visibleTasks.length > 0 ? `${(done / visibleTasks.length) * 100}%` : '0%' }}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-cream/60 text-sm">Loading tasks...</p>
      ) : visibleTasks.length === 0 ? (
        <div className="hm-card p-10 text-center space-y-3">
          <ClipboardList className="w-10 h-10 text-lime/60 mx-auto" />
          <div className="font-display font-semibold text-cream">No tasks assigned yet</div>
          <p className="text-xs text-cream/60 max-w-md mx-auto">
            Your HR team will assign onboarding tasks after account activation. Check back soon.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleTasks.map((task, idx) => (
            <div
              key={task.id}
              className={`hm-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                task.is_completed ? 'border-lime/40 bg-lime/5' : 'hm-card-hover'
              }`}
            >
              <button
                onClick={() => toggle(task)}
                className="flex items-start gap-4 text-left flex-1"
              >
                {task.is_completed ? (
                  <CheckCircle2 className="w-6 h-6 text-lime shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-6 h-6 text-cream/30 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-display font-semibold text-sm ${task.is_completed ? 'text-lime line-through' : 'text-cream'}`}>
                      {idx + 1}. {task.title}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-obsidian-3 text-cream/60 capitalize">
                      {task.phase}
                    </span>
                  </div>
                  <div className="text-xs text-cream/60 mt-1">{task.description}</div>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0 pl-10 sm:pl-0">
                {task.document_url && (
                  <a
                    href={task.document_url}
                    target="_blank"
                    rel="noreferrer"
                    className="hm-btn-secondary text-xs !py-1.5 !px-3"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-lime" /> Proof
                  </a>
                )}
                <label className="hm-btn-secondary text-xs !py-1.5 !px-3 cursor-pointer">
                  {uploadingId === task.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-lime" />}
                  {task.document_url ? 'Replace' : 'Upload Doc'}
                  <input type="file" onChange={(e) => handleTaskUpload(task.id, e)} className="hidden" disabled={uploadingId === task.id} />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
