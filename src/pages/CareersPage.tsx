import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase,
  CheckCircle2,
  MapPin,
  Search,
  Upload,
  X,
  Clock,
  IndianRupee,
  Loader2
} from 'lucide-react';
import { supabase, uploadToBucket, type JobPosting } from '../lib/supabase';

export function CareersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  // Application Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [college, setCollege] = useState('');
  const [qualification, setQualification] = useState('B.Tech / B.E. (Computer Science)');
  const [gradYear, setGradYear] = useState('2026');
  const [cgpa, setCgpa] = useState('');
  const [skills, setSkills] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [qualFile, setQualFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    supabase
      .from('job_postings')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const list = (data as JobPosting[]) || [];
        setJobs(list);
        const applyId = searchParams.get('apply');
        if (applyId) {
          const found = list.find((j) => j.id === applyId);
          if (found) setSelectedJob(found);
        }
        setLoading(false);
      });
  }, [searchParams]);

  const filtered = jobs.filter((j) => {
    const matchesType = typeFilter === 'ALL' || j.employment_type === typeFilter;
    const q = query.toLowerCase();
    const matchesQ =
      !q ||
      j.title.toLowerCase().includes(q) ||
      j.department.toLowerCase().includes(q) ||
      j.description.toLowerCase().includes(q);
    return matchesType && matchesQ;
  });

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      let resumeUrl = '';
      let photoUrl = '';
      let qualDocUrl = '';

      if (resumeFile) {
        const up = await uploadToBucket('hmorix-documents', 'applications/resumes', resumeFile);
        resumeUrl = up.publicUrl;
      }
      if (photoFile) {
        const up = await uploadToBucket('hmorix-avatars', 'applications/photos', photoFile);
        photoUrl = up.publicUrl;
      }
      if (qualFile) {
        const up = await uploadToBucket('hmorix-documents', 'applications/qualifications', qualFile);
        qualDocUrl = up.publicUrl;
      }

      const appCode = `APP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const { error } = await supabase.from('job_applications').insert({
        application_code: appCode,
        job_id: selectedJob.id,
        full_name: fullName,
        email,
        phone,
        college_or_company: college,
        highest_qualification: qualification,
        graduation_year: gradYear,
        cgpa_or_score: cgpa,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        portfolio_url: portfolioUrl,
        linkedin_url: linkedinUrl,
        cover_note: coverNote,
        resume_url: resumeUrl,
        photo_url: photoUrl,
        qualification_doc_url: qualDocUrl
      });

      if (error) throw error;
      setSubmittedCode(appCode);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setSelectedJob(null);
    setSubmittedCode(null);
    setErrorMsg('');
    if (searchParams.has('apply')) {
      searchParams.delete('apply');
      setSearchParams(searchParams);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-3xl mb-10">
        <p className="font-mono text-xs text-lime uppercase tracking-widest mb-2">HMorix Careers &amp; Internships</p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-cream">Open Positions</h1>
        <p className="text-cream/65 mt-3">
          Apply directly with your resume, photo, and qualification documents uploaded securely to HMorix Storage.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-cream/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by role, AI, React, SEO, Mobile..."
            className="hm-input pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['ALL', 'Internship', 'Full-Time', 'Part-Time', 'Contract'].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono border transition ${
                typeFilter === t
                  ? 'bg-lime text-obsidian border-lime font-semibold'
                  : 'bg-obsidian-2 text-cream/70 border-cream/15 hover:border-lime/40'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="hm-card p-12 text-center text-cream/60">Loading HMorix openings...</div>
      ) : filtered.length === 0 ? (
        <div className="hm-card p-12 text-center text-cream/60">No matching openings found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((job) => (
            <motion.div
              key={job.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="hm-card hm-card-hover p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-mono px-2.5 py-1 rounded bg-lime/15 text-lime border border-lime/30">
                    {job.employment_type}
                  </span>
                  <span className="text-xs font-mono text-cream/55">
                    {job.openings_count} Openings • {job.work_mode}
                  </span>
                </div>
                <h2 className="font-display font-bold text-2xl text-cream">{job.title}</h2>
                <div className="flex flex-wrap gap-4 mt-2 text-xs font-mono text-cream/55">
                  <span className="inline-flex items-center gap-1"><Briefcase className="w-3.5 h-3.5 text-lime" /> {job.department}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-lime" /> {job.location}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-lime" /> {job.duration}</span>
                  <span className="inline-flex items-center gap-1"><IndianRupee className="w-3.5 h-3.5 text-lime" /> {job.stipend_or_salary}</span>
                </div>
                <p className="text-sm text-cream/75 mt-4 leading-relaxed">{job.description}</p>

                {job.requirements?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-mono uppercase text-cream/45 mb-1.5">Qualifications</p>
                    <ul className="space-y-1 text-xs text-cream/70 list-disc list-inside">
                      {job.requirements.slice(0, 3).map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-cream/10 flex items-center justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {job.perks?.slice(0, 2).map((p) => (
                    <span key={p} className="text-[11px] font-mono px-2 py-0.5 rounded bg-obsidian-3 text-cream/65">
                      {p}
                    </span>
                  ))}
                </div>
                <button onClick={() => setSelectedJob(job)} className="hm-btn-primary">
                  Apply Now
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* APPLICATION MODAL */}
      <AnimatePresence>
        {selectedJob && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-obsidian-2 border border-cream/15 rounded-2xl max-w-2xl w-full p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-4 border-b border-cream/10 pb-4 mb-6">
                <div>
                  <span className="font-mono text-xs text-lime uppercase">{selectedJob.employment_type} Application</span>
                  <h3 className="font-display text-2xl font-bold text-cream mt-1">{selectedJob.title}</h3>
                </div>
                <button onClick={closeModal} className="p-2 rounded-lg bg-obsidian-3 text-cream/70 hover:text-cream">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {submittedCode ? (
                <div className="py-8 text-center space-y-4">
                  <CheckCircle2 className="w-14 h-14 text-lime mx-auto" />
                  <h4 className="font-display text-2xl font-bold text-cream">Application Received!</h4>
                  <p className="text-sm text-cream/70">
                    Your documents have been uploaded and your application has been queued for HR review.
                  </p>
                  <div className="inline-block bg-obsidian-3 border border-lime/40 rounded-xl px-6 py-4">
                    <div className="text-xs font-mono text-cream/50">YOUR TRACKING CODE</div>
                    <div className="font-mono text-2xl font-bold text-lime mt-1">{submittedCode}</div>
                  </div>
                  <div className="pt-4">
                    <button onClick={closeModal} className="hm-btn-primary">Done</button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleApply} className="space-y-4">
                  {errorMsg && (
                    <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-cream/60 mb-1">Full Name *</label>
                      <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="hm-input" placeholder="e.g. Aarav Sharma" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-cream/60 mb-1">Email Address *</label>
                      <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="hm-input" placeholder="you@gmail.com" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-cream/60 mb-1">Phone / WhatsApp *</label>
                      <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="hm-input" placeholder="+91 98XXXXXXXX" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-cream/60 mb-1">College / University / Last Org</label>
                      <input value={college} onChange={(e) => setCollege(e.target.value)} className="hm-input" placeholder="AKTU / GLA / Delhi University" />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-cream/60 mb-1">Highest Qualification *</label>
                      <input required value={qualification} onChange={(e) => setQualification(e.target.value)} className="hm-input" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-mono text-cream/60 mb-1">Grad Year</label>
                        <input value={gradYear} onChange={(e) => setGradYear(e.target.value)} className="hm-input" />
                      </div>
                      <div>
                        <label className="block text-xs font-mono text-cream/60 mb-1">CGPA / %</label>
                        <input value={cgpa} onChange={(e) => setCgpa(e.target.value)} className="hm-input" placeholder="8.5 / 85%" />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-cream/60 mb-1">Skills (comma separated)</label>
                    <input value={skills} onChange={(e) => setSkills(e.target.value)} className="hm-input" placeholder="React, TypeScript, Python, Supabase, UI/UX" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-cream/60 mb-1">GitHub / Portfolio URL</label>
                      <input value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} className="hm-input" placeholder="https://github.com/..." />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-cream/60 mb-1">LinkedIn URL</label>
                      <input value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="hm-input" placeholder="https://linkedin.com/in/..." />
                    </div>
                  </div>

                  {/* Supabase Bucket Uploads */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <label className="p-3 rounded-xl bg-obsidian-3 border border-dashed border-cream/20 hover:border-lime/50 cursor-pointer text-center">
                      <Upload className="w-4 h-4 text-lime mx-auto mb-1" />
                      <div className="text-xs font-medium text-cream">Resume (PDF) *</div>
                      <div className="text-[11px] text-cream/50 truncate mt-0.5">{resumeFile ? resumeFile.name : 'Choose PDF'}</div>
                      <input required type="file" accept=".pdf,.png,.jpg" className="hidden" onChange={(e) => setResumeFile(e.target.files?.[0] || null)} />
                    </label>
                    <label className="p-3 rounded-xl bg-obsidian-3 border border-dashed border-cream/20 hover:border-lime/50 cursor-pointer text-center">
                      <Upload className="w-4 h-4 text-lime mx-auto mb-1" />
                      <div className="text-xs font-medium text-cream">Photo (Image)</div>
                      <div className="text-[11px] text-cream/50 truncate mt-0.5">{photoFile ? photoFile.name : 'JPG / PNG'}</div>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
                    </label>
                    <label className="p-3 rounded-xl bg-obsidian-3 border border-dashed border-cream/20 hover:border-lime/50 cursor-pointer text-center">
                      <Upload className="w-4 h-4 text-lime mx-auto mb-1" />
                      <div className="text-xs font-medium text-cream">Qualification Proof</div>
                      <div className="text-[11px] text-cream/50 truncate mt-0.5">{qualFile ? qualFile.name : 'Marksheet / ID'}</div>
                      <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => setQualFile(e.target.files?.[0] || null)} />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-cream/60 mb-1">Why HMorix? / Cover Note</label>
                    <textarea rows={3} value={coverNote} onChange={(e) => setCoverNote(e.target.value)} className="hm-input" placeholder="Tell us about a project you built..." />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={closeModal} className="hm-btn-secondary">Cancel</button>
                    <button type="submit" disabled={submitting} className="hm-btn-primary">
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      Submit Application
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
