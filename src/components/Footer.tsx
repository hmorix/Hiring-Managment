import { Link } from 'react-router-dom';
import { Mail, MapPin, Globe, ArrowUpRight } from 'lucide-react';
import { HMorixLogo } from './HMorixLogo';

export function Footer() {
  return (
    <footer className="border-t border-cream/10 bg-obsidian-2 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <HMorixLogo />
          <p className="text-sm text-cream/65 max-w-md leading-relaxed">
            Official HRM, Internship, Hiring &amp; Verification Ecosystem of HMorix Technologies — India&apos;s enterprise AI software, BillingFlow, web engineering &amp; digital transformation platform.
          </p>
          <div className="flex flex-wrap gap-4 text-xs font-mono text-cream/60 pt-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-lime" /> Hathras, Uttar Pradesh 204101, India
            </span>
            <a href="mailto:support@hmorix.in" className="inline-flex items-center gap-1.5 hover:text-lime transition">
              <Mail className="w-3.5 h-3.5 text-lime" /> support@hmorix.in
            </a>
            <a href="https://hmorix.in" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-lime transition">
              <Globe className="w-3.5 h-3.5 text-lime" /> hmorix.in
            </a>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-mono text-xs uppercase tracking-widest text-lime">Portals &amp; Subdomains</h4>
          <ul className="space-y-2 text-sm text-cream/70">
            <li>
              <Link to="/careers" className="hover:text-lime transition">hrm.hmorix.in — Careers</Link>
            </li>
            <li>
              <Link to="/verify" className="hover:text-lime transition">Certificate Verification</Link>
            </li>
            <li>
              <Link to="/track" className="hover:text-lime transition">Application Status Tracker</Link>
            </li>
            <li>
              <a
                href={import.meta.env.VITE_EMPLOYEE_PORTAL_URL || 'https://team.hmorix.in'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-lime transition"
              >
                team.hmorix.in — Employee Portal <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-mono text-xs uppercase tracking-widest text-lime">Connect</h4>
          <ul className="space-y-2 text-sm text-cream/70">
            <li><a href="https://github.com/HMorix" target="_blank" rel="noreferrer" className="hover:text-lime transition">GitHub (@HMorix)</a></li>
            <li><a href="https://linkedin.com/company/hmorix" target="_blank" rel="noreferrer" className="hover:text-lime transition">LinkedIn (HMorix)</a></li>
            <li><a href="https://x.com/hm_orix" target="_blank" rel="noreferrer" className="hover:text-lime transition">X / Twitter (@hm_orix)</a></li>
            <li><a href="https://instagram.com/hm_orix" target="_blank" rel="noreferrer" className="hover:text-lime transition">Instagram (@hm_orix)</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream/10 py-5 px-4 text-center text-xs font-mono text-cream/45">
        © {new Date().getFullYear()} HMorix Technologies (hmorix.in). Founded by Harsh Sharma. All rights reserved.
      </div>
    </footer>
  );
}
