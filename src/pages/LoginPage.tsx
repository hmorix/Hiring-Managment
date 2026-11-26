import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Loader2, ShieldPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { HMorixLogo } from '../components/HMorixLogo';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // First-time Admin setup toggle
  const [setupMode, setSetupMode] = useState(false);
  const [fullName, setFullName] = useState('Harsh Sharma');
  const [setupMessage, setSetupMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      navigate('/portal');
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSetupMessage('');
    try {
      const resp = await fetch('/api/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, fullName })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Setup failed');
      setSetupMessage(data.message);
      setSetupMode(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to initialize admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 hm-grid-bg">
      <div className="hm-card max-w-md w-full p-7 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <HMorixLogo size={34} subtitle={setupMode ? 'INITIAL ADMIN SETUP' : 'HRM & INTERN LOGIN'} />
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold text-cream">
            {setupMode ? 'Create First Admin Account' : 'Sign in to HMorix HRM'}
          </h1>
          <p className="text-sm text-cream/60 mt-1">
            {setupMode
              ? 'One-time setup when no Admin exists in Supabase yet.'
              : 'Access your Intern Onboarding, Attendance, Certificates, or HR Command Center.'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
            {error}
          </div>
        )}
        {setupMessage && (
          <div className="p-3 rounded-lg bg-lime/15 border border-lime/40 text-lime text-xs">
            {setupMessage}
          </div>
        )}

        <form onSubmit={setupMode ? handleBootstrapAdmin : handleLogin} className="space-y-4">
          {setupMode && (
            <div>
              <label className="block text-xs font-mono text-cream/60 mb-1">Admin Full Name</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="hm-input" />
            </div>
          )}
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Work / Registered Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="hm-input" placeholder="you@hmorix.in" />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Password</label>
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="hm-input" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="hm-btn-primary w-full">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            {setupMode ? 'Initialize Admin Account' : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-cream/10 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => {
              setSetupMode(!setupMode);
              setError('');
            }}
            className="text-cream/60 hover:text-lime inline-flex items-center gap-1.5 font-mono"
          >
            <ShieldPlus className="w-3.5 h-3.5" />
            {setupMode ? 'Back to Sign In' : 'First-time Admin Setup'}
          </button>
          <a
            href={import.meta.env.VITE_EMPLOYEE_PORTAL_URL || 'https://team.hmorix.in'}
            className="text-lime hover:underline font-mono"
          >
            Employee Workspace →
          </a>
        </div>
      </div>
    </div>
  );
}
