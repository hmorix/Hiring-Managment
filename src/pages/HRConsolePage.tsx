import React, { useEffect, useState } from 'react';

import {
  Award, Calendar, CheckCircle2, ClipboardCheck, FileText, Loader2, Mail, Plus, Search,
  Settings, Trash2, User, UserMinus, Users, X, XCircle, Briefcase
} from 'lucide-react';
import { supabase, type JobApplication, type Profile } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { downloadOfficialDocumentPdf } from '../lib/pdfGenerator';

type AdminTab = 'applications' | 'people' | 'leaves' | 'jobs' | 'certificates' | 'email_logs';

export function HRConsolePage() {
  const { session } = useAuth();
  const [tab, setTab] = useState<AdminTab>('applications');
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [people, setPeople] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Provision modal state
  const [provisionApp, setProvisionApp] = useState<JobApplication | null>(null);
  const [provisioning, setProvisioning] = useState(false);
  const [provisionResult, setProvisionResult] = useState<{ code: string; pass: string; emailStatus: string } | null>(null);
  const [provisionRole, setProvisionRole] = useState('intern');
  const [provisionDesig, setProvisionDesig] = useState('Software Engineering Intern');
  const [provisionStipend, setProvisionStipend] = useState('₹10,000 / month');
  const [provisionJoin, setProvisionJoin] = useState(new Date().toISOString().slice(0, 10));
  const [provisionEnd, setProvisionEnd] = useState('');

  // Certificate modal
  const [certModal, setCertModal] = useState<Profile | null>(null);
  const [certType, setCertType] = useState<'internship_certificate' | 'experience_letter' | 'offer_letter' | 'relieving_letter' | 'nda'>('internship_certificate');
  const [certGrade, setCertGrade] = useState('Outstanding');
  const [certSummary, setCertSummary] = useState('');
  const [certLoading, setCertLoading] = useState(false);
  const [certResult, setCertResult] = useState('');

  useEffect(() => {
    if (tab === 'applications') {
      setLoading(true);
      supabase.from('job_applications')
        .select('*, job_postings(title, department, employment_type)')
        .order('created_at', { ascending: false })
        .then(({ data }) => { setApplications((data as JobApplication[]) || []); setLoading(false); });
    }
    if (tab === 'people') {
      setLoading(true);
      supabase.from('profiles').select('*').order('created_at', { ascending: false })
        .then(({ data }) => { setPeople((data as Profile[]) || []); setLoading(false); });
    }
  }, [tab]);

  const updateAppStage = async (id: string, stage: string) => {
    await supabase.from('job_applications').update({ stage }).eq('id', id);
    setApplications((prev) => prev.map((a) => a.id === id ? { ...a, stage: stage as JobApplication['stage'] } : a));
  };

  const updateReviewerNotes = async (id: string, reviewer_notes: string) => {
    await supabase.from('job_applications').update({ reviewer_notes }).eq('id', id);
    setApplications((prev) => prev.map((a) => a.id === id ? { ...a, reviewer_notes } : a));
  };

  const updatePersonRole = async (id: string, role: string) => {
    await supabase.from('profiles').update({ role }).eq('id', id);
    setPeople((prev) => prev.map((p) => p.id === id ? { ...p, role: role as Profile['role'] } : p));
  };

  const offboardPerson = async (person: Profile) => {
    if (!confirm(`Start offboarding for ${person.full_name}?`)) return;
    await supabase.from('profiles').update({ status: 'offboarding' }).eq('id', person.id);
    setPeople((prev) => prev.map((x) => x.id === person.id ? { ...x, status: 'offboarding' } : x));
    if (session) {
      await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          to: person.email,
          subject: `HMorix Offboarding Initiated — ${person.full_name}`,
          templateType: 'offboarding',
          html: `
            <div style="background:#0D0D0D;color:#EAE8E3;font-family:Inter,Arial,sans-serif;padding:32px;border-radius:12px;max-width:620px;margin:0 auto;border:1px solid #262626;">
              <p style="color:#C8FF00;font-family:monospace;font-size:12px;letter-spacing:2px;">HMORIX TECHNOLOGIES</p>
              <h1 style="font-size:22px;color:#EAE8E3;margin:12px 0;">Offboarding Checklist Initiated</h1>
              <p style="color:#CFCBC4;">Hi ${person.full_name}, your offboarding process has been initiated. Please complete your clearance tasks in the <a href="https://hrm.hmorix.in/portal/onboarding" style="color:#C8FF00;">HMorix Portal</a> to receive your Relieving Letter &amp; Certificate.</p>
            </div>
          `
        })
      });
    }
  };

  const handleProvision = async () => {
    if (!provisionApp || !session) return;
    setProvisioning(true);
    setProvisionResult(null);
    const resp = await fetch('/api/provision-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({
        applicationId: provisionApp.id,
        email: provisionApp.email,
        fullName: provisionApp.full_name,
        phone: provisionApp.phone,
        role: provisionRole,
        designation: provisionDesig,
        employmentType: provisionRole === 'intern' ? 'intern' : 'full_time',
        stipendOrCtc: provisionStipend,
        joinDate: provisionJoin,
        endDate: provisionEnd || null,
        sendWelcomeEmail: true
      })
    });
    const data = await resp.json();
    setProvisioning(false);
    if (resp.ok) {
      setProvisionResult({ code: data.employeeCode, pass: data.tempPassword, emailStatus: data.emailStatus });
      setApplications((prev) => prev.map((a) => a.id === provisionApp.id ? { ...a, stage: 'onboarded' } : a));
    }
  };

  const handleIssueCert = async () => {
    if (!certModal || !session) return;
    setCertLoading(true);
    setCertResult('');
    const year = new Date().getFullYear();
    const certCode = `HMX-CERT-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data, error } = await supabase.from('generated_documents').insert({
      user_id: certModal.id,
      doc_type: certType,
      certificate_code: certCode,
      recipient_name: certModal.full_name,
      recipient_email: certModal.email,
      role_title: certModal.designation,
      department: certModal.department,
      start_date: certModal.join_date,
      end_date: certModal.end_date,
      stipend_or_ctc: certModal.stipend_or_ctc,
      performance_grade: certGrade,
      project_summary: certSummary,
      issued_by: (await supabase.auth.getUser()).data.user?.id
    }).select().single();

    if (!error && data) {
      // Auto-send email
      await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          to: certModal.email,
          subject: `Your HMorix ${certType.replace(/_/g, ' ')} — ${certCode}`,
          templateType: 'certificate',
          html: `
            <div style="background:#0D0D0D;color:#EAE8E3;font-family:Inter,Arial,sans-serif;padding:32px;border-radius:12px;max-width:620px;margin:0 auto;border:1px solid #262626;">
              <p style="color:#C8FF00;font-family:monospace;font-size:12px;letter-spacing:2px;">HMORIX TECHNOLOGIES</p>
              <h1 style="font-size:22px;color:#EAE8E3;margin:12px 0;">Your ${certType.replace(/_/g, ' ')} is ready, ${certModal.full_name}!</h1>
              <p style="color:#CFCBC4;">Certificate ID: <code style="color:#C8FF00;">${certCode}</code></p>
              <p style="color:#CFCBC4;">Verify at: <a href="https://hrm.hmorix.in/verify/${certCode}" style="color:#C8FF00;">hrm.hmorix.in/verify/${certCode}</a></p>
            </div>
          `
        })
      });
      setCertResult(`✅ ${certCode} issued & email sent!`);
      // Trigger PDF download
      downloadOfficialDocumentPdf(data as Parameters<typeof downloadOfficialDocumentPdf>[0]);
    } else {
      setCertResult('❌ Error: ' + (error?.message || 'Unknown error'));
    }
    setCertLoading(false);
  };

  const filteredApps = applications.filter((a) =>
    !search || a.full_name.toLowerCase().includes(search.toLowerCase()) || a.email.toLowerCase().includes(search.toLowerCase())
  );
  const filteredPeople = people.filter((p) =>
    !search || p.full_name.toLowerCase().includes(search.toLowerCase()) || p.email.toLowerCase().includes(search.toLowerCase())
  );

  const STAGE_COLORS: Record<string, string> = {
    applied: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
    screening: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40',
    interview: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
    selected: 'bg-lime/15 text-lime border-lime/40',
    offer_sent: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    onboarded: 'bg-lime/15 text-lime border-lime/40',
    rejected: 'bg-red-500/15 text-red-300 border-red-500/40',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-lime uppercase tracking-widest mb-1">HMorix HR Command Center</p>
          <h1 className="font-display text-3xl font-bold text-cream">HR & Admin Console</h1>
        </div>
        <div className="flex gap-2">
          <a href="/admin/settings" className="hm-btn-secondary text-sm">
            <Settings className="w-4 h-4 text-lime" /> SMTP Settings
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-cream/10 pb-3">
        {([
          { key: 'applications', label: 'Applications', icon: FileText },
          { key: 'people', label: 'People & Interns', icon: Users },
          { key: 'leaves', label: 'Leave Requests', icon: Calendar },
          { key: 'jobs', label: 'Job Postings', icon: Briefcase },
          { key: 'certificates', label: 'Issue Docs', icon: Award },
          { key: 'email_logs', label: 'Email Logs', icon: Mail },
        ] as { key: AdminTab; label: string; icon: React.ElementType }[]).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => { setTab(key); setSearch(''); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
              tab === key ? 'bg-lime text-obsidian font-semibold' : 'text-cream/70 hover:text-cream bg-obsidian-2 hover:bg-obsidian-3'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-cream/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} className="hm-input pl-10" placeholder="Search name or email..." />
      </div>

      {/* APPLICATIONS TAB */}
      {tab === 'applications' && (
        <div className="space-y-3">
          {loading ? <p className="text-cream/60 text-sm">Loading applications...</p> :
            filteredApps.length === 0 ? <p className="text-cream/60 text-sm">No applications found.</p> :
            filteredApps.map((app) => (
              <div key={app.id}
                className="hm-card p-5 flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-semibold text-cream">{app.full_name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${STAGE_COLORS[app.stage] || ''}`}>
                      {app.stage.replace('_', ' ')}
                    </span>
                    <span className="font-mono text-xs text-cream/50">{app.application_code}</span>
                  </div>
                  <div className="text-xs text-cream/60 mt-1">
                    {app.email} · {app.phone} · {app.highest_qualification} · {app.job_postings?.title || 'Open'}
                  </div>
                  {app.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {app.skills.slice(0, 5).map((s) => (
                        <span key={s} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-obsidian-3 text-cream/60">{s}</span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      defaultValue={app.reviewer_notes || ''}
                      onBlur={(e) => {
                        if (e.target.value !== (app.reviewer_notes || '')) {
                          updateReviewerNotes(app.id, e.target.value);
                        }
                      }}
                      placeholder="Add HR reviewer notes (auto-saves on blur)..."
                      className="hm-input !py-1 !px-2.5 text-xs max-w-md"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <select
                    value={app.stage}
                    onChange={(e) => updateAppStage(app.id, e.target.value)}
                    className="hm-input !w-auto text-xs"
                  >
                    {['applied', 'screening', 'interview', 'selected', 'offer_sent', 'onboarded', 'rejected'].map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                  {app.resume_url && (
                    <a href={app.resume_url} target="_blank" rel="noreferrer" className="hm-btn-secondary text-xs !py-1.5 !px-3">Resume</a>
                  )}
                  {(app.stage === 'selected' || app.stage === 'offer_sent') && (
                    <button onClick={() => { setProvisionApp(app); setProvisionDesig(app.job_postings?.title || 'Intern'); }}
                      className="hm-btn-primary text-xs !py-1.5 !px-3">
                      <User className="w-3.5 h-3.5" /> Onboard
                    </button>
                  )}
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* PEOPLE TAB */}
      {tab === 'people' && (
        <div className="overflow-x-auto hm-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cream/10">
                {['Name', 'Email', 'Role', 'Department', 'Status', 'Join', 'Actions'].map((h) => (
                  <th key={h} className="text-left p-3 font-mono text-xs text-cream/50">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="p-6 text-cream/60">Loading...</td></tr>
              ) : filteredPeople.map((p) => (
                <tr key={p.id} className="border-b border-cream/5 hover:bg-obsidian-3 transition">
                  <td className="p-3 font-semibold text-cream whitespace-nowrap">{p.full_name}</td>
                  <td className="p-3 text-cream/70 text-xs">{p.email}</td>
                  <td className="p-3">
                    <select
                      value={p.role}
                      onChange={(e) => updatePersonRole(p.id, e.target.value)}
                      className="hm-input !w-auto !py-1 !px-2 text-xs font-mono"
                    >
                      <option value="intern">intern</option>
                      <option value="employee">employee</option>
                      <option value="team_leader">team_leader</option>
                      <option value="hr">hr</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="p-3 text-cream/70 text-xs">{p.department}</td>
                  <td className="p-3">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border capitalize ${
                      p.status === 'active' ? 'bg-lime/15 text-lime border-lime/40' :
                      p.status === 'onboarding' ? 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40' :
                      p.status === 'offboarding' ? 'bg-orange-500/15 text-orange-300 border-orange-500/40' :
                      'bg-red-500/15 text-red-300 border-red-500/40'
                    }`}>{p.status}</span>
                  </td>
                  <td className="p-3 text-cream/60 text-xs font-mono">{p.join_date}</td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      <button onClick={() => { setCertModal(p); setTab('certificates' as AdminTab); }}
                        title="Issue Certificate / Document"
                        className="p-1.5 rounded bg-obsidian-3 border border-cream/10 hover:border-lime/40 text-cream/70 hover:text-lime transition">
                        <Award className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          if (!confirm(`Seed default onboarding checklist for ${p.full_name}?`)) return;
                          const { data: existing } = await supabase.from('onboarding_tasks').select('id').eq('user_id', p.id).limit(1);
                          if (existing && existing.length > 0) {
                            alert(`${p.full_name} already has onboarding tasks.`);
                            return;
                          }
                          await supabase.from('onboarding_tasks').insert([
                            { user_id: p.id, phase: 'onboarding', title: 'Upload Profile Photo & Update Bio', description: 'Upload a professional headshot to HMorix Storage for your ID badge & certificate.' },
                            { user_id: p.id, phase: 'onboarding', title: 'Submit Educational Qualification & College NOC', description: 'Upload degree marksheet / enrollment proof in the Qualification Vault.' },
                            { user_id: p.id, phase: 'onboarding', title: 'Upload Government ID Proof (Aadhaar / PAN)', description: 'Required for HR compliance and stipend/payroll verification.' },
                            { user_id: p.id, phase: 'onboarding', title: 'Acknowledge Offer Letter & NDA Policy', description: 'Review your generated Offer Letter and confidentiality agreement.' },
                            { user_id: p.id, phase: 'onboarding', title: 'First Attendance Punch-In & Workspace Login', description: 'Log into team.hmorix.in and complete your first daily attendance check-in.' },
                            { user_id: p.id, phase: 'onboarding', title: 'Change Temporary Password & Secure Account', description: 'Visit /portal/edit-profile and replace your temporary password.' }
                          ]);
                          alert(`Seeded 6 onboarding tasks for ${p.full_name}!`);
                        }}
                        title="Seed Default Onboarding Checklist"
                        className="p-1.5 rounded bg-obsidian-3 border border-cream/10 hover:border-lime/40 text-cream/70 hover:text-lime transition">
                        <ClipboardCheck className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => offboardPerson(p)}
                        title="Initiate Offboarding"
                        className="p-1.5 rounded bg-obsidian-3 border border-cream/10 hover:border-orange-400/40 text-cream/70 hover:text-orange-300 transition">
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`Mark ${p.full_name} as TERMINATED?`)) {
                            await supabase.from('profiles').update({ status: 'terminated' }).eq('id', p.id);
                            setPeople((prev) => prev.map((x) => x.id === p.id ? { ...x, status: 'terminated' } : x));
                          }
                        }}
                        title="Terminate"
                        className="p-1.5 rounded bg-obsidian-3 border border-cream/10 hover:border-red-500/40 text-cream/70 hover:text-red-400 transition">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CERTIFICATES / DOCUMENT ISSUANCE TAB */}
      {tab === 'certificates' && (
        <div className="hm-card p-6 max-w-xl">
          <h2 className="font-display font-semibold text-cream mb-4">Issue Official Document</h2>
          {!certModal ? (
            <div>
              <p className="text-sm text-cream/60 mb-4">Select a person from the People tab to issue a document, or search here:</p>
              <div className="space-y-2">
                {people.slice(0, 10).map((p) => (
                  <button key={p.id} onClick={() => setCertModal(p)}
                    className="w-full text-left p-3 rounded-lg bg-obsidian-3 border border-cream/10 hover:border-lime/40 transition">
                    <div className="text-sm font-semibold text-cream">{p.full_name}</div>
                    <div className="text-xs text-cream/55">{p.email} · {p.designation}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-lime/10 border border-lime/30">
                <div>
                  <div className="font-semibold text-cream">{certModal.full_name}</div>
                  <div className="text-xs text-cream/60">{certModal.designation} · {certModal.department}</div>
                </div>
                <button onClick={() => { setCertModal(null); setCertResult(''); }} className="p-1.5 rounded text-cream/60 hover:text-cream">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Document Type</label>
                <select value={certType} onChange={(e) => setCertType(e.target.value as typeof certType)} className="hm-input">
                  <option value="internship_certificate">Internship Certificate</option>
                  <option value="offer_letter">Offer Letter</option>
                  <option value="experience_letter">Experience Letter</option>
                  <option value="relieving_letter">Relieving Letter</option>
                  <option value="nda">NDA Agreement</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Performance Grade</label>
                <select value={certGrade} onChange={(e) => setCertGrade(e.target.value)} className="hm-input">
                  <option>Outstanding</option>
                  <option>Excellent</option>
                  <option>Good</option>
                  <option>Satisfactory</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Project / Performance Summary</label>
                <textarea rows={3} value={certSummary} onChange={(e) => setCertSummary(e.target.value)} className="hm-input"
                  placeholder="Built AI agent pipelines, led BillingFlow onboarding module, 95% attendance..." />
              </div>

              {certResult && (
                <div className={`p-3 rounded-lg text-sm ${certResult.startsWith('✅') ? 'bg-lime/15 text-lime border border-lime/40' : 'bg-red-500/15 text-red-300 border border-red-500/40'}`}>
                  {certResult}
                </div>
              )}

              <button onClick={handleIssueCert} disabled={certLoading} className="hm-btn-primary w-full">
                {certLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
                Issue & Email Document + Download PDF
              </button>
            </div>
          )}
        </div>
      )}

      {/* LEAVE REQUESTS TAB */}
      {tab === 'leaves' && <LeaveRequestsTab search={search} />}

      {/* EMAIL LOGS TAB */}
      {tab === 'email_logs' && <EmailLogsTab />}

      {/* JOBS TAB */}
      {tab === 'jobs' && <JobsManagementTab />}

      {/* PROVISION MODAL */}
      {provisionApp && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-obsidian-2 border border-cream/15 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-lime uppercase">1-Click Onboard & Email Credentials</p>
                <h2 className="font-display text-xl font-bold text-cream mt-1">{provisionApp.full_name}</h2>
                <p className="text-xs text-cream/55">{provisionApp.email}</p>
              </div>
              <button onClick={() => { setProvisionApp(null); setProvisionResult(null); }} className="p-2 rounded text-cream/60 hover:text-cream">
                <X className="w-5 h-5" />
              </button>
            </div>

            {provisionResult ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-lime/10 border border-lime/40 space-y-2">
                  <div className="font-mono text-xs text-lime">ACCOUNT CREATED!</div>
                  <div className="text-sm text-cream">Employee Code: <span className="text-lime font-bold">{provisionResult.code}</span></div>
                  <div className="text-sm text-cream">Temp Password: <code className="text-lime">{provisionResult.pass}</code></div>
                  <div className="text-sm text-cream">Email: <span className="capitalize text-lime">{provisionResult.emailStatus}</span></div>
                </div>
                <button onClick={() => { setProvisionApp(null); setProvisionResult(null); }} className="hm-btn-primary w-full">Done</button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-cream/60 mb-1">Role</label>
                    <select value={provisionRole} onChange={(e) => setProvisionRole(e.target.value)} className="hm-input">
                      <option value="intern">Intern</option>
                      <option value="employee">Employee</option>
                      <option value="team_leader">Team Leader</option>
                      <option value="hr">HR</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-cream/60 mb-1">Designation</label>
                    <input value={provisionDesig} onChange={(e) => setProvisionDesig(e.target.value)} className="hm-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-cream/60 mb-1">Stipend / CTC</label>
                    <input value={provisionStipend} onChange={(e) => setProvisionStipend(e.target.value)} className="hm-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-cream/60 mb-1">Join Date</label>
                    <input type="date" value={provisionJoin} onChange={(e) => setProvisionJoin(e.target.value)} className="hm-input" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-mono text-cream/60 mb-1">End Date (optional for interns)</label>
                    <input type="date" value={provisionEnd} onChange={(e) => setProvisionEnd(e.target.value)} className="hm-input" />
                  </div>
                </div>
                <button onClick={handleProvision} disabled={provisioning} className="hm-btn-primary w-full">
                  {provisioning ? <Loader2 className="w-4 h-4 animate-spin" /> : <User className="w-4 h-4" />}
                  Create Account, Offer Letter & Send Email
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function LeaveRequestsTab({ search }: { search: string }) {
  const { session, profile } = useAuth();
  interface HRLeaveRow {
    id: string;
    user_id: string;
    leave_type: string;
    start_date: string;
    end_date: string;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
    profiles?: { full_name: string; email: string; employee_code: string; designation: string } | null;
  }
  const [rows, setRows] = useState<HRLeaveRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('leave_requests')
      .select('*, profiles!user_id(full_name, email, employee_code, designation)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setRows((data as HRLeaveRow[]) || []);
        setLoading(false);
      });
  }, []);

  const decideLeave = async (row: HRLeaveRow, decision: 'approved' | 'rejected') => {
    if (!profile) return;
    setActingId(row.id);
    await supabase
      .from('leave_requests')
      .update({ status: decision, reviewed_by: profile.id })
      .eq('id', row.id);
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: decision } : r)));

    if (session && row.profiles?.email) {
      await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          to: row.profiles.email,
          subject: `Leave Request ${decision.toUpperCase()} — ${row.start_date} to ${row.end_date}`,
          templateType: 'leave_decision',
          html: `
            <div style="background:#0D0D0D;color:#EAE8E3;font-family:Inter,Arial,sans-serif;padding:32px;border-radius:12px;max-width:620px;margin:0 auto;border:1px solid #262626;">
              <p style="color:#C8FF00;font-family:monospace;font-size:12px;letter-spacing:2px;">HMORIX TECHNOLOGIES • HR</p>
              <h1 style="font-size:22px;color:#EAE8E3;margin:12px 0;">Leave Request ${decision === 'approved' ? 'Approved' : 'Rejected'}</h1>
              <p style="color:#CFCBC4;">Hi ${row.profiles.full_name}, your <strong>${row.leave_type}</strong> leave from <strong>${row.start_date}</strong> to <strong>${row.end_date}</strong> has been <strong style="color:${decision === 'approved' ? '#C8FF00' : '#F87171'};">${decision.toUpperCase()}</strong>.</p>
              <p style="color:#9CA3AF;font-size:13px;">Reason: ${row.reason}</p>
            </div>
          `
        })
      });
    }
    setActingId(null);
  };

  const visible = rows.filter((r) => {
    const matchStatus = filter === 'all' || r.status === filter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      (r.profiles?.full_name || '').toLowerCase().includes(q) ||
      (r.profiles?.email || '').toLowerCase().includes(q) ||
      r.leave_type.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono capitalize transition ${
              filter === f ? 'bg-lime text-obsidian font-semibold' : 'bg-obsidian-2 text-cream/65 hover:text-cream border border-cream/10'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-cream/60 text-sm">Loading leave requests...</p>
      ) : visible.length === 0 ? (
        <div className="hm-card p-8 text-center text-cream/60 text-sm">No leave requests found.</div>
      ) : (
        <div className="space-y-3">
          {visible.map((r) => (
            <div key={r.id} className="hm-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display font-semibold text-cream">{r.profiles?.full_name || 'Member'}</span>
                  <span className="text-xs font-mono text-cream/50">{r.profiles?.employee_code}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${
                    r.status === 'approved' ? 'bg-lime/15 text-lime border-lime/40' :
                    r.status === 'rejected' ? 'bg-red-500/15 text-red-300 border-red-500/40' :
                    'bg-yellow-500/15 text-yellow-300 border-yellow-500/40'
                  }`}>{r.status}</span>
                </div>
                <div className="text-xs font-mono text-lime">
                  {r.leave_type} · {r.start_date} → {r.end_date}
                </div>
                <p className="text-xs text-cream/70">{r.reason}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  disabled={actingId === r.id || r.status === 'approved'}
                  onClick={() => decideLeave(r, 'approved')}
                  className="hm-btn-primary text-xs !py-1.5 !px-3 disabled:opacity-40"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  disabled={actingId === r.id || r.status === 'rejected'}
                  onClick={() => decideLeave(r, 'rejected')}
                  className="hm-btn-secondary text-xs !py-1.5 !px-3 text-red-300 border-red-500/30 hover:border-red-400 disabled:opacity-40"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EmailLogsTab() {
  const [logs, setLogs] = useState<{ id: string; recipient_email: string; subject: string; status: string; template_type: string; created_at: string }[]>([]);
  useEffect(() => {
    supabase.from('email_logs').select('*').order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => setLogs(data || []));
  }, []);

  return (
    <div className="hm-card overflow-hidden">
      <div className="px-5 py-4 border-b border-cream/10">
        <h2 className="font-display font-semibold text-cream">Email Dispatch Logs</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-cream/10">
              {['Recipient', 'Subject', 'Type', 'Status', 'Sent At'].map((h) => (
                <th key={h} className="text-left p-3 font-mono text-xs text-cream/50">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-cream/5 hover:bg-obsidian-3 transition">
                <td className="p-3 text-cream/80 text-xs">{log.recipient_email}</td>
                <td className="p-3 text-cream/70 text-xs max-w-xs truncate">{log.subject}</td>
                <td className="p-3 font-mono text-xs text-cream/55">{log.template_type}</td>
                <td className="p-3">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    log.status === 'sent' ? 'bg-lime/15 text-lime border-lime/40' : 'bg-red-500/15 text-red-300 border-red-500/40'
                  }`}>{log.status}</span>
                </td>
                <td className="p-3 text-cream/55 text-xs font-mono">{new Date(log.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function JobsManagementTab() {
  const { session, isHR } = useAuth();
  const [jobs, setJobs] = useState<{ id: string; title: string; department: string; employment_type: string; openings_count: number; is_active: boolean; created_at: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [dept, setDept] = useState('Engineering');
  const [type, setType] = useState('Internship');
  const [mode, setMode] = useState('Remote');
  const [location, setLocation] = useState('Remote (India)');
  const [stipend, setStipend] = useState('₹10,000 / month');
  const [duration, setDuration] = useState('3 Months');
  const [openings, setOpenings] = useState('3');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from('job_postings').select('id, title, department, employment_type, openings_count, is_active, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => setJobs(data || []));
  }, []);

  const saveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSaving(true);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '-' + Date.now();
    const { error } = await supabase.from('job_postings').insert({
      title, slug, department: dept, employment_type: type, work_mode: mode,
      location, stipend_or_salary: stipend, duration, openings_count: parseInt(openings),
      description: desc, is_active: true, created_by: session.user.id
    });
    if (!error) {
      setShowForm(false);
      supabase.from('job_postings').select('id, title, department, employment_type, openings_count, is_active, created_at')
        .order('created_at', { ascending: false }).then(({ data }) => setJobs(data || []));
    }
    setSaving(false);
  };

  const toggleActive = async (id: string, cur: boolean) => {
    await supabase.from('job_postings').update({ is_active: !cur }).eq('id', id);
    setJobs((prev) => prev.map((j) => j.id === id ? { ...j, is_active: !cur } : j));
  };

  return (
    <div className="space-y-4">
      {isHR && (
        <button onClick={() => setShowForm(!showForm)} className="hm-btn-primary">
          <Plus className="w-4 h-4" /> Post New Opening
        </button>
      )}

      {showForm && (
        <form onSubmit={saveJob} className="hm-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-mono text-cream/60 mb-1">Job Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className="hm-input" placeholder="React Native Intern" />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Department</label>
            <input value={dept} onChange={(e) => setDept(e.target.value)} className="hm-input" />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="hm-input">
              <option>Internship</option><option>Full-Time</option><option>Part-Time</option><option>Contract</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Work Mode</label>
            <select value={mode} onChange={(e) => setMode(e.target.value)} className="hm-input">
              <option>Remote</option><option>Hybrid</option><option>On-Site</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Location</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className="hm-input" />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Stipend / Salary</label>
            <input value={stipend} onChange={(e) => setStipend(e.target.value)} className="hm-input" />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Duration</label>
            <input value={duration} onChange={(e) => setDuration(e.target.value)} className="hm-input" />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Openings</label>
            <input type="number" value={openings} onChange={(e) => setOpenings(e.target.value)} className="hm-input" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-mono text-cream/60 mb-1">Description *</label>
            <textarea required rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} className="hm-input" />
          </div>
          <div className="md:col-span-2 flex gap-3">
            <button type="submit" disabled={saving} className="hm-btn-primary">
              {saving ? 'Saving...' : 'Publish Opening'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="hm-btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <div className="hm-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-cream/10">
              {['Title', 'Department', 'Type', 'Openings', 'Status', 'Actions'].map((h) => (
                <th key={h} className="text-left p-3 font-mono text-xs text-cream/50">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id} className="border-b border-cream/5 hover:bg-obsidian-3">
                <td className="p-3 font-semibold text-cream">{j.title}</td>
                <td className="p-3 text-cream/70 text-xs">{j.department}</td>
                <td className="p-3 text-cream/70 text-xs">{j.employment_type}</td>
                <td className="p-3 text-cream/70 text-xs">{j.openings_count}</td>
                <td className="p-3">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    j.is_active ? 'bg-lime/15 text-lime border-lime/40' : 'bg-red-500/15 text-red-300 border-red-500/40'
                  }`}>{j.is_active ? 'Active' : 'Closed'}</span>
                </td>
                <td className="p-3">
                  <button onClick={() => toggleActive(j.id, j.is_active)}
                    className="text-xs font-mono text-cream/60 hover:text-lime transition">
                    {j.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
