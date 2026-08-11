'use client';

import { Bot, Github, ShieldCheck, Zap, Cpu, Bell } from 'lucide-react';

export default function LoginPage() {
  const handleGitHubLogin = () => {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    window.location.href = `${backendUrl}/api/auth/github`;
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden bg-gradient-to-b from-[#0b1120] via-[#090d16] to-[#04070d]">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-to-tr from-indigo-600/20 via-purple-600/20 to-pink-600/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-0.5 shadow-2xl shadow-indigo-500/30 mb-6">
          <div className="w-full h-full bg-[#0f172a] rounded-[14px] flex items-center justify-center">
            <Bot className="w-9 h-9 text-indigo-400" />
          </div>
        </div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
          GitHub Automation Bot
        </h2>
        <p className="mt-3 text-slate-400 text-sm max-w-sm mx-auto">
          Event-driven issue & PR triage platform powered by NestJS, BullMQ, Gemini/Groq AI, and Slack.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="glass-card p-8 shadow-2xl space-y-6 border border-slate-800">
          <div className="space-y-4">
            <button
              onClick={handleGitHubLogin}
              className="w-full flex items-center justify-center space-x-3 py-3.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold shadow-lg hover:shadow-indigo-500/20 border border-slate-700 transition-all group"
            >
              <Github className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>Sign in with GitHub</span>
            </button>
          </div>

          <div className="border-t border-slate-800 pt-6 space-y-3 text-xs text-slate-400">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Cryptographic HMAC SHA-256 Webhook Verification</span>
            </div>
            <div className="flex items-center space-x-2">
              <Zap className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Delivery ID Idempotency & Action Protection</span>
            </div>
            <div className="flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-purple-400 shrink-0" />
              <span>AI Triage via Gemini / Groq Provider Abstraction</span>
            </div>
            <div className="flex items-center space-x-2">
              <Bell className="w-4 h-4 text-pink-400 shrink-0" />
              <span>Slack Block Kit Notifications & Fail-safe Retries</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
