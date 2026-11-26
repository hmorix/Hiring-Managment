import { useState } from 'react';
import { Search, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { supabase, type JobApplication } from '../lib/supabase';

const STAGES = ['applied', 'screening', 'interview', 'selected', 'offer_sent', 'onboarded'] as const;

export function TrackApplicationPage() {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<JobApplication[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    setSearched(true);
    const q = input.trim();
    const { data } = await supabase
      .from('job_applications')
      .select('*, job_postings(title, department, employment_type)')
      .or(`application_code.ilike.${q},email.ilike.${q}`)
      .order('created_at', { ascending: false });
    setResults((data as JobApplication[]) || []);
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <p className="font-mono text-xs text-lime uppercase tracking-widest mb-2">Candidate Transparency</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-cream">Track Your Application</h1>
      <p className="text-cream/65 mt-2 mb-8">
        Enter your HMorix Application Code (e.g. <code className="text-lime">APP-2026-1234</code>) or registered email address.
      </p>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mb-10">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-cream/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="APP-2026-XXXX or candidate@email.com"
            className="hm-input pl-10"
          />
        </div>
        <button type="submit" disabled={loading} className="hm-btn-primary">
          {loading ? 'Searching...' : 'Check Status'}
        </button>
      </form>

      {searched && results.length === 0 && (
        <div className="hm-card p-8 text-center text-cream/60">No application found for "{input}".</div>
      )}

      <div className="space-y-6">
        {results.map((app) => {
          const isRejected = app.stage === 'rejected';
          const currentIdx = STAGES.indexOf(app.stage as (typeof STAGES)[number]);
          return (
            <div key={app.id} className="hm-card p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-xs text-lime">{app.application_code}</span>
                  <h2 className="font-display text-xl font-bold text-cream mt-1">
                    {app.job_postings?.title || 'HMorix Opening'} — {app.full_name}
                  </h2>
                  <p className="text-xs font-mono text-cream/55 mt-1">
                    Applied on {new Date(app.created_at).toLocaleDateString()} • {app.highest_qualification}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full font-mono text-xs uppercase ${
                    isRejected
                      ? 'bg-red-500/15 text-red-300 border border-red-500/40'
                      : 'bg-lime/15 text-lime border border-lime/30'
                  }`}
                >
                  {app.stage.replace('_', ' ')}
                </span>
              </div>

              {isRejected ? (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-sm text-red-200">
                  <XCircle className="w-5 h-5 shrink-0" />
                  Thank you for applying to HMorix. Unfortunately, we are moving forward with other candidates for this cohort.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2">
                  {STAGES.map((st, idx) => {
                    const done = idx <= currentIdx;
                    return (
                      <div
                        key={st}
                        className={`p-3 rounded-lg border text-center ${
                          done ? 'bg-lime/10 border-lime/40 text-lime' : 'bg-obsidian-3 border-cream/10 text-cream/40'
                        }`}
                      >
                        {done ? <CheckCircle2 className="w-4 h-4 mx-auto mb-1" /> : <Clock className="w-4 h-4 mx-auto mb-1" />}
                        <div className="font-mono text-[10px] uppercase">{st.replace('_', ' ')}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              {app.reviewer_notes && (
                <div className="p-3.5 rounded-lg bg-obsidian-3 border border-cream/10 text-sm text-cream/75">
                  <span className="font-mono text-xs text-lime block mb-1">HR NOTE</span>
                  {app.reviewer_notes}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
