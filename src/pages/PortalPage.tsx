import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award, Briefcase, Calendar, CheckCircle2, ChevronRight, Clock, FileText, User
} from 'lucide-react';
import { supabase, type AttendanceLog, type GeneratedDocument } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { downloadOfficialDocumentPdf } from '../lib/pdfGenerator';

export function PortalPage() {
  const { user, profile, profileError, loading, isHR, refreshProfile, signOut } = useAuth();
  const [todayLog, setTodayLog] = useState<AttendanceLog | null>(null);
  const [punchLoading, setPunchLoading] = useState(false);
  const [certs, setCerts] = useState<GeneratedDocument[]>([]);
  const [onboardingCount, setOnboardingCount] = useState(0);
  const [onboardingDone, setOnboardingDone] = useState(0);

  useEffect(() => {
    if (!profile) return;
    const today = new Date().toISOString().slice(0, 10);

    supabase
      .from('attendance_logs')
      .select('*')
      .eq('user_id', profile.id)
      .eq('work_date', today)
      .maybeSingle()
      .then(({ data }) => setTodayLog(data as AttendanceLog | null));

    supabase
      .from('generated_documents')
      .select('*')
      .eq('user_id', profile.id)
      .order('issued_at', { ascending: false })
      .then(({ data }) => setCerts((data as GeneratedDocument[]) || []));

    supabase
      .from('onboarding_tasks')
      .select('id, is_completed')
      .eq('user_id', profile.id)
      .then(({ data }) => {
        const all = data || [];
        setOnboardingCount(all.length);
        setOnboardingDone(all.filter((t: { is_completed: boolean }) => t.is_completed).length);
      });
  }, [profile]);

  const handlePunchIn = async () => {
    if (!profile) return;
    setPunchLoading(true);
    const today = new Date().toISOString().slice(0, 10);
    const { data } = await supabase
      .from('attendance_logs')
      .insert({
        user_id: profile.id,
        work_date: today,
        punch_in: new Date().toISOString(),
        work_mode: 'Remote',
        status: 'present'
      })
      .select()
      .single();
    setTodayLog(data as AttendanceLog);
    setPunchLoading(false);
  };

  const handlePunchOut = async () => {
    if (!todayLog || !profile) return;
    setPunchLoading(true);
    const now = new Date();
    const punchIn = new Date(todayLog.punch_in);
    const totalMins = Math.round((now.getTime() - punchIn.getTime()) / 60000);
    const { data } = await supabase
      .from('attendance_logs')
      .update({ punch_out: now.toISOString(), total_minutes: totalMins })
      .eq('id', todayLog.id)
      .select()
      .single();
    setTodayLog(data as AttendanceLog);
    setPunchLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-cream/60 font-mono text-sm">
        Loading your HMorix portal...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="hm-card p-6 sm:p-8 space-y-4 border-red-500/30">
          <p className="font-mono text-xs text-lime uppercase">Profile Setup Required</p>
          <h1 className="font-display text-2xl font-bold text-cream">Unable to load your profile</h1>
          <p className="text-sm text-cream/70">
            Signed in as <code className="text-lime">{user?.email}</code>, but the <code className="text-lime">profiles</code> table returned no record.
          </p>
          {profileError && (
            <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-mono">
              {profileError}
            </div>
          )}
          <p className="text-xs text-cream/55">
            Make sure you have run <code>supabase/schema.sql</code> and <code>supabase/storage.sql</code> in your Supabase SQL Editor.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button onClick={() => refreshProfile()} className="hm-btn-primary">Retry</button>
            <button onClick={() => signOut()} className="hm-btn-secondary">Sign Out</button>
          </div>
        </div>
      </div>
    );
  }

  const statusColor: Record<string, string> = {
    onboarding: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40',
    active: 'bg-lime/15 text-lime border-lime/40',
    offboarding: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    completed: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
    terminated: 'bg-red-500/15 text-red-300 border-red-500/40'
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Profile Header */}
      <div className="hm-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div className="relative">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.full_name} className="w-20 h-20 rounded-full object-cover border-2 border-lime" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-lime/20 border-2 border-lime flex items-center justify-center">
              <User className="w-9 h-9 text-lime" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-cream">{profile.full_name}</h1>
            <span className={`px-3 py-1 rounded-full text-xs font-mono border capitalize ${statusColor[profile.status] || statusColor.onboarding}`}>
              {profile.status}
            </span>
          </div>
          <p className="text-sm text-cream/70">{profile.designation} · {profile.department}</p>
          <div className="flex flex-wrap gap-4 mt-2 text-xs font-mono text-cream/55">
            <span>ID: <span className="text-lime">{profile.employee_code}</span></span>
            <span>{profile.email}</span>
            <span>Joined: {profile.join_date}</span>
            {profile.end_date && <span>End: {profile.end_date}</span>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/portal/documents" className="hm-btn-secondary text-sm">
            <FileText className="w-4 h-4 text-lime" /> Docs
          </Link>
          {isHR && (
            <Link to="/admin" className="hm-btn-primary text-sm">
              HR Console
            </Link>
          )}
        </div>
      </div>

      {/* Attendance Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="hm-card p-6 space-y-4 md:col-span-1">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-lime" />
            <h2 className="font-display font-semibold text-cream">Today's Attendance</h2>
          </div>
          <p className="text-xs font-mono text-cream/50">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>

          {!todayLog ? (
            <button onClick={handlePunchIn} disabled={punchLoading} className="hm-btn-primary w-full">
              {punchLoading ? 'Logging...' : '🟢 Punch In'}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-lime/10 border border-lime/30 text-sm">
                <div className="font-mono text-xs text-lime mb-1">PUNCHED IN</div>
                <div className="font-semibold text-cream">{new Date(todayLog.punch_in).toLocaleTimeString()}</div>
              </div>
              {todayLog.punch_out ? (
                <div className="p-3 rounded-lg bg-obsidian-3 border border-cream/15 text-sm">
                  <div className="font-mono text-xs text-cream/50 mb-1">SESSION TOTAL</div>
                  <div className="font-semibold text-cream">{Math.floor(todayLog.total_minutes / 60)}h {todayLog.total_minutes % 60}m</div>
                </div>
              ) : (
                <button onClick={handlePunchOut} disabled={punchLoading} className="hm-btn-secondary w-full">
                  {punchLoading ? 'Saving...' : '🔴 Punch Out'}
                </button>
              )}
            </div>
          )}
          <Link to="/portal/attendance" className="text-xs font-mono text-lime hover:underline flex items-center gap-1">
            Full Attendance Log <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Onboarding Progress */}
        <div className="hm-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-lime" />
            <h2 className="font-display font-semibold text-cream">Onboarding Checklist</h2>
          </div>
          <div className="text-3xl font-display font-bold text-lime">
            {onboardingDone}/{onboardingCount}
          </div>
          <div className="w-full bg-obsidian-3 rounded-full h-2.5">
            <div
              className="h-2.5 rounded-full bg-lime transition-all duration-500"
              style={{ width: onboardingCount > 0 ? `${(onboardingDone / onboardingCount) * 100}%` : '0%' }}
            />
          </div>
          <p className="text-sm text-cream/60">
            {onboardingDone === onboardingCount && onboardingCount > 0
              ? 'All tasks complete! 🎉'
              : `${onboardingCount - onboardingDone} tasks remaining`}
          </p>
          <Link to="/portal/onboarding" className="text-xs font-mono text-lime hover:underline flex items-center gap-1">
            View Checklist <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Quick Links */}
        <div className="hm-card p-6 space-y-3">
          <h2 className="font-display font-semibold text-cream">Quick Links</h2>
          {[
            { to: '/portal/attendance', icon: Calendar, label: 'Attendance & Leave' },
            { to: '/portal/documents', icon: FileText, label: 'My Documents & Certs' },
            { to: '/portal/onboarding', icon: CheckCircle2, label: 'Onboarding Tasks' },
            { to: '/careers', icon: Briefcase, label: 'View All Job Openings' },
            { to: '/verify', icon: Award, label: 'Verify Certificate' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center gap-3 p-3 rounded-xl bg-obsidian-3 border border-cream/10 hover:border-lime/40 hover:text-lime transition text-sm text-cream/80"
            >
              <item.icon className="w-4 h-4 text-lime shrink-0" />
              {item.label}
              <ChevronRight className="w-4 h-4 ml-auto text-cream/40" />
            </Link>
          ))}
        </div>
      </div>

      {/* Certificates */}
      {certs.length > 0 && (
        <div>
          <h2 className="font-display font-semibold text-xl text-cream mb-4">My Official Documents</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certs.map((cert) => (
              <div key={cert.id} className="hm-card hm-card-hover p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-lime/15 border border-lime/30">
                    <Award className="w-5 h-5 text-lime" />
                  </div>
                  <div>
                    <div className="font-display font-semibold text-sm text-cream capitalize">{cert.doc_type.replace(/_/g, ' ')}</div>
                    <div className="font-mono text-xs text-cream/50 mt-0.5">{cert.certificate_code}</div>
                    <div className="text-xs text-cream/55 mt-0.5">Issued: {new Date(cert.issued_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <button onClick={() => downloadOfficialDocumentPdf(cert)} className="hm-btn-secondary text-xs !py-1.5 !px-3">
                  Download PDF
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
