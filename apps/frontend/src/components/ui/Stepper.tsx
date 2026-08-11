'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, ArrowRight, LucideIcon } from 'lucide-react';

export interface StepItem {
  id: number;
  name: string;
  description: string;
  completed: boolean;
  href: string;
  icon: LucideIcon;
  actionText?: string;
}

interface StepperProps {
  steps: StepItem[];
  title?: string;
  description?: string;
}

export default function Stepper({
  steps,
  title = '🚀 Workflow Setup Progress',
  description = 'Follow this guided workflow to activate real-time GitHub automation.',
}: StepperProps) {
  const completedCount = steps.filter((s) => s.completed).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);
  const nextStep = steps.find((s) => !s.completed);

  return (
    <div className="glass-card p-6 border-indigo-500/30 space-y-6 bg-gradient-to-r from-indigo-950/30 via-slate-900 to-purple-950/20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>{title}</span>
            <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              {completedCount}/{steps.length} Completed ({progressPercent}%)
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">{description}</p>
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
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    Step {step.id}
                  </span>
                  {step.completed ? (
                    <span className="flex items-center space-x-1 text-xs font-bold text-emerald-400 font-mono">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Done</span>
                    </span>
                  ) : (
                    <span className="flex items-center space-x-1 text-xs font-semibold text-amber-400 font-mono">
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
