'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { fetchApi } from '@/lib/api';
import { Zap, RefreshCw, Eye, AlertCircle, CheckCircle2, Clock, RotateCcw, XCircle, Code, ShieldCheck } from 'lucide-react';

export default function EventsPage() {
  const [user, setUser] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  async function loadEvents() {
    setLoading(true);
    try {
      const me = await fetchApi('/api/auth/me');
      setUser(me);

      const path = statusFilter === 'ALL' ? '/api/events' : `/api/events?status=${statusFilter}`;
      const data = await fetchApi(path);
      setEvents(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, [statusFilter]);

  const handleManualRetry = async (eventId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRetryingId(eventId);
    try {
      await fetchApi(`/api/events/${eventId}/retry`, { method: 'POST' });
      await loadEvents();
      if (selectedEvent && selectedEvent.id === eventId) {
        const detail = await fetchApi(`/api/events/${eventId}`);
        setSelectedEvent(detail);
      }
    } catch (err: any) {
      alert(err.message || 'Retry failed');
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16]">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
              <Zap className="w-7 h-7 text-indigo-400" />
              <span>Received GitHub Webhook Events</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Audit received events, inspect delivery IDs, view retry logs, and manually re-enqueue failed jobs.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => loadEvents()}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center space-x-2 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-medium">
              {['ALL', 'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    statusFilter === st ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Events Feed Table */}
        <div className="glass-card overflow-hidden border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-900/80 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3.5">Event & Action</th>
                  <th className="px-6 py-3.5">Repository</th>
                  <th className="px-6 py-3.5">Title & Author</th>
                  <th className="px-6 py-3.5">Delivery ID</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Attempts</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                      No webhook events found matching filter.
                    </td>
                  </tr>
                ) : (
                  events.map((evt) => {
                    const payload = evt.payload || {};
                    const issueOrPr = payload.issue || payload.pull_request;
                    const title = issueOrPr?.title || 'N/A';
                    const author = issueOrPr?.user?.login || payload.sender?.login || 'N/A';

                    return (
                      <tr
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="font-semibold text-white capitalize">{evt.eventType}</div>
                          <div className="text-xs text-slate-500">{evt.action || 'received'}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-300">
                          {evt.repository?.fullName || 'Unlinked'}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-200 truncate max-w-xs">{title}</div>
                          <div className="text-xs text-slate-500">by {author}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-400">
                          {evt.deliveryId.substring(0, 12)}...
                        </td>
                        <td className="px-6 py-4">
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
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-400">
                          {evt.job?.attempts || 0} / {evt.job?.maxAttempts || 3}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={(e) => handleManualRetry(evt.id, e)}
                              disabled={retryingId === evt.id}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-400 hover:text-indigo-300 rounded-md text-xs font-medium flex items-center space-x-1 border border-slate-700"
                              title="Manual Retry Trigger"
                            >
                              <RotateCcw className={`w-3 h-3 ${retryingId === evt.id ? 'animate-spin' : ''}`} />
                              <span>Retry</span>
                            </button>
                            <button className="p-1.5 text-slate-400 hover:text-white rounded-md bg-slate-800">
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Event Detail Drawer / Modal */}
        {selectedEvent && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="glass-card max-w-3xl w-full p-6 space-y-6 border-slate-700 bg-[#0f172a] max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-400" />
                    <span>Event Detail Inspector</span>
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">Delivery ID: {selectedEvent.deliveryId}</p>
                </div>
                <button onClick={() => setSelectedEvent(null)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              {/* Status and Action summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/60 p-4 rounded-xl text-xs">
                <div>
                  <span className="text-slate-500 block">Event Type</span>
                  <strong className="text-white capitalize">{selectedEvent.eventType}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Status</span>
                  <strong className="text-indigo-400">{selectedEvent.status}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Received At</span>
                  <strong className="text-slate-300">{new Date(selectedEvent.receivedAt).toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Retry Attempts</span>
                  <strong className="text-slate-300">{selectedEvent.job?.attempts || 0}</strong>
                </div>
              </div>

              {/* AI Triage Card if available */}
              {selectedEvent.aiAnalysis && (
                <div className="p-4 bg-indigo-950/30 border border-indigo-500/30 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-indigo-400">
                    <span>🤖 AI TRIAGE ANALYSIS ({selectedEvent.aiAnalysis.provider})</span>
                    <span className="px-2 py-0.5 bg-indigo-500/20 rounded">Priority: {selectedEvent.aiAnalysis.priority}</span>
                  </div>
                  <p className="text-sm text-slate-200 font-medium">&quot;{selectedEvent.aiAnalysis.summary}&quot;</p>
                  {selectedEvent.aiAnalysis.reasoning && (
                    <p className="text-xs text-slate-400">Reasoning: {selectedEvent.aiAnalysis.reasoning}</p>
                  )}
                </div>
              )}

              {/* Error log trace if present */}
              {selectedEvent.job?.lastError && (
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl space-y-1">
                  <span className="text-xs font-bold text-red-400 flex items-center space-x-1">
                    <AlertCircle className="w-4 h-4" />
                    <span>Last Processing Error Trace</span>
                  </span>
                  <pre className="text-xs text-red-300 font-mono overflow-x-auto p-2 bg-slate-950 rounded">
                    {selectedEvent.job.lastError}
                  </pre>
                </div>
              )}

              {/* Raw JSON Payload */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 flex items-center space-x-1">
                  <Code className="w-4 h-4 text-indigo-400" />
                  <span>Raw GitHub Webhook Payload JSON</span>
                </span>
                <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-slate-300 max-h-64 overflow-y-auto border border-slate-800">
                  {JSON.stringify(selectedEvent.payload, null, 2)}
                </pre>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <button
                  onClick={(e) => handleManualRetry(selectedEvent.id, e)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-semibold flex items-center space-x-2 shadow-md shadow-indigo-600/20"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Manual Re-enqueue Event</span>
                </button>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
