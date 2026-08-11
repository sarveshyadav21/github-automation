'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, LayoutDashboard, FolderGit2, Zap, Sliders, Settings, LogOut, Cpu } from 'lucide-react';
import { fetchApi } from '@/lib/api';

interface TopNavProps {
  user: any;
}

export default function TopNav({ user }: TopNavProps) {
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await fetchApi('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error(err);
    } finally {
      window.location.href = '/login';
    }
  };

  const navLinks = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/repositories', label: 'Repositories', icon: FolderGit2 },
    { href: '/dashboard/events', label: 'Events Feed', icon: Zap },
    { href: '/dashboard/rules', label: 'Automation Rules', icon: Sliders },
    { href: '/dashboard/actions', label: 'Actions & AI Triage', icon: Cpu },
    { href: '/dashboard/settings', label: 'Settings & Status', icon: Settings },
  ];

  return (
    <header className="border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link href="/dashboard" className="flex items-center space-x-3 group">
            <div className="p-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 group-hover:border-indigo-400 transition-colors shadow-lg shadow-indigo-600/10">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="text-base font-extrabold text-white tracking-tight flex items-center space-x-1.5">
                <span>GitHub Automation Bot</span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  PROD
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono hidden sm:block">Event-Driven Automation Engine</p>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Profile & Logout */}
          <div className="flex items-center space-x-3">
            {user && (
              <div className="flex items-center space-x-2 bg-slate-900/80 px-3 py-1.5 rounded-full border border-slate-800">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.username} className="w-6 h-6 rounded-full border border-slate-700" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                    {user.username?.[0]?.toUpperCase() || 'U'}
                  </div>
                )}
                <span className="text-xs font-mono font-semibold text-slate-200">{user.username}</span>
              </div>
            )}

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors border border-transparent hover:border-red-500/20"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
