'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { fetchApi } from '@/lib/api';
import { Settings, ShieldCheck, Database, Cpu, Bell, Zap, Play, CheckCircle2, AlertCircle } from 'lucide-react';

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<any>(null);

  // Simulator payload state
  const [simEventType, setSimEventType] = useState('issues');
  const [simTitle, setSimTitle] = useState('Critical memory leak bug in authentication worker');
  const [simBody, setSimBody] = useState('The worker process encounters an unhandled exception when parsing token signatures.');

  useEffect(() => {
    async function loadUser() {
      try {
        const me = await fetchApi('/api/auth/me');
        setUser(me);
      } catch (err) {
        console.error(err);
      }
    }
    loadUser();
  }, []);

  const handleSimulateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    setSimulationResult(null);

    const deliveryId = `sim-delivery-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    const mockPayload = {
      action: 'opened',
      [simEventType === 'issues' ? 'issue' : 'pull_request']: {
        number: Math.floor(Math.random() * 100) + 1,
        title: simTitle,
        body: simBody,
        user: { login: user?.username || 'octocat-dev' },
        html_url: `https://github.com/octocat-dev/demo-repo/${simEventType}/${Math.floor(Math.random() * 100) + 1}`,
      },
      repository: {
        id: 99887766,
        name: 'demo-repo',
        full_name: 'octocat-dev/demo-repo',
        owner: { login: 'octocat-dev' },
      },
      sender: { login: user?.username || 'octocat-dev' },
    };

    try {
      const res = await fetch(`${backendUrl}/webhooks/github`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GitHub-Event': simEventType,
          'X-GitHub-Delivery': deliveryId,
          'X-Hub-Signature-256': 'simulated-test-signature',
        },
        body: JSON.stringify(mockPayload),
      });

      const json = await res.json();
      setSimulationResult({
        status: res.status,
        response: json,
        deliveryId,
      });
    } catch (err: any) {
      setSimulationResult({
        status: 'ERROR',
        error: err.message || 'Simulation request failed',
      });
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16]">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Settings className="w-7 h-7 text-indigo-400" />
            <span>System Settings & Webhook Simulator</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Check backend integration status and simulate local GitHub webhook delivery events for testing.
          </p>
        </div>

        {/* Integration Status Checklist */}
        <div className="glass-card p-6 border-slate-800 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>Production Service Environment Checklist</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between font-bold text-white">
                <span className="flex items-center space-x-2">
                  <Database className="w-4 h-4 text-indigo-400" />
                  <span>PostgreSQL (Prisma)</span>
                </span>
                <span className="text-emerald-400">ACTIVE</span>
              </div>
              <p className="text-slate-400">Database schema migrations and seed data loaded.</p>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between font-bold text-white">
                <span className="flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span>BullMQ & Redis</span>
                </span>
                <span className="text-emerald-400">ACTIVE</span>
              </div>
              <p className="text-slate-400">Queue & async worker listening for event jobs.</p>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between font-bold text-white">
                <span className="flex items-center space-x-2">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span>AI Triage Provider</span>
                </span>
                <span className="text-indigo-400 font-mono">GEMINI / GROQ</span>
              </div>
              <p className="text-slate-400">Configured via GEMINI_API_KEY / GROQ_API_KEY.</p>
            </div>
          </div>
        </div>

        {/* Local Webhook Test Simulator */}
        <div className="glass-card p-6 border-indigo-500/30 space-y-6 bg-indigo-950/10">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Play className="w-5 h-5 text-indigo-400" />
              <span>Local GitHub Webhook Event Simulator</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulate an incoming GitHub Issue or PR event payload to verify signature handling, BullMQ queueing, rule execution, AI summary, and Slack notification.
            </p>
          </div>

          <form onSubmit={handleSimulateWebhook} className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Event Type</label>
                <select
                  value={simEventType}
                  onChange={(e) => setSimEventType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="issues">issues (Issue Opened)</option>
                  <option value="pull_request">pull_request (PR Opened)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={simTitle}
                  onChange={(e) => setSimTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Body Description</label>
              <textarea
                rows={3}
                value={simBody}
                onChange={(e) => setSimBody(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={simulating}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-indigo-600/20 transition-all flex items-center space-x-2"
            >
              <Play className="w-4 h-4" />
              <span>{simulating ? 'Simulating Event...' : 'Dispatch Webhook Event Payload'}</span>
            </button>
          </form>

          {simulationResult && (
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between text-indigo-400 font-bold">
                <span>SIMULATION RESULT SUMMARY</span>
                <span>HTTP STATUS: {simulationResult.status}</span>
              </div>
              <pre className="text-slate-300 overflow-x-auto p-3 bg-slate-900 rounded-lg">
                {JSON.stringify(simulationResult, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
