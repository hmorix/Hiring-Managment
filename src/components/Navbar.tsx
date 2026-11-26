import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight, ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react';
import { HMorixLogo } from './HMorixLogo';
import { useAuth } from '../context/AuthContext';

const TEAM_PORTAL_URL = import.meta.env.VITE_EMPLOYEE_PORTAL_URL || 'https://team.hmorix.in';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { user, profile, signOut } = useAuth();

  const links = [
    { to: '/', label: 'Home' },
    { to: '/careers', label: 'Jobs & Internships' },
    { to: '/track', label: 'Track Application' },
    { to: '/verify', label: 'Verify Certificate' },
    { to: '/contact', label: 'Contact' }
  ];

  return (
    <header className="sticky top-0 z-50 bg-obsidian/85 backdrop-blur-xl border-b border-cream/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" onClick={() => setOpen(false)}>
          <HMorixLogo />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {links.map((l) => {
            const active = pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                  active ? 'text-lime bg-lime/10' : 'text-cream/75 hover:text-cream hover:bg-obsidian-2'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <a
            href={TEAM_PORTAL_URL}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-mono text-cream/65 hover:text-lime inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-cream/10 hover:border-lime/40 transition"
          >
            team.hmorix.in <ArrowUpRight className="w-3.5 h-3.5" />
          </a>

          {user ? (
            <div className="flex items-center gap-2">
              <Link to="/portal" className="hm-btn-primary !py-2 !px-4">
                <LayoutDashboard className="w-4 h-4" />
                {profile?.role === 'admin' || profile?.role === 'hr' ? 'HR Console' : 'My Portal'}
              </Link>
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="p-2 rounded-lg bg-obsidian-2 border border-cream/10 text-cream/70 hover:text-red-400 hover:border-red-400/40 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link to="/login" className="hm-btn-primary !py-2 !px-4">
              <ShieldCheck className="w-4 h-4" /> Portal Login
            </Link>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-lg bg-obsidian-2 border border-cream/10 text-cream"
          aria-label="Toggle Menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-cream/10 bg-obsidian-2 px-4 py-4 space-y-2">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className={`block px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                pathname === l.to ? 'bg-lime/15 text-lime' : 'text-cream/80 hover:bg-obsidian-3'
              }`}
            >
              {l.label}
            </Link>
          ))}
          <a
            href={TEAM_PORTAL_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm text-cream/75 bg-obsidian-3 border border-cream/10"
          >
            Employee Workspace (team.hmorix.in) <ArrowUpRight className="w-4 h-4 text-lime" />
          </a>
          <div className="pt-2 flex gap-2">
            {user ? (
              <>
                <Link to="/portal" onClick={() => setOpen(false)} className="hm-btn-primary flex-1">
                  Open Portal
                </Link>
                <button onClick={() => { signOut(); setOpen(false); }} className="hm-btn-secondary">
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" onClick={() => setOpen(false)} className="hm-btn-primary flex-1">
                Portal Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
