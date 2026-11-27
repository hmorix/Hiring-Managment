import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  FileCheck2,
  MailCheck,
  Shield,
  Sparkles,
  Users
} from 'lucide-react';
import { supabase, type JobPosting } from '../lib/supabase';
import { HMorixLogo } from '../components/HMorixLogo';

const LIFECYCLE = [
  { step: '01', title: 'Apply & Upload Qualifications', desc: 'Submit resume, photo & academic proofs directly into Supabase buckets.' },
  { step: '02', title: 'HR Screening & Interview', desc: 'Track live application stages with instant HR status updates.' },
  { step: '03', title: '1-Click Account & SMTP Mail', desc: 'Single-button login creation, Offer Letter & credentials sent via Gmail SMTP.' },
  { step: '04', title: 'Auto Onboarding & Attendance', desc: 'Digital NDA, ID vault, daily punch-in/out & team workspace access.' },
  { step: '05', title: 'Offboarding & QR Certificate', desc: 'Auto clearance, Relieving Letter & verifiable Internship Certificate PDF.' }
];

const FEATURES = [
  { icon: Briefcase, label: 'Hiring Tracks', value: 'AI • Web • Mobile • SEO' },
  { icon: MailCheck, label: '1-Click Onboarding', value: 'Instant SMTP & Offer' },
  { icon: Clock, label: 'Attendance Engine', value: 'Live Punch & Leave' },
  { icon: FileCheck2, label: 'QR Certificates', value: 'Instant PDF & Verify' }
];

export function HomePage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);

  useEffect(() => {
    supabase
      .from('job_postings')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (data) setJobs(data as JobPosting[]);
      });
  }, []);

  return (
    <div className="hm-grid-bg min-h-screen">

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-cream/10">
        {/* Glow */}
        <div
          className="absolute -top-36 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full pointer-events-none"
          style={{ background: 'rgba(200,255,0,0.08)', filter: 'blur(140px)' }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6"
            style={{ background: 'rgba(200,255,0,0.1)', border: '1px solid rgba(200,255,0,0.3)' }}>
            <Sparkles className="w-3.5 h-3.5" style={{ color: '#C8FF00' }} />
            <span className="font-mono text-xs" style={{ color: '#C8FF00' }}>
              HMORIX HRM &amp; INTERNSHIP ECOSYSTEM • hrm.hmorix.in
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight" style={{ color: '#EAE8E3' }}>
            Build Real Enterprise AI &amp; Software at{' '}
            <span style={{ color: '#C8FF00' }}>HMorix</span>.
          </h1>

          <p className="mt-6 text-base sm:text-lg leading-relaxed max-w-2xl" style={{ color: 'rgba(234,232,227,0.7)' }}>
            From application to verified internship completion certificate — experience a unified, automated talent platform powering HMorix's AI Agents, BillingFlow SaaS, Web &amp; Mobile engineering teams.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/careers" className="hm-btn-primary !px-6 !py-3 text-base">
              Explore Internships &amp; Jobs <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/verify" className="hm-btn-secondary !px-6 !py-3 text-base">
              <Award className="w-4 h-4" style={{ color: '#C8FF00' }} /> Verify Certificate
            </Link>
            <Link to="/track" className="hm-btn-secondary !px-5 !py-3 text-base">
              Track Application
            </Link>
          </div>

          {/* Metrics strip */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map((item) => (
              <div key={item.label} className="hm-card p-4 sm:p-5 flex items-start gap-3.5">
                <div className="p-2.5 rounded-lg" style={{ background: 'rgba(200,255,0,0.1)', border: '1px solid rgba(200,255,0,0.25)', color: '#C8FF00' }}>
                  <item.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'rgba(234,232,227,0.5)' }}>{item.label}</div>
                  <div className="font-display font-semibold text-sm sm:text-base mt-0.5" style={{ color: '#EAE8E3' }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIFECYCLE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: '#C8FF00' }}>End-to-End Automation</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold" style={{ color: '#EAE8E3' }}>
              Complete Hiring, Onboarding &amp; Offboarding Flow
            </h2>
          </div>
          <Link to="/portal" className="text-sm font-mono inline-flex items-center gap-1 hover:underline" style={{ color: '#C8FF00' }}>
            Open Intern / HR Portal <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {LIFECYCLE.map((item) => (
            <div key={item.step} className="hm-card hm-card-hover p-5 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs px-2 py-1 rounded" style={{ background: 'rgba(200,255,0,0.15)', color: '#C8FF00', border: '1px solid rgba(200,255,0,0.3)' }}>
                  STEP {item.step}
                </span>
                <h3 className="font-display font-semibold text-lg mt-4" style={{ color: '#EAE8E3' }}>{item.title}</h3>
                <p className="text-sm mt-2 leading-relaxed" style={{ color: 'rgba(234,232,227,0.65)' }}>{item.desc}</p>
              </div>
              <div className="mt-5 pt-3 flex items-center gap-1.5 text-xs font-mono" style={{ borderTop: '1px solid rgba(234,232,227,0.1)', color: 'rgba(234,232,227,0.45)' }}>
                <CheckCircle2 className="w-3.5 h-3.5" style={{ color: '#C8FF00' }} /> Automated in HMorix
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED OPENINGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest mb-1" style={{ color: '#C8FF00' }}>Live Openings</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: '#EAE8E3' }}>Latest Roles &amp; Internships</h2>
          </div>
          <Link to="/careers" className="hm-btn-secondary">
            View All Roles <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {jobs.length === 0 ? (
            <div className="md:col-span-3 hm-card p-8 text-center" style={{ color: 'rgba(234,232,227,0.6)' }}>
              Openings load directly from your Supabase <code style={{ color: '#C8FF00' }}>job_postings</code> table. Visit Careers to post or apply.
            </div>
          ) : (
            jobs.map((job) => (
              <div key={job.id} className="hm-card hm-card-hover p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-mono px-2.5 py-1 rounded" style={{ background: 'rgba(200,255,0,0.15)', color: '#C8FF00', border: '1px solid rgba(200,255,0,0.3)' }}>
                      {job.employment_type}
                    </span>
                    <span className="text-xs font-mono" style={{ color: 'rgba(234,232,227,0.55)' }}>{job.work_mode}</span>
                  </div>
                  <h3 className="font-display font-bold text-xl" style={{ color: '#EAE8E3' }}>{job.title}</h3>
                  <p className="text-xs font-mono mt-1" style={{ color: 'rgba(234,232,227,0.5)' }}>{job.department} • {job.duration}</p>
                  <p className="text-sm mt-3 line-clamp-3" style={{ color: 'rgba(234,232,227,0.7)' }}>{job.description}</p>
                </div>
                <div className="mt-6 pt-4 flex items-center justify-between" style={{ borderTop: '1px solid rgba(234,232,227,0.1)' }}>
                  <span className="text-xs font-mono" style={{ color: '#C8FF00' }}>{job.stipend_or_salary}</span>
                  <Link to={`/careers?apply=${job.id}`} className="text-sm font-display font-semibold inline-flex items-center gap-1 hover:text-lime" style={{ color: '#EAE8E3' }}>
                    Apply Now <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* DUAL PORTAL CALLOUT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="hm-card p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8"
          style={{ background: 'linear-gradient(135deg, #141414 0%, #141414 70%, rgba(200,255,0,0.05) 100%)', borderColor: 'rgba(200,255,0,0.25)' }}>
          <div className="space-y-3 max-w-2xl">
            <HMorixLogo size={32} subtitle="DUAL-SUBDOMAIN ARCHITECTURE" />
            <h3 className="font-display text-2xl sm:text-3xl font-bold pt-2" style={{ color: '#EAE8E3' }}>
              Already an HMorix Employee or Team Leader?
            </h3>
            <p className="text-sm sm:text-base" style={{ color: 'rgba(234,232,227,0.7)' }}>
              Head over to <span className="font-mono" style={{ color: '#C8FF00' }}>team.hmorix.in</span> to access sprint boards, assign tasks, lead teams, and submit daily work logs — synced in real time with your HR profile.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={import.meta.env.VITE_EMPLOYEE_PORTAL_URL || 'https://team.hmorix.in'}
              target="_blank"
              rel="noreferrer"
              className="hm-btn-primary"
            >
              <Users className="w-4 h-4" /> Open team.hmorix.in
            </a>
            <Link to="/login" className="hm-btn-secondary">
              <Shield className="w-4 h-4" style={{ color: '#C8FF00' }} /> HR / Intern Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* STATS ROW */}
      <section className="border-t" style={{ borderColor: 'rgba(234,232,227,0.08)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { val: '1-Click', label: 'Account Provisioning' },
              { val: 'SMTP', label: 'Automated Email Delivery' },
              { val: 'QR', label: 'Certificate Verification' },
              { val: '100%', label: 'Digital Onboarding' }
            ].map((s) => (
              <div key={s.label}>
                <div className="font-display text-3xl font-bold" style={{ color: '#C8FF00' }}>{s.val}</div>
                <div className="font-mono text-xs mt-1 uppercase tracking-wider" style={{ color: 'rgba(234,232,227,0.5)' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
