'use client';

import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, PlayCircle, MinusCircle } from 'lucide-react';

export type StatusType =
  | 'COMPLETED'
  | 'QUEUED'
  | 'PROCESSING'
  | 'FAILED'
  | 'SKIPPED'
  | 'ACTIVE'
  | 'PENDING';

interface StatusBadgeProps {
  status: StatusType | string;
  label?: string;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, label, size = 'sm' }: StatusBadgeProps) {
  const normalizedStatus = (status || '').toUpperCase();

  const getVariantStyles = () => {
    switch (normalizedStatus) {
      case 'COMPLETED':
      case 'ACTIVE':
      case 'DONE':
        return {
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
          icon: CheckCircle2,
        };
      case 'PROCESSING':
        return {
          bg: 'bg-blue-500/10 text-blue-400 border-blue-500/30 animate-pulse',
          icon: PlayCircle,
        };
      case 'QUEUED':
      case 'PENDING':
        return {
          bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
          icon: Clock,
        };
      case 'FAILED':
      case 'ERROR':
        return {
          bg: 'bg-red-500/10 text-red-400 border-red-500/30',
          icon: AlertTriangle,
        };
      case 'SKIPPED':
      case 'IGNORED':
      default:
        return {
          bg: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
          icon: MinusCircle,
        };
    }
  };

  const { bg, icon: Icon } = getVariantStyles();
  const textLabel = label || normalizedStatus;
  const paddingClass = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center space-x-1.5 font-mono font-semibold rounded-full border ${bg} ${paddingClass}`}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />
      <span>{textLabel}</span>
    </span>
  );
}
