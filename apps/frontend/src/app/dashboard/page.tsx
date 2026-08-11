'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { fetchApi } from '@/lib/api';
import { FolderGit2, Zap, Sliders, CheckCircle2, XCircle, Clock, PlayCircle, ArrowUpRight, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [repositories, setRepositories] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const me = await fetchApi('/api/auth/me');
        setUser(me);

        const [reposData, eventsData, rulesData] = await Promise.all([
          fetchApi('/api/repositories'),
          fetchApi('/api/events'),
          fetchApi('/api/rules'),
        ]);

        setRepositories(reposData);
        setEvents(eventsData);
        setRules(rulesData);
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090d16]">
        <Navbar user={user} />
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-400">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-slate-800 rounded w-1/4 mx-auto"></div>
            <div className="h-4 bg-slate-800 rounded w-1/2 mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  const totalEvents = events.length;
  const completedEvents = events.filter((e) => e.status === 'COMPLETED').length;
  const failedEvents = events.filter((e) => e.status === 'FAILED').length;
  const activeRulesCount = rules.filter((r) => r.enabled).length;

  return (
    <div className="min-h-screen bg-[#090d16]">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 glass-card p-6 border-indigo-500/20">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Welcome back, <span className="text-indigo-400">{user?.username || 'Engineer'}</span> 👋
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Real-time webhook processing, rule evaluation engine, and AI issue/PR triage active.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Link
              href="/dashboard/rules"
              className="inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium text-sm transition-all shadow-md shadow-indigo-600/20"
            >
              <Sliders className="w-4 h-4" />
              <span>Create Rule</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Repositories</span>
              <FolderGit2 className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-white">{repositories.length}</div>
            <div className="mt-1 text-xs text-slate-500">Connected & automated</div>
          </div>

          <div className="glass-card p-5 border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Events</span>
              <Zap className="w-5 h-5 text-purple-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-white">{totalEvents}</div>
            <div className="mt-1 text-xs text-slate-500">Webhook deliveries</div>
          </div>

          <div className="glass-card p-5 border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Successful Actions</span>
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-emerald-400">{completedEvents}</div>
            <div className="mt-1 text-xs text-slate-500">Processed without error</div>
          </div>

          <div className="glass-card p-5 border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Rules</span>
              <Sliders className="w-5 h-5 text-pink-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-white">{activeRulesCount}</div>
            <div className="mt-1 text-xs text-slate-500">Automation policies</div>
          </div>
        </div>

        {/* Live Events Activity Feed */}
        <div className="glass-card p-6 border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <PlayCircle className="w-5 h-5 text-indigo-400" />
              <span>Recent GitHub Events Activity</span>
            </h2>
            <Link href="/dashboard/events" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1">
              <span>View All Events</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {events.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              No webhook events received yet. Connect a repository and trigger an issue or pull request!
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {events.slice(0, 5).map((evt) => {
                const payload = evt.payload || {};
                const issueOrPr = payload.issue || payload.pull_request;
                const title = issueOrPr?.title || `${evt.eventType} event`;

                return (
                  <div key={evt.id} className="py-3.5 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-lg bg-slate-800 text-slate-300">
                        <Zap className="w-4 h-4 text-indigo-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">{title}</div>
                        <div className="text-xs text-slate-400 flex items-center space-x-2 mt-0.5">
                          <span className="font-mono text-slate-500">{evt.repository?.fullName || 'Repo'}</span>
                          <span>•</span>
                          <span className="capitalize">{evt.eventType} ({evt.action || 'received'})</span>
                          <span>•</span>
                          <span>{new Date(evt.receivedAt).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span
                        className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                          evt.status === 'COMPLETED'
                            ? 'badge-completed'
                            : evt.status === 'FAILED'
                            ? 'badge-failed'
                            : evt.status === 'PROCESSING'
                            ? 'badge-processing'
                            : 'badge-queued'
                        }`}
                      >
                        {evt.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
