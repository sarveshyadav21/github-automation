'use client';

import { useEffect, useState } from 'react';
import TopNav from '@/components/ui/TopNav';
import StatusBadge from '@/components/ui/StatusBadge';
import { fetchApi } from '@/lib/api';
import { PlayCircle, Sparkles, Bell, Tag, MessageSquare } from 'lucide-react';

export default function ActionsPage() {
  const [user, setUser] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const me = await fetchApi('/api/auth/me');
        setUser(me);
        const data = await fetchApi('/api/events');
        setEvents(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter events that have AI analysis or executed actions/notifications
  const actionEvents = events.filter(
    (e) => e.aiAnalysis || (e.actions && e.actions.length > 0) || (e.notifications && e.notifications.length > 0),
  );

  return (
    <div className="min-h-screen bg-octo-bg text-slate-100 font-sans">
      <TopNav user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <PlayCircle className="w-7 h-7 text-octo-primary" />
            <span>Executed Actions &amp; AI Triage Audit Log</span>
          </h1>
          <p className="text-slate-400 text-xs mt-1 font-mono">
            Audit history of automated GitHub labels, comments, Slack Block Kit notifications, and AI analysis results.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-500 font-mono text-xs">Loading execution logs...</div>
        ) : actionEvents.length === 0 ? (
          <div className="glass-card p-12 text-center space-y-4 border-dashed border-slate-800">
            <PlayCircle className="w-12 h-12 mx-auto text-slate-600" />
            <div>
              <h3 className="text-base font-bold text-white">No Executed Actions Yet</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                When incoming events trigger automation rules or AI triage, execution audit logs will appear here.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {actionEvents.map((evt) => {
              const payload = evt.payload || {};
              const issueOrPr = payload.issue || payload.pull_request;
              const title = issueOrPr?.title || `${evt.eventType} Event`;

              return (
                <div key={evt.id} className="glass-card p-6 border-slate-800 space-y-6">
                  {/* Event Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-white">{title}</h3>
                      <div className="text-xs text-slate-400 font-mono flex items-center space-x-2 mt-1">
                        <span className="text-indigo-400 font-semibold">{evt.repository?.fullName || 'Repo'}</span>
                        <span>•</span>
                        <span className="capitalize">{evt.eventType} ({evt.action || 'processed'})</span>
                        <span>•</span>
                        <span>{new Date(evt.receivedAt).toLocaleString()}</span>
                      </div>
                    </div>

                    <StatusBadge status={evt.status} />
                  </div>

                  {/* AI Triage Card */}
                  {evt.aiAnalysis && (
                    <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-octo-violet flex items-center space-x-1.5">
                          <Sparkles className="w-4 h-4" />
                          <span>🤖 AI Summary &amp; Priority Triage</span>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-extrabold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          Priority: {evt.aiAnalysis.priority || 'NORMAL'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-sans bg-slate-950/60 p-3 rounded-lg border border-purple-900/40">
                        {evt.aiAnalysis.summary}
                      </p>

                      {evt.aiAnalysis.suggestedLabels && evt.aiAnalysis.suggestedLabels.length > 0 && (
                        <div className="flex items-center space-x-2 text-xs font-mono">
                          <span className="text-slate-400">AI Suggested Labels:</span>
                          {evt.aiAnalysis.suggestedLabels.map((lbl: string) => (
                            <span
                              key={lbl}
                              className="px-2 py-0.5 bg-purple-500/10 text-purple-300 rounded border border-purple-500/20"
                            >
                              {lbl}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* GitHub Actions Executed */}
                  {evt.actions && evt.actions.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-2">
                        <Tag className="w-4 h-4 text-octo-cyan" />
                        <span>GitHub Actions Executed</span>
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {evt.actions.map((act: any) => (
                          <div
                            key={act.id}
                            className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs font-mono space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-indigo-400 font-bold">{act.actionType}</span>
                              <StatusBadge status={act.status} />
                            </div>
                            <div className="text-slate-400 truncate">Target: {act.target || 'Repository'}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Slack Notifications Log */}
                  {evt.notifications && evt.notifications.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-2">
                        <Bell className="w-4 h-4 text-octo-tertiary" />
                        <span>Slack Block Kit Notifications</span>
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {evt.notifications.map((notif: any) => (
                          <div
                            key={notif.id}
                            className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs font-mono space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-emerald-400 font-bold">Channel: {notif.channel}</span>
                              <StatusBadge status={notif.status} />
                            </div>
                            <div className="text-slate-400 truncate">Key: {notif.idempotencyKey}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
