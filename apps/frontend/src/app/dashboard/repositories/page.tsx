'use client';

import { useEffect, useState } from 'react';
import TopNav from '@/components/ui/TopNav';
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

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-octo-bg text-slate-100 font-sans">
      <TopNav user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
              <FolderGit2 className="w-7 h-7 text-octo-primary" />
              <span>Connected Repositories</span>
            </h1>
            <p className="text-slate-400 text-xs mt-1 font-mono">
              Manage GitHub repositories linked to your automation policies and webhook dispatch receivers.
            </p>
          </div>

          <button
            onClick={() => setShowConnectModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-octo-primary hover:bg-indigo-500 text-white rounded-xl font-semibold text-xs shadow-lg shadow-indigo-600/20 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Connect Repository</span>
          </button>
        </div>

        {/* Webhook Configuration Guidance Banner */}
        <div className="glass-card p-5 border-indigo-500/30 space-y-3 bg-gradient-to-r from-indigo-950/20 to-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-octo-cyan uppercase tracking-wider flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Repository Webhook Target URL</span>
            </span>
            <button
              onClick={copyWebhookUrl}
              className="text-xs font-mono font-semibold text-indigo-300 hover:text-white flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-800 border border-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied URL!' : 'Copy Webhook Endpoint'}</span>
            </button>
          </div>

          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 font-mono text-xs text-emerald-400 break-all">
            {webhookUrl}
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Configure this URL in your GitHub Repository settings under <strong>Webhooks -&gt; Add Webhook</strong> with Content-Type <code>application/json</code> and events <code>Issues</code> &amp; <code>Pull Requests</code>.
          </p>
        </div>

        {/* Repositories Grid */}
        {loading ? (
          <div className="text-center py-12 text-slate-500 font-mono text-xs">Loading connected repositories...</div>
        ) : repositories.length === 0 ? (
          <div className="glass-card p-12 text-center space-y-4 border-dashed border-slate-800">
            <FolderGit2 className="w-12 h-12 mx-auto text-slate-600" />
            <div>
              <h3 className="text-base font-bold text-white">No Repositories Connected</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Connect your first GitHub repository to start receiving webhooks and applying rules.
              </p>
            </div>
            <button
              onClick={() => setShowConnectModal(true)}
              className="px-4 py-2 bg-octo-primary hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md transition-all inline-flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Connect Repository</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {repositories.map((repo) => (
              <div
                key={repo.id}
                className="glass-card p-5 border-slate-800 glass-card-hover flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-octo-primary border border-indigo-500/20">
                      ID: {repo.githubRepoId ? String(repo.githubRepoId) : 'N/A'}
                    </span>

                    <a
                      href={`https://github.com/${repo.fullName}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-400 hover:text-white p-1"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  <h3 className="text-base font-bold text-white break-all">{repo.fullName}</h3>
                  <p className="text-xs text-slate-400 font-mono">Default Branch: {repo.defaultBranch || 'main'}</p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-500">
                    Linked: {new Date(repo.createdAt).toLocaleDateString()}
                  </span>

                  <button
                    onClick={() => handleDisconnect(repo.id)}
                    className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Disconnect Repository"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Connect Repository Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-[#0d0d15] border border-slate-800 rounded-2xl p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <FolderGit2 className="w-5 h-5 text-octo-primary" />
                <span>Connect GitHub Repository</span>
              </h3>
              <button onClick={() => setShowConnectModal(false)} className="text-slate-400 hover:text-white text-xs">
                ✕
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs font-mono">
                {error}
              </div>
            )}

            <form onSubmit={handleConnect} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Owner Username</label>
                  <input
                    type="text"
                    required
                    placeholder="sarveshyadav21"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Repository Name</label>
                  <input
                    type="text"
                    required
                    placeholder="my-automation-repo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  GitHub Repository ID <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 99887766"
                  value={githubRepoId}
                  onChange={(e) => setGithubRepoId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Webhook Secret <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="password"
                  placeholder="Overrides global webhook secret"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowConnectModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-octo-primary hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
                >
                  {submitting ? 'Connecting...' : 'Connect Repository'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

//test PR
