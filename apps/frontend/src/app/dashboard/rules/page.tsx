'use client';

import { useEffect, useState } from 'react';
import TopNav from '@/components/ui/TopNav';
import { fetchApi } from '@/lib/api';
import { Sliders, Plus, Trash2, Edit3, ToggleLeft, ToggleRight, CheckSquare, Sparkles, Bell, Tag, MessageSquare, AlertCircle } from 'lucide-react';

export default function RulesPage() {
  const [user, setUser] = useState<any>(null);
  const [repositories, setRepositories] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<any>(null);

  // Form state
  const [repositoryId, setRepositoryId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState('issues');
  const [field, setField] = useState('title');
  const [operator, setOperator] = useState('contains');
  const [value, setValue] = useState('');

  // Action checklist state
  const [enableLabelAction, setEnableLabelAction] = useState(true);
  const [labelValue, setLabelValue] = useState('bug');
  const [enableCommentAction, setEnableCommentAction] = useState(false);
  const [commentTemplate, setCommentTemplate] = useState('Thank you! AI summary: {{summary}}');
  const [enableSlackAction, setEnableSlackAction] = useState(true);
  const [enableAiAction, setEnableAiAction] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    try {
      const me = await fetchApi('/api/auth/me');
      setUser(me);
      const [repos, rList] = await Promise.all([
        fetchApi('/api/repositories'),
        fetchApi('/api/rules'),
      ]);
      setRepositories(repos);
      setRules(rList);
      if (repos.length > 0) setRepositoryId(repos[0].id);
    } catch (err: any) {
      setError(err.message || 'Failed to load rules');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingRule(null);
    setName('');
    setDescription('');
    setEventType('issues');
    setField('title');
    setOperator('contains');
    setValue('bug');
    setEnableLabelAction(true);
    setLabelValue('bug');
    setEnableCommentAction(false);
    setEnableSlackAction(true);
    setEnableAiAction(true);
    setShowModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const actionsPayload: any[] = [];
    if (enableLabelAction && labelValue) {
      actionsPayload.push({ type: 'ADD_LABEL', value: labelValue });
    }
    if (enableCommentAction && commentTemplate) {
      actionsPayload.push({ type: 'POST_COMMENT', template: commentTemplate });
    }
    if (enableSlackAction) {
      actionsPayload.push({ type: 'SLACK_NOTIFY' });
    }
    if (enableAiAction) {
      actionsPayload.push({ type: 'AI_TRIAGE' });
    }

    if (actionsPayload.length === 0) {
      setError('Please select at least one action to execute.');
      setSubmitting(false);
      return;
    }

    const payload = {
      repositoryId,
      name,
      description,
      eventType,
      triggerCondition: { field, operator, value },
      actions: actionsPayload,
    };

    try {
      if (editingRule) {
        await fetchApi(`/api/rules/${editingRule.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await fetchApi('/api/rules', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      await loadData();
      setShowModal(false);
    } catch (err: any) {
      setError(err.message || 'Failed to save rule');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRule = async (rule: any) => {
    try {
      await fetchApi(`/api/rules/${rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      setRules(rules.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)));
    } catch (err: any) {
      alert(err.message || 'Failed to toggle rule');
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this rule?')) return;
    try {
      await fetchApi(`/api/rules/${id}`, { method: 'DELETE' });
      setRules(rules.filter((r) => r.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete rule');
    }
  };

  return (
    <div className="min-h-screen bg-octo-bg text-slate-100 font-sans">
      <TopNav user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
              <Sliders className="w-7 h-7 text-indigo-400" />
              <span>Configurable Automation Rules</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Create repository-scoped rules matching GitHub events and defining automated label, comment, AI, and Slack actions.
            </p>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-sm shadow-lg shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Automation Rule</span>
          </button>
        </div>

        {repositories.length === 0 && (
          <div className="glass-card p-5 border-amber-500/40 bg-amber-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-6 h-6 text-amber-400 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-amber-300">Step 2 Required: Connect a Repository First</h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Automation rules are repository-scoped. Please link your GitHub repository before creating rules.
                </p>
              </div>
            </div>
            <a
              href="/dashboard/repositories"
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold shrink-0 transition-all shadow-md"
            >
              Connect Repository Now →
            </a>
          </div>
        )}

        {/* Rules Grid */}
        {rules.length === 0 ? (
          <div className="glass-card p-12 text-center space-y-4 border-dashed border-slate-800">
            <Sliders className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-semibold text-white">No Automation Rules Configured</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">
              Click &quot;Create Automation Rule&quot; to define your first event-driven automation trigger.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {rules.map((rule) => {
              const cond = rule.triggerCondition || {};
              const actions = (rule.actions as any[]) || [];

              return (
                <div
                  key={rule.id}
                  className={`glass-card p-6 border-slate-800 space-y-4 flex flex-col justify-between transition-all ${
                    !rule.enabled ? 'opacity-60 grayscale' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        {rule.repository?.fullName || 'Repository'}
                      </span>

                      <button
                        onClick={() => handleToggleRule(rule)}
                        className="flex items-center space-x-1.5 text-xs font-semibold text-slate-400 hover:text-white"
                      >
                        {rule.enabled ? (
                          <>
                            <ToggleRight className="w-6 h-6 text-emerald-400" />
                            <span className="text-emerald-400">ENABLED</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-6 h-6 text-slate-500" />
                            <span>DISABLED</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">{rule.name}</h3>
                      {rule.description && <p className="text-xs text-slate-400 mt-0.5">{rule.description}</p>}
                    </div>

                    {/* Condition Box */}
                    <div className="p-3 bg-slate-900/80 rounded-xl text-xs space-y-1 border border-slate-800 font-mono">
                      <span className="text-slate-500 uppercase font-sans font-bold text-[10px]">IF TRIGGER MATCHES:</span>
                      <div className="text-indigo-300 font-semibold">
                        Event: <span className="text-white">{rule.eventType}</span> | {cond.field} {cond.operator} &quot;{cond.value}&quot;
                      </div>
                    </div>

                    {/* Actions List */}
                    <div className="space-y-1.5 text-xs">
                      <span className="text-slate-400 font-semibold uppercase text-[10px]">THEN EXECUTE ACTIONS:</span>
                      <div className="flex flex-wrap gap-2">
                        {actions.map((act, i) => (
                          <span key={i} className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-medium">
                            {act.type === 'ADD_LABEL' && <Tag className="w-3 h-3 text-indigo-400" />}
                            {act.type === 'POST_COMMENT' && <MessageSquare className="w-3 h-3 text-purple-400" />}
                            {act.type === 'SLACK_NOTIFY' && <Bell className="w-3 h-3 text-pink-400" />}
                            {act.type === 'AI_TRIAGE' && <Sparkles className="w-3 h-3 text-emerald-400" />}
                            <span>{act.type}{act.value ? `: ${act.value}` : ''}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-4 flex items-center justify-end space-x-2">
                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Delete Rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create / Edit Rule Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div className="glass-card max-w-xl w-full p-6 space-y-6 border-slate-700 bg-[#0f172a] my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-bold text-white">Rule Builder & Configurator</h3>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <form onSubmit={handleSaveRule} className="space-y-5 text-sm">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Target Repository</label>
                  <select
                    value={repositoryId}
                    onChange={(e) => setRepositoryId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  >
                    {repositories.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Rule Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Auto-Label Bug Issues"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Event Type</label>
                    <select
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    >
                      <option value="issues">Issues Event</option>
                      <option value="pull_request">Pull Request Event</option>
                    </select>
                  </div>
                </div>

                {/* Condition Box Builder */}
                <div className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 space-y-3">
                  <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider block">⚡ TRIGGER CONDITION</span>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Field</label>
                      <select
                        value={field}
                        onChange={(e) => setField(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
                      >
                        <option value="title">Title</option>
                        <option value="body">Body</option>
                        <option value="author">Author</option>
                        <option value="action">Action</option>
                        <option value="label">Label</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Operator</label>
                      <select
                        value={operator}
                        onChange={(e) => setOperator(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
                      >
                        <option value="contains">Contains</option>
                        <option value="equals">Equals</option>
                        <option value="starts_with">Starts With</option>
                        <option value="ends_with">Ends With</option>
                        <option value="exists">Exists</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Value</label>
                      <input
                        type="text"
                        placeholder="e.g. bug"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Actions Checklist */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-pink-400 uppercase tracking-wider block">🎯 AUTOMATED ACTIONS CHECKLIST</span>

                  <div className="space-y-2">
                    {/* Action 1: Add Label */}
                    <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800 space-y-2">
                      <label className="flex items-center space-x-2 text-white font-medium text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableLabelAction}
                          onChange={(e) => setEnableLabelAction(e.target.checked)}
                          className="rounded text-indigo-600"
                        />
                        <span>Add GitHub Label</span>
                      </label>
                      {enableLabelAction && (
                        <input
                          type="text"
                          placeholder="Label name e.g. bug"
                          value={labelValue}
                          onChange={(e) => setLabelValue(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-white"
                        />
                      )}
                    </div>

                    {/* Action 2: Post Comment */}
                    <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800 space-y-2">
                      <label className="flex items-center space-x-2 text-white font-medium text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableCommentAction}
                          onChange={(e) => setEnableCommentAction(e.target.checked)}
                          className="rounded text-indigo-600"
                        />
                        <span>Post GitHub Comment</span>
                      </label>
                      {enableCommentAction && (
                        <textarea
                          rows={2}
                          placeholder="Comment text template (supports {{summary}})"
                          value={commentTemplate}
                          onChange={(e) => setCommentTemplate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-white"
                        />
                      )}
                    </div>

                    {/* Action 3: Slack Notification */}
                    <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800">
                      <label className="flex items-center space-x-2 text-white font-medium text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableSlackAction}
                          onChange={(e) => setEnableSlackAction(e.target.checked)}
                          className="rounded text-indigo-600"
                        />
                        <span>Send Slack Block Kit Notification</span>
                      </label>
                    </div>

                    {/* Action 4: AI Triage */}
                    <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800">
                      <label className="flex items-center space-x-2 text-white font-medium text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableAiAction}
                          onChange={(e) => setEnableAiAction(e.target.checked)}
                          className="rounded text-indigo-600"
                        />
                        <span>Run AI Issue/PR Summarization & Triage</span>
                      </label>
                    </div>
                  </div>
                </div>

                {error && <div className="text-red-400 text-xs">{error}</div>}

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-semibold shadow-md shadow-indigo-600/20"
                  >
                    {submitting ? 'Saving...' : 'Save Automation Rule'}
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
