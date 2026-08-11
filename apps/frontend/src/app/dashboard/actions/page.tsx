'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { fetchApi } from '@/lib/api';
import { PlayCircle, Sparkles, Bell, Tag, MessageSquare, CheckCircle2, ShieldCheck } from 'lucide-react';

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
    <div className="min-h-screen bg-[#090d16]">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
            <PlayCircle className="w-7 h-7 text-indigo-400" />
            <span>Executed Actions & AI Triage Audit Log</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Audit history of automated GitHub labels, comments, Slack Block Kit notifications, and AI analysis results.
          </p>
        </div>

        {actionEvents.length === 0 ? (
          <div className="glass-card p-12 text-center space-y-4 border-dashed border-slate-800">
            <PlayCircle className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-semibold text-white">No Executed Actions Recorded Yet</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">
              When GitHub webhooks trigger automated rules, your AI summaries and GitHub write actions will be logged here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {actionEvents.map((evt) => {
              const payload = evt.payload || {};
              const issueOrPr = payload.issue || payload.pull_request;
              const title = issueOrPr?.title || `${evt.eventType} event`;

              return (
                <div key={evt.id} className="glass-card p-6 border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                          {evt.repository?.fullName || 'Repository'}
                        </span>
                        <span className="text-xs text-slate-400 font-semibold uppercase">{evt.eventType}</span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-1">{title}</h3>
                    </div>
                    <span className="text-xs text-slate-500 font-mono">
                      {new Date(evt.receivedAt).toLocaleString()}
                    </span>
                  </div>

                  {/* AI Analysis Card */}
                  {evt.aiAnalysis && (
                    <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-indigo-400">
                        <span className="flex items-center space-x-1">
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          <span>AI TRIAGE SUMMARY ({evt.aiAnalysis.provider})</span>
                        </span>
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded font-mono">
                          Priority: {evt.aiAnalysis.priority}
                        </span>
                      </div>
                      <p className="text-sm text-slate-200 font-medium">&quot;{evt.aiAnalysis.summary}&quot;</p>
                      {evt.aiAnalysis.suggestedLabel && (
                        <div className="text-xs text-slate-400">
                          Suggested Label: <code className="text-emerald-400">{evt.aiAnalysis.suggestedLabel}</code>
                        </div>
                      )}
                      {evt.aiAnalysis.reasoning && (
                        <p className="text-xs text-slate-400 italic">Reasoning: {evt.aiAnalysis.reasoning}</p>
                      )}
                    </div>
                  )}

                  {/* Executed Actions & Notifications */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* GitHub Actions */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                        GitHub Write Actions
                      </span>
                      {evt.actions?.length === 0 ? (
                        <span className="text-xs text-slate-500">No GitHub actions performed</span>
                      ) : (
                        evt.actions.map((act: any) => (
                          <div key={act.id} className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-xs space-y-1">
                            <div className="flex items-center justify-between font-semibold text-white">
                              <span className="flex items-center space-x-1.5">
                                {act.actionType === 'ADD_LABEL' ? <Tag className="w-3.5 h-3.5 text-indigo-400" /> : <MessageSquare className="w-3.5 h-3.5 text-purple-400" />}
                                <span>{act.actionType}</span>
                              </span>
                              <span className="text-emerald-400 text-[10px] font-mono">{act.status}</span>
                            </div>
                            <div className="text-slate-400 font-mono text-[10px] truncate" title={act.idempotencyKey}>
                              Idempotency Key: {act.idempotencyKey}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Slack Notifications */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                        Slack Notifications
                      </span>
                      {evt.notifications?.length === 0 ? (
                        <span className="text-xs text-slate-500">No Slack notifications sent</span>
                      ) : (
                        evt.notifications.map((notif: any) => (
                          <div key={notif.id} className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-xs space-y-1">
                            <div className="flex items-center justify-between font-semibold text-white">
                              <span className="flex items-center space-x-1.5">
                                <Bell className="w-3.5 h-3.5 text-pink-400" />
                                <span>SLACK_NOTIFICATION</span>
                              </span>
                              <span className="text-emerald-400 text-[10px] font-mono">{notif.status}</span>
                            </div>
                            <div className="text-slate-400 font-mono text-[10px] truncate" title={notif.idempotencyKey}>
                              Idempotency Key: {notif.idempotencyKey}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
