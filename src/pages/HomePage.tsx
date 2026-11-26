import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
    <div className="hm-grid-bg">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-cream/10">
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[780px] h-[360px] bg-lime/10 blur-[140px] rounded-full pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-lime/10 border border-lime/30 text-lime font-mono text-xs mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              HMORIX HRM &amp; INTERNSHIP ECOSYSTEM • hrm.hmorix.in
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-cream leading-[1.08]">
              Build Real Enterprise AI &amp; Software at{' '}
              <span className="text-lime">HMorix</span>.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-cream/70 leading-relaxed max-w-2xl">
              From application to verified internship completion certificate — experience a unified, automated talent platform powering HMorix&apos;s AI Agents, BillingFlow SaaS, Web &amp; Mobile engineering teams.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/careers" className="hm-btn-primary !px-6 !py-3 text-base">
                Explore Internships &amp; Jobs <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/verify" className="hm-btn-secondary !px-6 !py-3 text-base">
                <Award className="w-4 h-4 text-lime" /> Verify Certificate
              </Link>
              <Link to="/track" className="hm-btn-secondary !px-5 !py-3 text-base">
                Track Application
              </Link>
            </div>
          </motion.div>

          {/* Animated Terminal / Metrics Strip */}
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.15 }}
            className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {[
              { icon: Briefcase, label: 'Hiring Tracks', value: 'AI • Web • Mobile • SEO' },
              { icon: MailCheck, label: '1-Click Onboarding', value: 'Instant SMTP & Offer' },
              { icon: Clock, label: 'Attendance Engine', value: 'Live Punch & Leave' },
              { icon: FileCheck2, label: 'QR Certificates', value: 'Instant PDF & Verify' }
            ].map((item) => (
              <div key={item.label} className="hm-card p-4 sm:p-5 flex items-start gap-3.5">
                <div className="p-2.5 rounded-lg bg-lime/10 border border-lime/25 text-lime">
                  <item.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-cream/50">{item.label}</div>
                  <div className="font-display font-semibold text-sm sm:text-base text-cream mt-0.5">{item.value}</div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* LIFECYCLE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="font-mono text-xs text-lime uppercase tracking-widest mb-2">End-to-End Automation</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-cream">
              Complete Hiring, Onboarding &amp; Offboarding Flow
            </h2>
          </div>
          <Link to="/portal" className="text-sm font-mono text-lime hover:underline inline-flex items-center gap-1">
            Open Intern / HR Portal <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {LIFECYCLE.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              className="hm-card hm-card-hover p-5 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono text-xs px-2 py-1 rounded bg-lime/15 text-lime border border-lime/30">
                  STEP {item.step}
                </span>
                <h3 className="font-display font-semibold text-lg text-cream mt-4">{item.title}</h3>
                <p className="text-sm text-cream/65 mt-2 leading-relaxed">{item.desc}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-cream/10 flex items-center gap-1.5 text-xs font-mono text-cream/45">
                <CheckCircle2 className="w-3.5 h-3.5 text-lime" /> Automated in HMorix
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURED OPENINGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="font-mono text-xs text-lime uppercase tracking-widest mb-1">Live Openings</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-cream">Latest Roles &amp; Internships</h2>
          </div>
          <Link to="/careers" className="hm-btn-secondary">
            View All Roles <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {jobs.length === 0 ? (
            <div className="md:col-span-3 hm-card p-8 text-center text-cream/60">
              Openings load directly from your Supabase <code className="text-lime">job_postings</code> table. Visit Careers to post or apply.
            </div>
          ) : (
            jobs.map((job) => (
              <div key={job.id} className="hm-card hm-card-hover p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-lime/15 text-lime border border-lime/30">
                      {job.employment_type}
                    </span>
                    <span className="text-xs font-mono text-cream/55">{job.work_mode}</span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-cream">{job.title}</h3>
                  <p className="text-xs font-mono text-cream/50 mt-1">{job.department} • {job.duration}</p>
                  <p className="text-sm text-cream/70 mt-3 line-clamp-3">{job.description}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-cream/10 flex items-center justify-between">
                  <span className="text-xs font-mono text-lime">{job.stipend_or_salary}</span>
                  <Link to={`/careers?apply=${job.id}`} className="text-sm font-display font-semibold text-cream hover:text-lime inline-flex items-center gap-1">
                    Apply Now <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* DUAL PORTAL CALLOUT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="hm-card p-8 sm:p-10 bg-gradient-to-br from-obsidian-2 via-obsidian-2 to-lime/5 border-lime/25 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <HMorixLogo size={32} subtitle="DUAL-SUBDOMAIN ARCHITECTURE" />
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-cream pt-2">
              Already an HMorix Employee or Team Leader?
            </h3>
            <p className="text-sm sm:text-base text-cream/70">
              Head over to <span className="text-lime font-mono">team.hmorix.in</span> to access sprint boards, assign tasks, lead teams, and submit daily work logs — synced in real time with your HR profile.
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
              <Shield className="w-4 h-4 text-lime" /> HR / Intern Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
