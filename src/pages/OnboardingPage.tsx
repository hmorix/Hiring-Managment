import { useEffect, useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface OnboardingTask { id: string; title: string; description: string; is_completed: boolean; phase: string; }

export function OnboardingPage() {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<OnboardingTask[]>([]);
  const [loading, setLoading] = useState(true);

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

  const done = tasks.filter((t) => t.is_completed).length;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <p className="font-mono text-xs text-lime uppercase tracking-widest mb-2">New Member Setup</p>
      <h1 className="font-display text-3xl font-bold text-cream mb-2">Onboarding Checklist</h1>
      <p className="text-cream/60 text-sm mb-6">Complete all tasks to activate your HMorix workspace and unlock your Appointment Letter.</p>

      {/* Progress */}
      <div className="hm-card p-5 mb-8 flex items-center gap-6">
        <div className="text-4xl font-display font-bold text-lime">{done}/{tasks.length}</div>
        <div className="flex-1">
          <div className="text-sm text-cream/70 mb-2">Tasks completed</div>
          <div className="w-full bg-obsidian-3 rounded-full h-3">
            <div
              className="h-3 rounded-full bg-lime transition-all duration-500"
              style={{ width: tasks.length > 0 ? `${(done / tasks.length) * 100}%` : '0%' }}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-cream/60 text-sm">Loading tasks...</p>
      ) : (
        <div className="space-y-3">
          {tasks.map((task, idx) => (
            <button
              key={task.id}
              onClick={() => toggle(task)}
              className={`w-full text-left hm-card p-5 flex items-start gap-4 transition-all ${
                task.is_completed ? 'border-lime/40 bg-lime/5' : 'hm-card-hover'
              }`}
            >
              {task.is_completed ? (
                <CheckCircle2 className="w-6 h-6 text-lime shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-6 h-6 text-cream/30 shrink-0 mt-0.5" />
              )}
              <div>
                <div className={`font-display font-semibold text-sm ${task.is_completed ? 'text-lime line-through' : 'text-cream'}`}>
                  {idx + 1}. {task.title}
                </div>
                <div className="text-xs text-cream/60 mt-1">{task.description}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
