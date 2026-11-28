import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award, Briefcase, Calendar, CheckCircle2, ChevronRight,
  Clock, Edit3, FileText, LogOut, User
} from 'lucide-react';
import { supabase, type AttendanceLog, type GeneratedDocument } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { downloadOfficialDocumentPdf } from '../lib/pdfGenerator';

export function PortalPage() {
  const navigate = useNavigate();
  const { user, profile, profileError, loading, isHR, refreshProfile, signOut } = useAuth();
  const [todayLog, setTodayLog] = useState<AttendanceLog | null>(null);
  const [punchLoading, setPunchLoading] = useState(false);
  const [certs, setCerts] = useState<GeneratedDocument[]>([]);
  const [onboardingCount, setOnboardingCount] = useState(0);
  const [onboardingDone, setOnboardingDone] = useState(0);
  const [weekHours, setWeekHours] = useState(0);

  useEffect(() => {
    if (!profile) return;
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

    supabase.from('attendance_logs').select('*').eq('user_id', profile.id).eq('work_date', today).maybeSingle()
      .then(({ data }) => setTodayLog(data as AttendanceLog | null));

    supabase.from('attendance_logs').select('total_minutes').eq('user_id', profile.id).gte('work_date', weekAgo)
      .then(({ data }) => {
        const mins = (data || []).reduce((s: number, r: { total_minutes: number }) => s + (r.total_minutes || 0), 0);
        setWeekHours(Math.round(mins / 60));
      });

    supabase.from('generated_documents').select('*').eq('user_id', profile.id).order('issued_at', { ascending: false })
      .then(({ data }) => setCerts((data as GeneratedDocument[]) || []));

    supabase.from('onboarding_tasks').select('id, is_completed').eq('user_id', profile.id)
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
    const { data } = await supabase.from('attendance_logs').insert({
      user_id: profile.id, work_date: today, punch_in: new Date().toISOString(),
      work_mode: 'Remote', status: 'present'
    }).select().single();
    setTodayLog(data as AttendanceLog);
    setPunchLoading(false);
  };

  const handlePunchOut = async () => {
    if (!todayLog || !profile) return;
    setPunchLoading(true);
    const now = new Date();
    const totalMins = Math.round((now.getTime() - new Date(todayLog.punch_in).getTime()) / 60000);
    const { data } = await supabase.from('attendance_logs')
      .update({ punch_out: now.toISOString(), total_minutes: totalMins })
      .eq('id', todayLog.id).select().single();
    setTodayLog(data as AttendanceLog);
    setPunchLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center font-mono text-sm" style={{ color: 'rgba(234,232,227,0.6)' }}>
        Loading your HMorix portal...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="hm-card p-6 sm:p-8 space-y-4" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
          <p className="font-mono text-xs uppercase" style={{ color: '#C8FF00' }}>Profile Setup Required</p>
          <h1 className="font-display text-2xl font-bold" style={{ color: '#EAE8E3' }}>Unable to load your profile</h1>
          <p className="text-sm" style={{ color: 'rgba(234,232,227,0.7)' }}>
            Signed in as <code style={{ color: '#C8FF00' }}>{user?.email}</code>, but the <code style={{ color: '#C8FF00' }}>profiles</code> table returned no record.
          </p>
          {profileError && (
            <div className="p-3 rounded-lg font-mono text-xs" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5' }}>
              {profileError}
            </div>
          )}
          <p className="text-xs" style={{ color: 'rgba(234,232,227,0.55)' }}>
            Run <code>supabase/schema.sql</code> and <code>supabase/storage.sql</code> in your{' '}
            <a href="https://supabase.com/dashboard/project/ouigbkolkigqtwuhmkfm/sql" target="_blank" rel="noreferrer" style={{ color: '#C8FF00' }}>Supabase SQL Editor</a>.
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
      <div className="hm-card p-6 sm:p-8" style={{ background: 'linear-gradient(135deg,#141414 0%,#141414 75%,rgba(200,255,0,0.04) 100%)' }}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="relative shrink-0">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.full_name}
                className="w-20 h-20 rounded-full object-cover"
                style={{ border: '2px solid #C8FF00' }} />
            ) : (
              <div className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(200,255,0,0.15)', border: '2px solid #C8FF00' }}>
                <User className="w-9 h-9" style={{ color: '#C8FF00' }} />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: '#EAE8E3' }}>{profile.full_name}</h1>
              <span className={`px-3 py-1 rounded-full text-xs font-mono border capitalize ${statusColor[profile.status] || statusColor.onboarding}`}>
                {profile.status}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-mono border capitalize" style={{ background: 'rgba(200,255,0,0.1)', borderColor: 'rgba(200,255,0,0.4)', color: '#C8FF00' }}>
                {profile.role}
              </span>
            </div>
            <p className="text-sm" style={{ color: 'rgba(234,232,227,0.7)' }}>{profile.designation} · {profile.department}</p>
            <div className="flex flex-wrap gap-4 mt-2 font-mono text-xs" style={{ color: 'rgba(234,232,227,0.55)' }}>
              <span>ID: <span style={{ color: '#C8FF00' }}>{profile.employee_code}</span></span>
              <span>{profile.email}</span>
              {profile.phone && <span>📱 {profile.phone}</span>}
              <span>Joined: {profile.join_date}</span>
              {profile.end_date && <span>End: {profile.end_date}</span>}
            </div>
            {profile.bio && (
              <p className="text-xs mt-2" style={{ color: 'rgba(234,232,227,0.6)' }}>{profile.bio}</p>
            )}
            {profile.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {profile.skills.map((s) => (
                  <span key={s} className="text-[10px] font-mono px-2 py-0.5 rounded"
                    style={{ background: 'rgba(200,255,0,0.1)', color: '#C8FF00' }}>{s}</span>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 flex-wrap shrink-0">
            <button onClick={() => navigate('/portal/edit-profile')} className="hm-btn-secondary text-sm">
              <Edit3 className="w-4 h-4" style={{ color: '#C8FF00' }} /> Edit Profile
            </button>
            <Link to="/portal/documents" className="hm-btn-secondary text-sm">
              <FileText className="w-4 h-4" style={{ color: '#C8FF00' }} /> Docs
            </Link>
            {isHR && (
              <Link to="/admin" className="hm-btn-primary text-sm">HR Console</Link>
            )}
            <button onClick={() => { signOut(); navigate('/login'); }} className="hm-btn-secondary text-sm"
              title="Sign out">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'This Week', value: `${weekHours}h`, icon: Clock, sub: 'hours logged' },
          { label: 'Onboarding', value: `${onboardingDone}/${onboardingCount}`, icon: CheckCircle2, sub: 'tasks done' },
          { label: 'Certificates', value: certs.length, icon: Award, sub: 'issued docs' },
          { label: 'Stipend', value: profile.stipend_or_ctc || '—', icon: Briefcase, sub: 'per month' },
        ].map((s) => (
          <div key={s.label} className="hm-card p-4 sm:p-5 flex items-start gap-3">
            <div className="p-2 rounded-lg shrink-0" style={{ background: 'rgba(200,255,0,0.1)', border: '1px solid rgba(200,255,0,0.25)' }}>
              <s.icon className="w-5 h-5" style={{ color: '#C8FF00' }} />
            </div>
            <div>
              <div className="text-xs font-mono" style={{ color: 'rgba(234,232,227,0.5)' }}>{s.label}</div>
              <div className="font-display font-bold text-lg" style={{ color: '#EAE8E3' }}>{s.value}</div>
              <div className="text-[10px] font-mono" style={{ color: 'rgba(234,232,227,0.4)' }}>{s.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Attendance Card */}
        <div className="hm-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5" style={{ color: '#C8FF00' }} />
            <h2 className="font-display font-semibold" style={{ color: '#EAE8E3' }}>Today's Attendance</h2>
          </div>
          <p className="text-xs font-mono" style={{ color: 'rgba(234,232,227,0.5)' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
          {!todayLog ? (
            <button onClick={handlePunchIn} disabled={punchLoading} className="hm-btn-primary w-full">
              {punchLoading ? 'Logging...' : '🟢 Punch In'}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="p-3 rounded-lg text-sm" style={{ background: 'rgba(200,255,0,0.1)', border: '1px solid rgba(200,255,0,0.3)' }}>
                <div className="font-mono text-xs mb-1" style={{ color: '#C8FF00' }}>PUNCHED IN</div>
                <div className="font-semibold" style={{ color: '#EAE8E3' }}>{new Date(todayLog.punch_in).toLocaleTimeString()}</div>
              </div>
              {todayLog.punch_out ? (
                <div className="p-3 rounded-lg text-sm" style={{ background: '#1C1C1C', border: '1px solid rgba(234,232,227,0.15)' }}>
                  <div className="font-mono text-xs mb-1" style={{ color: 'rgba(234,232,227,0.5)' }}>SESSION TOTAL</div>
                  <div className="font-semibold" style={{ color: '#EAE8E3' }}>
                    {Math.floor(todayLog.total_minutes / 60)}h {todayLog.total_minutes % 60}m
                  </div>
                </div>
              ) : (
                <button onClick={handlePunchOut} disabled={punchLoading} className="hm-btn-secondary w-full">
                  {punchLoading ? 'Saving...' : '🔴 Punch Out'}
                </button>
              )}
            </div>
          )}
          <Link to="/portal/attendance" className="text-xs font-mono flex items-center gap-1 hover:underline" style={{ color: '#C8FF00' }}>
            Full Attendance Log + Leave <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Onboarding Progress */}
        <div className="hm-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" style={{ color: '#C8FF00' }} />
            <h2 className="font-display font-semibold" style={{ color: '#EAE8E3' }}>Onboarding Checklist</h2>
          </div>
          <div className="text-4xl font-display font-bold" style={{ color: '#C8FF00' }}>
            {onboardingDone}/{onboardingCount}
          </div>
          <div className="w-full rounded-full h-2.5" style={{ background: '#1C1C1C' }}>
            <div className="h-2.5 rounded-full transition-all duration-500" style={{
              background: '#C8FF00',
              width: onboardingCount > 0 ? `${(onboardingDone / onboardingCount) * 100}%` : '0%'
            }} />
          </div>
          <p className="text-sm" style={{ color: 'rgba(234,232,227,0.6)' }}>
            {onboardingCount === 0
              ? 'HR will assign tasks after account setup.'
              : onboardingDone === onboardingCount
              ? '🎉 All tasks complete! Ready for certificate.'
              : `${onboardingCount - onboardingDone} tasks remaining`}
          </p>
          <Link to="/portal/onboarding" className="text-xs font-mono flex items-center gap-1 hover:underline" style={{ color: '#C8FF00' }}>
            View Checklist <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Quick Links */}
        <div className="hm-card p-6 space-y-3">
          <h2 className="font-display font-semibold" style={{ color: '#EAE8E3' }}>Quick Links</h2>
          {[
            { to: '/portal/attendance', icon: Calendar, label: 'Attendance & Leave History' },
            { to: '/portal/documents', icon: FileText, label: 'My Documents & Certificates' },
            { to: '/portal/onboarding', icon: CheckCircle2, label: 'Onboarding Tasks' },
            { to: '/portal/edit-profile', icon: Edit3, label: 'Edit Profile & Avatar' },
            { to: '/careers', icon: Briefcase, label: 'View All Job Openings' },
            { to: '/verify', icon: Award, label: 'Verify Certificate' },
          ].map((item) => (
            <Link key={item.to} to={item.to}
              className="flex items-center gap-3 p-3 rounded-xl text-sm transition"
              style={{ background: '#1C1C1C', border: '1px solid rgba(234,232,227,0.1)', color: 'rgba(234,232,227,0.8)' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(200,255,0,0.4)'; (e.currentTarget as HTMLElement).style.color = '#C8FF00'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(234,232,227,0.1)'; (e.currentTarget as HTMLElement).style.color = 'rgba(234,232,227,0.8)'; }}
            >
              <item.icon className="w-4 h-4 shrink-0" style={{ color: '#C8FF00' }} />
              {item.label}
              <ChevronRight className="w-4 h-4 ml-auto" style={{ color: 'rgba(234,232,227,0.4)' }} />
            </Link>
          ))}
        </div>
      </div>

      {/* Certificates */}
      {certs.length > 0 && (
        <div>
          <h2 className="font-display font-semibold text-xl mb-4" style={{ color: '#EAE8E3' }}>
            My Official Documents
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certs.map((cert) => (
              <div key={cert.id} className="hm-card hm-card-hover p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg" style={{ background: 'rgba(200,255,0,0.15)', border: '1px solid rgba(200,255,0,0.3)' }}>
                    <Award className="w-5 h-5" style={{ color: '#C8FF00' }} />
                  </div>
                  <div>
                    <div className="font-display font-semibold text-sm capitalize" style={{ color: '#EAE8E3' }}>
                      {cert.doc_type.replace(/_/g, ' ')}
                    </div>
                    <div className="font-mono text-xs mt-0.5" style={{ color: 'rgba(234,232,227,0.5)' }}>{cert.certificate_code}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'rgba(234,232,227,0.55)' }}>
                      Issued: {new Date(cert.issued_at).toLocaleDateString()}
                    </div>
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
