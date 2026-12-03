import React, { useState } from 'react';
import { Bot, Check, Send, Sparkles, X } from 'lucide-react';
import { api } from '../client/api.ts';
import type { CareerIntelligenceGraphPayload } from '../shared/types.ts';
import { ExpandablePanel } from './ui/VisualPrimitives.tsx';

interface AgentModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onToast: (msg: string) => void;
}

const SUGGESTED_PROMPTS = [
  'Prioritize my week based on top skill gaps.',
  'Propose a new roadmap milestone for my biggest gap.',
  'Recommend a scoped project to raise readiness.',
  'Draft an evidence-based summary update.',
];

export const AgentModule: React.FC<AgentModuleProps> = ({
  graph,
  onGraphUpdate,
  onToast,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSending(true);
    setNotice(null);
    setInput('');
    try {
      const res = await api.chatWithAgent(trimmed);
      onGraphUpdate(res.graph);
      if (res.aiNotice) setNotice(res.aiNotice);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to reach AI Career Agent.');
    } finally {
      setSending(false);
    }
  };

  const handleConfirm = async (
    messageId: string,
    decision: 'approve' | 'reject',
  ) => {
    try {
      const next = await api.confirmAgentAction(messageId, decision);
      onGraphUpdate(next);
      onToast(
        decision === 'approve'
          ? 'Action applied to your Career Graph.'
          : 'Proposal declined.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to process decision.');
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
          8. AI Career Agent
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white mt-0.5">
          Action-Oriented Career Advisor
        </h1>
      </header>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Live Context Panel */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-[#0B1528] text-white p-5 shadow-md border border-slate-800 space-y-4">
            <h2 className="font-display text-sm font-bold flex items-center gap-2">
              <Bot className="w-4 h-4 text-blue-400" />
              Live Context Snapshot
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="text-blue-200">Target Path</dt>
                <dd className="font-semibold text-white">
                  {graph.primaryGoal?.title ?? 'Not selected'}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-blue-200">Readiness</div>
                  <div className="font-mono text-base font-bold tabular-nums text-white">
                    {graph.readiness.overallScore}%
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-blue-200">Weekly Pace</div>
                  <div className="font-mono text-base font-bold tabular-nums text-white">
                    {graph.profile.weeklyHours}h
                  </div>
                </div>
              </div>
              <div>
                <dt className="text-blue-200">Open Skill Gaps</dt>
                <dd className="text-slate-200 mt-0.5">
                  {graph.skillGaps
                    .filter((g) => g.priority !== 'met')
                    .slice(0, 3)
                    .map(
                      (g) =>
                        `${g.skillName} (${g.currentLevel}/${g.requiredLevel})`,
                    )
                    .join(' · ') || 'None'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="text-xs font-bold text-[#0B1528] dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Quick Actions
            </div>
            <div className="space-y-1.5">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(p)}
                  className="w-full text-left px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 text-slate-700 dark:text-slate-300 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Conversational Card Stream */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
          {notice && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200">
              {notice}
            </div>
          )}

          <div className="space-y-4 max-h-[30rem] overflow-y-auto pr-1">
            {graph.agentMessages.length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">
                Pick a quick action or ask for roadmap, project, or resume guidance.
              </p>
            ) : (
              graph.agentMessages.map((msg) => (
                <article
                  key={msg.id}
                  className={`p-4 rounded-2xl border ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white border-blue-600 ml-10'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 mr-4 space-y-3'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between text-[11px] ${
                      msg.role === 'user' ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    <span className="font-semibold">
                      {msg.role === 'user'
                        ? graph.user.fullName
                        : 'PATHLY AI Career Agent'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {msg.createdAt.slice(11, 16)}
                    </span>
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'text-white'
                        : 'text-[#0B1528] dark:text-slate-100'
                    }`}
                  >
                    {msg.content}
                  </p>

                  {msg.reasoning.length > 0 && (
                    <ExpandablePanel
                      title="Recommendation reasoning"
                      summary={`${msg.reasoning.length} points`}
                    >
                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                        {msg.reasoning.map((r, i) => (
                          <li key={i}>• {r}</li>
                        ))}
                      </ul>
                    </ExpandablePanel>
                  )}

                  {msg.proposedAction && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 space-y-2.5">
                      <div className="text-xs font-bold text-[#0B1528] dark:text-white">
                        {msg.proposedAction.summary}
                      </div>

                      {msg.actionStatus === 'pending_approval' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirm(msg.id, 'approve')}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve & Apply</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirm(msg.id, 'reject')}
                            className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] font-medium text-slate-500 capitalize">
                          {msg.actionStatus.replace(/_/g, ' ')}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800"
          >
            <label htmlFor="agent-chat-input" className="sr-only">
              Message the PATHLY AI Career Agent
            </label>
            <input
              id="agent-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for daily priorities, roadmap steps, or project ideas..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Thinking...' : 'Send'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
