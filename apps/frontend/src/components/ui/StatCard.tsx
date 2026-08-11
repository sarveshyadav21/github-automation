'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: string;
  trendType?: 'positive' | 'neutral' | 'negative';
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = 'text-indigo-400',
  trend,
  trendType = 'positive',
}: StatCardProps) {
  return (
    <div className="glass-card p-5 border-slate-800 glass-card-hover flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-slate-400 text-xs font-mono font-semibold uppercase tracking-wider">
          {title}
        </span>
        <div className={`p-2 rounded-lg bg-slate-900 border border-slate-800 ${iconColor}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4">
        <div className="text-3xl font-extrabold text-white tracking-tight">{value}</div>

        <div className="flex items-center justify-between mt-1">
          {subtitle && <span className="text-xs text-slate-500">{subtitle}</span>}
          {trend && (
            <span
              className={`text-xs font-mono font-semibold px-2 py-0.5 rounded-full ${
                trendType === 'positive'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : trendType === 'negative'
                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                  : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
