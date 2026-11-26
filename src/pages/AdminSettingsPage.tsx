import { useEffect, useState } from 'react';
import { Save, TestTube } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Settings {
  id: string;
  company_name: string;
  support_email: string;
  hrm_portal_url: string;
  employee_portal_url: string;
  smtp_host: string;
  smtp_port: number;
  smtp_secure: boolean;
  smtp_user: string;
  smtp_pass: string;
  smtp_from_name: string;
  smtp_from_email: string;
  auto_onboarding_enabled: boolean;
  auto_offboarding_enabled: boolean;
}

export function AdminSettingsPage() {
  const { session } = useAuth();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState('');
  const [testEmail, setTestEmail] = useState('');

  useEffect(() => {
    supabase.from('system_settings').select('*').eq('id', 'default').single()
      .then(({ data }) => setSettings(data as Settings || null));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    await supabase.from('system_settings').upsert({ ...settings, id: 'default', updated_at: new Date().toISOString() });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleTest = async () => {
    if (!testEmail || !session) return;
    setTesting(true);
    setTestResult('');
    const resp = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({
        to: testEmail,
        subject: 'HMorix SMTP Test Email',
        templateType: 'test',
        html: `<div style="background:#0D0D0D;color:#EAE8E3;padding:24px;border-radius:12px;font-family:monospace;">
          <p style="color:#C8FF00;">✅ SMTP TEST SUCCESSFUL</p>
          <p>Your HMorix SMTP configuration is working correctly via <strong>${settings?.smtp_host}</strong>.</p>
          <p style="color:#888;font-size:12px;">hrm.hmorix.in Admin Settings Test — ${new Date().toLocaleString()}</p>
        </div>`
      })
    });
    const data = await resp.json();
    setTesting(false);
    setTestResult(resp.ok ? '✅ Test email sent successfully!' : '❌ ' + (data.error || 'Failed'));
  };

  if (!settings) return <div className="p-10 text-cream/60 text-sm">Loading settings...</div>;

  const field = (label: string, key: keyof Settings, type: 'text' | 'number' | 'email' | 'password' = 'text') => (
    <div>
      <label className="block text-xs font-mono text-cream/60 mb-1">{label}</label>
      <input
        type={type}
        value={String(settings[key] || '')}
        onChange={(e) => setSettings({ ...settings, [key]: type === 'number' ? parseInt(e.target.value) : e.target.value })}
        className="hm-input"
      />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <p className="font-mono text-xs text-lime uppercase tracking-widest mb-2">Admin Configuration</p>
      <h1 className="font-display text-3xl font-bold text-cream mb-6">SMTP & System Settings</h1>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Company Info */}
        <div className="hm-card p-6 space-y-4">
          <h2 className="font-display font-semibold text-cream border-b border-cream/10 pb-3">Company Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field('Company Name', 'company_name')}
            {field('Support Email', 'support_email', 'email')}
            {field('HRM Portal URL', 'hrm_portal_url')}
            {field('Employee Portal URL', 'employee_portal_url')}
          </div>
          <div className="flex gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={settings.auto_onboarding_enabled}
                onChange={(e) => setSettings({ ...settings, auto_onboarding_enabled: e.target.checked })}
                className="w-4 h-4 accent-lime" />
              <span className="text-sm text-cream/80">Auto Onboarding</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={settings.auto_offboarding_enabled}
                onChange={(e) => setSettings({ ...settings, auto_offboarding_enabled: e.target.checked })}
                className="w-4 h-4 accent-lime" />
              <span className="text-sm text-cream/80">Auto Offboarding</span>
            </label>
          </div>
        </div>

        {/* SMTP */}
        <div className="hm-card p-6 space-y-4">
          <h2 className="font-display font-semibold text-cream border-b border-cream/10 pb-3">Gmail SMTP Configuration</h2>
          <div className="p-3 rounded-lg bg-lime/10 border border-lime/30 text-xs text-cream/80">
            💡 Use Gmail: Host = <code className="text-lime">smtp.gmail.com</code>, Port = <code className="text-lime">587</code>.
            Generate a <strong>Google App Password</strong> at myaccount.google.com → Security → 2FA → App Passwords.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field('SMTP Host', 'smtp_host')}
            {field('SMTP Port', 'smtp_port', 'number')}
            {field('Gmail Address (SMTP User)', 'smtp_user', 'email')}
            {field('Gmail App Password (16 chars)', 'smtp_pass', 'password')}
            {field('From Name', 'smtp_from_name')}
            {field('From Email', 'smtp_from_email', 'email')}
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.smtp_secure}
              onChange={(e) => setSettings({ ...settings, smtp_secure: e.target.checked })}
              className="w-4 h-4 accent-lime" />
            <span className="text-sm text-cream/80">Use SSL (port 465) instead of STARTTLS</span>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button type="submit" disabled={saving} className="hm-btn-primary">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : saved ? '✅ Saved!' : 'Save All Settings'}
          </button>
        </div>
      </form>

      {/* SMTP Test */}
      <div className="hm-card p-6 mt-6 space-y-4">
        <h2 className="font-display font-semibold text-cream">Test SMTP Email</h2>
        <div className="flex gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            className="hm-input flex-1"
            placeholder="your-test@gmail.com"
          />
          <button onClick={handleTest} disabled={testing || !testEmail} className="hm-btn-secondary">
            <TestTube className="w-4 h-4 text-lime" /> {testing ? 'Sending...' : 'Send Test'}
          </button>
        </div>
        {testResult && (
          <div className={`p-3 rounded-lg text-sm ${testResult.startsWith('✅') ? 'bg-lime/15 text-lime border border-lime/40' : 'bg-red-500/15 text-red-300 border border-red-500/40'}`}>
            {testResult}
          </div>
        )}
      </div>
    </div>
  );
}
