'use client';

import { useEffect, useState } from 'react';
import TopNav from '@/components/ui/TopNav';
import StatusBadge from '@/components/ui/StatusBadge';
import { fetchApi } from '@/lib/api';
import { Zap, RefreshCw, Eye, AlertCircle, RotateCcw, XCircle, Code, ShieldCheck } from 'lucide-react';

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
    <div className="min-h-screen bg-octo-bg text-slate-100 font-sans">
      <TopNav user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
              <Zap className="w-7 h-7 text-octo-primary" />
              <span>GitHub Events Audit Feed</span>
            </h1>
            <p className="text-slate-400 text-xs mt-1 font-mono">
              Live incoming webhooks, X-GitHub-Delivery idempotency tracking, status filtering, and manual queue retry controls.
            </p>
          </div>

          <button
            onClick={() => loadEvents()}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-xl text-xs font-mono font-semibold border border-slate-800 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Feed</span>
          </button>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 overflow-x-auto">
          {['ALL', 'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-octo-primary text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Events Table */}
        <div className="glass-card overflow-hidden border-slate-800">
          {loading ? (
            <div className="p-12 text-center text-slate-500 font-mono text-xs">Loading webhook audit trail...</div>
          ) : events.length === 0 ? (
            <div className="p-12 text-center text-slate-500 font-mono text-xs space-y-2">
              <AlertCircle className="w-8 h-8 mx-auto text-slate-600" />
              <div>No webhook events found matching status filter "{statusFilter}".</div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Event Details</th>
                    <th className="py-3 px-4">Repository</th>
                    <th className="py-3 px-4">Delivery ID</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {events.map((evt) => {
                    const payload = evt.payload || {};
                    const issueOrPr = payload.issue || payload.pull_request;
                    const title = issueOrPr?.title || `${evt.eventType} event`;

                    return (
                      <tr
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className="hover:bg-slate-900/60 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white text-xs">{title}</div>
                          <div className="text-[11px] text-slate-400 capitalize font-mono mt-0.5">
                            {evt.eventType} ({evt.action || 'received'})
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-300 font-mono">
                          {evt.repository?.fullName || 'Unlinked'}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                          {evt.deliveryId.length > 20
                            ? `${evt.deliveryId.substring(0, 18)}...`
                            : evt.deliveryId}
                        </td>

                        <td className="py-3.5 px-4">
                          <StatusBadge status={evt.status} />
                        </td>

                        <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                          {new Date(evt.receivedAt).toLocaleString()}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end space-x-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => setSelectedEvent(evt)}
                              className="p-1.5 text-slate-400 hover:text-white rounded-md bg-slate-800/80 hover:bg-slate-700"
                              title="Inspect Payload"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {(evt.status === 'FAILED' || evt.status === 'COMPLETED') && (
                              <button
                                onClick={(e) => handleManualRetry(evt.id, e)}
                                disabled={retryingId === evt.id}
                                className="px-2 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-md text-[11px] font-mono font-semibold transition-colors flex items-center space-x-1"
                              >
                                <RotateCcw className={`w-3 h-3 ${retryingId === evt.id ? 'animate-spin' : ''}`} />
                                <span>Retry</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Event Detail Inspector Side Drawer */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl bg-[#0d0d15] border-l border-slate-800 h-full p-6 overflow-y-auto space-y-6 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                    <Code className="w-5 h-5 text-octo-primary" />
                    <span>Event Payload Inspector</span>
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {selectedEvent.id}</p>
                </div>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg bg-slate-800"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Event Metadata Cards */}
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                  <span className="text-slate-500 block">DELIVERY ID</span>
                  <span className="text-slate-200 break-all font-semibold">{selectedEvent.deliveryId}</span>
                </div>

                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                  <span className="text-slate-500 block">STATUS</span>
                  <div className="mt-1">
                    <StatusBadge status={selectedEvent.status} />
                  </div>
                </div>
              </div>

              {/* Attempt History Log */}
              {selectedEvent.job?.processingAttempts && selectedEvent.job.processingAttempts.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                    Worker Execution Attempts Log
                  </h4>
                  <div className="space-y-2">
                    {selectedEvent.job.processingAttempts.map((att: any) => (
                      <div
                        key={att.id}
                        className="p-3 bg-slate-900/60 rounded-lg border border-slate-800 text-xs font-mono flex items-center justify-between"
                      >
                        <div>
                          <span className="text-indigo-400 font-bold">Attempt #{att.attemptNumber}</span>
                          <span className="text-slate-500 ml-2">({att.durationMs || 0}ms)</span>
                        </div>
                        <StatusBadge status={att.status} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw JSON Payload Viewer */}
              <div className="space-y-2">
                <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                  Raw Webhook Payload JSON
                </h4>
                <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-[11px] font-mono text-emerald-400 overflow-x-auto max-h-96">
                  {JSON.stringify(selectedEvent.payload, null, 2)}
                </pre>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={(e) => handleManualRetry(selectedEvent.id, e)}
                disabled={retryingId === selectedEvent.id}
                className="px-4 py-2 bg-octo-primary hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all flex items-center space-x-2"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${retryingId === selectedEvent.id ? 'animate-spin' : ''}`} />
                <span>Re-enqueue & Retry Event</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
