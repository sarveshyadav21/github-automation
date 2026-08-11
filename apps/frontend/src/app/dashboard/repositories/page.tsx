'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { fetchApi } from '@/lib/api';
import { FolderGit2, Plus, Trash2, ShieldCheck, Copy, Check, ExternalLink } from 'lucide-react';

export default function RepositoriesPage() {
  const [user, setUser] = useState<any>(null);
  const [repositories, setRepositories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // Connect form state
  const [owner, setOwner] = useState('');
  const [name, setName] = useState('');
  const [githubRepoId, setGithubRepoId] = useState('');
  const [installationId, setInstallationId] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const webhookUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/webhooks/github`;

  useEffect(() => {
    async function loadData() {
      try {
        const me = await fetchApi('/api/auth/me');
        setUser(me);
        const repos = await fetchApi('/api/repositories');
        setRepositories(repos);
      } catch (err: any) {
        setError(err.message || 'Failed to load repositories');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const fullName = `${owner}/${name}`;
      const repoIdNum = githubRepoId ? parseInt(githubRepoId, 10) : Math.floor(Math.random() * 900000) + 100000;

      await fetchApi('/api/repositories', {
        method: 'POST',
        body: JSON.stringify({
          githubRepoId: repoIdNum,
          owner,
          name,
          fullName,
          installationId: installationId ? parseInt(installationId, 10) : undefined,
          webhookSecret: webhookSecret || undefined,
        }),
      });

      const updated = await fetchApi('/api/repositories');
      setRepositories(updated);
      setShowConnectModal(false);
      setOwner('');
      setName('');
      setGithubRepoId('');
      setInstallationId('');
      setWebhookSecret('');
    } catch (err: any) {
      setError(err.message || 'Failed to connect repository');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisconnect = async (id: string) => {
    if (!confirm('Are you sure you want to disconnect this repository?')) return;
    try {
      await fetchApi(`/api/repositories/${id}`, { method: 'DELETE' });
      setRepositories(repositories.filter((r) => r.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to disconnect repository');
    }
  };

  const handleCopyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#090d16]">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
              <FolderGit2 className="w-7 h-7 text-indigo-400" />
              <span>Connected Repositories</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Connect your GitHub repositories to receive webhooks and execute automated rules.
            </p>
          </div>

          <button
            onClick={() => setShowConnectModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-sm shadow-lg shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Connect Repository</span>
          </button>
        </div>

        {/* Webhook Endpoint Banner */}
        <div className="glass-card p-5 border-indigo-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-indigo-950/20">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-sm">
              <ShieldCheck className="w-4 h-4" />
              <span>GitHub Webhook Endpoint URL</span>
            </div>
            <p className="text-xs text-slate-400">
              Configure this payload URL in your GitHub Repository / App settings with event types: <code className="text-indigo-300">Issues</code> and <code className="text-indigo-300">Pull requests</code>.
            </p>
          </div>
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <input
              type="text"
              readOnly
              value={webhookUrl}
              className="bg-slate-900 border border-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-mono w-full md:w-80 select-all"
            />
            <button
              onClick={handleCopyWebhookUrl}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Repositories Grid */}
        {repositories.length === 0 ? (
          <div className="glass-card p-12 text-center space-y-4 border-dashed border-slate-800">
            <FolderGit2 className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-semibold text-white">No Connected Repositories</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">
              Click &quot;Connect Repository&quot; to link your GitHub repository and activate rule automation.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {repositories.map((repo) => (
              <div key={repo.id} className="glass-card p-6 border-slate-800 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                      {repo.isPrivate ? 'Private' : 'Public'}
                    </span>
                    <a
                      href={`https://github.com/${repo.fullName}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-400 hover:text-white text-xs flex items-center space-x-1"
                    >
                      <span>GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <h3 className="text-lg font-bold text-white">{repo.fullName}</h3>
                  <p className="text-xs text-slate-400">
                    Default Branch: <code className="text-slate-300">{repo.defaultBranch}</code>
                  </p>
                </div>

                <div className="border-t border-slate-800 pt-4 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    Rules: <strong className="text-indigo-400">{repo.rules?.length || 0}</strong>
                  </span>
                  <button
                    onClick={() => handleDisconnect(repo.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Disconnect Repository"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Connect Modal */}
        {showConnectModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="glass-card max-w-md w-full p-6 space-y-6 border-slate-700 bg-[#0f172a]">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">Connect GitHub Repository</h3>
                <button onClick={() => setShowConnectModal(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <form onSubmit={handleConnect} className="space-y-4 text-sm">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Owner / Organization</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. octocat-dev"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Repository Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. demo-repo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">GitHub Repository ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 99887766"
                    value={githubRepoId}
                    onChange={(e) => setGithubRepoId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">GitHub App Installation ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 87654321"
                    value={installationId}
                    onChange={(e) => setInstallationId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Webhook Secret (Optional)</label>
                  <input
                    type="password"
                    placeholder="Overrides GITHUB_WEBHOOK_SECRET for this repo"
                    value={webhookSecret}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {error && <div className="text-red-400 text-xs">{error}</div>}

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-semibold shadow-md shadow-indigo-600/20"
                  >
                    {submitting ? 'Connecting...' : 'Connect Repo'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
