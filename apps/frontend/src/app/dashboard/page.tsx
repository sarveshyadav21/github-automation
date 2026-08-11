'use client';

import { useEffect, useState } from 'react';
import TopNav from '@/components/ui/TopNav';
import StatCard from '@/components/ui/StatCard';
import Stepper, { StepItem } from '@/components/ui/Stepper';
import StatusBadge from '@/components/ui/StatusBadge';
import { fetchApi } from '@/lib/api';
import {
  FolderGit2,
  Zap,
  Sliders,
  CheckCircle2,
  PlayCircle,
  ArrowUpRight,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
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

    // Poll for live event updates every 5 seconds
    const interval = setInterval(() => {
      Promise.all([
        fetchApi('/api/repositories'),
        fetchApi('/api/events'),
        fetchApi('/api/rules'),
      ])
        .then(([reposData, eventsData, rulesData]) => {
          setRepositories(reposData);
          setEvents(eventsData);
          setRules(rulesData);
        })
        .catch(console.error);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-octo-bg">
        <TopNav user={user} />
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
  const activeRulesCount = rules.filter((r) => r.enabled).length;

  const stepperSteps: StepItem[] = [
    {
      id: 1,
      name: 'Sign in with GitHub',
      description: `Signed in as ${user?.username || 'User'}`,
      completed: !!user,
      href: '#',
      icon: ShieldCheck,
    },
    {
      id: 2,
      name: 'Connect Repository',
      description: 'Link your GitHub repo to receive webhooks',
      completed: repositories.length > 0,
      href: '/dashboard/repositories',
      icon: FolderGit2,
      actionText: 'Connect Repo',
    },
    {
      id: 3,
      name: 'Create Automation Rule',
      description: 'Set trigger conditions & automated actions',
      completed: rules.length > 0,
      href: '/dashboard/rules',
      icon: Sliders,
      actionText: 'Create Rule',
    },
    {
      id: 4,
      name: 'Dispatch Webhook Event',
      description: 'Trigger real webhook or run test simulator',
      completed: events.length > 0,
      href: '/dashboard/settings',
      icon: PlayCircle,
      actionText: 'Run Simulator',
    },
  ];

  return (
    <div className="min-h-screen bg-octo-bg text-slate-100 font-sans">
      <TopNav user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 glass-card p-6 border-indigo-500/20">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Welcome back, <span className="text-octo-primary">{user?.username || 'Engineer'}</span> 👋
            </h1>
            <p className="text-slate-400 text-xs mt-1 font-mono">
              Real-time webhook processing, rule evaluation engine, and AI issue/PR triage active.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Link
              href="/dashboard/rules"
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-octo-primary hover:bg-indigo-500 text-white rounded-xl font-semibold text-xs transition-all shadow-lg shadow-indigo-600/20"
            >
              <Sliders className="w-4 h-4" />
              <span>Create Rule</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center space-x-2 font-mono">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Guided Setup Flow Stepper */}
        <Stepper steps={stepperSteps} />

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Repositories"
            value={repositories.length}
            subtitle="Connected & automated"
            icon={FolderGit2}
            iconColor="text-octo-primary"
          />

          <StatCard
            title="Total Events"
            value={totalEvents}
            subtitle="Webhook deliveries"
            icon={Zap}
            iconColor="text-octo-secondary"
          />

          <StatCard
            title="Successful Actions"
            value={completedEvents}
            subtitle="Processed without error"
            icon={CheckCircle2}
            iconColor="text-octo-tertiary"
            trend={totalEvents > 0 ? `${Math.round((completedEvents / totalEvents) * 100)}%` : '100%'}
            trendType="positive"
          />

          <StatCard
            title="Active Rules"
            value={activeRulesCount}
            subtitle="Automation policies"
            icon={Sliders}
            iconColor="text-octo-violet"
          />
        </div>

        {/* Live Events Activity Feed */}
        <div className="glass-card p-6 border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <PlayCircle className="w-5 h-5 text-octo-cyan" />
              <span>Recent GitHub Events Activity</span>
            </h2>
            <Link
              href="/dashboard/events"
              className="text-xs font-mono font-semibold text-octo-cyan hover:text-cyan-300 flex items-center space-x-1"
            >
              <span>View All Events</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {events.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs font-mono">
              No webhook events received yet. Connect a repository and trigger an issue or pull request!
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {events.slice(0, 5).map((evt) => {
                const payload = evt.payload || {};
                const issueOrPr = payload.issue || payload.pull_request;
                const title = issueOrPr?.title || `${evt.eventType} event`;

                return (
                  <div key={evt.id} className="py-3.5 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-octo-primary">
                        <Zap className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">{title}</div>
                        <div className="text-xs text-slate-400 font-mono flex items-center space-x-2 mt-0.5">
                          <span className="text-slate-500">{evt.repository?.fullName || 'Repo'}</span>
                          <span>•</span>
                          <span className="capitalize">{evt.eventType} ({evt.action || 'received'})</span>
                          <span>•</span>
                          <span>{new Date(evt.receivedAt).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <StatusBadge status={evt.status} />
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
