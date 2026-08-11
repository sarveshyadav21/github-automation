'use client';

import Link from 'next/link';
import { CheckCircle2, Circle, ArrowRight, FolderGit2, Sliders, PlayCircle, ShieldCheck } from 'lucide-react';

interface SetupFlowProps {
  user: any;
  repositoriesCount: number;
  rulesCount: number;
  eventsCount: number;
}

export default function SetupFlowStepper({
  user,
  repositoriesCount,
  rulesCount,
  eventsCount,
}: SetupFlowProps) {
  const steps = [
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
      completed: repositoriesCount > 0,
      href: '/dashboard/repositories',
      icon: FolderGit2,
      actionText: 'Connect Repo',
    },
    {
      id: 3,
      name: 'Create Automation Rule',
      description: 'Set trigger conditions & automated actions',
      completed: rulesCount > 0,
      href: '/dashboard/rules',
      icon: Sliders,
      actionText: 'Create Rule',
    },
    {
      id: 4,
      name: 'Dispatch Webhook Event',
      description: 'Trigger real webhook or run test simulator',
      completed: eventsCount > 0,
      href: '/dashboard/settings',
      icon: PlayCircle,
      actionText: 'Run Simulator',
    },
  ];

  const completedCount = steps.filter((s) => s.completed).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);

  // Find next required step
  const nextStep = steps.find((s) => !s.completed);

  return (
    <div className="glass-card p-6 border-indigo-500/30 space-y-6 bg-gradient-to-r from-indigo-950/30 via-slate-900 to-purple-950/20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>🚀 Getting Started Setup Flow</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              {completedCount}/{steps.length} Completed ({progressPercent}%)
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Follow this 4-step workflow to activate real-time GitHub automation, rule evaluation, and AI triage.
          </p>
        </div>

        {nextStep && (
          <Link
            href={nextStep.href}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all shrink-0"
          >
            <span>Next: {nextStep.name}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
        <div
          className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-2 rounded-full transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Stepper Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                step.completed
                  ? 'bg-slate-900/60 border-emerald-500/30'
                  : 'bg-slate-900/30 border-slate-800 opacity-90'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Step {step.id}
                  </span>
                  {step.completed ? (
                    <span className="flex items-center space-x-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Done</span>
                    </span>
                  ) : (
                    <span className="flex items-center space-x-1 text-xs font-semibold text-amber-400">
                      <Circle className="w-3.5 h-3.5" />
                      <span>Pending</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2 text-white font-bold text-sm">
                  <Icon className={`w-4 h-4 ${step.completed ? 'text-emerald-400' : 'text-indigo-400'}`} />
                  <span>{step.name}</span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{step.description}</p>
              </div>

              {!step.completed && step.actionText && (
                <Link
                  href={step.href}
                  className="mt-2 inline-flex items-center justify-center space-x-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded-lg text-xs font-semibold transition-colors w-full border border-slate-700"
                >
                  <span>{step.actionText}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
