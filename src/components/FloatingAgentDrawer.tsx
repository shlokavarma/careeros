import React, { useState } from 'react';
import { ArrowUpRight, Bot, Check, Send, X } from 'lucide-react';
import { api } from '../client/api.ts';
import type {
  CareerIntelligenceGraphPayload,
  WorkspaceTab,
} from '../shared/types.ts';

interface FloatingAgentDrawerProps {
  open: boolean;
  graph: CareerIntelligenceGraphPayload;
  onOpenChange: (open: boolean) => void;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onNavigateAgentTab: () => void;
  onToast: (msg: string) => void;
}

const QUICK_CHIPS = [
  'What should I do today?',
  'Add a roadmap milestone',
  'Suggest a project',
];

export const FloatingAgentDrawer: React.FC<FloatingAgentDrawerProps> = ({
  open,
  graph,
  onOpenChange,
  onGraphUpdate,
  onNavigateAgentTab,
  onToast,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendQuick = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSending(true);
    setInput('');
    try {
      const res = await api.chatWithAgent(trimmed);
      onGraphUpdate(res.graph);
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
          : 'Action declined.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Action update failed.');
    }
  };

  const recentMessages = graph.agentMessages.slice(-4);

  return (
    <>
      {/* Floating Assistant Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open AI Career Agent assistant"
          className="fixed bottom-5 right-5 z-40 no-print inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#0B1528] to-blue-700 hover:from-[#10203d] hover:to-blue-600 text-white text-xs font-semibold shadow-lg transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Bot className="w-4 h-4" />
          <span className="whitespace-nowrap">AI Career Agent</span>
        </button>
      )}

      {/* Slide-over Minimal Conversational Drawer */}
      {open && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label="AI Career Agent Assistant"
          className="fixed bottom-5 right-5 z-50 no-print w-[calc(100vw-2.5rem)] sm:w-[400px] max-h-[80vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#0B1528] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="w-4 h-4 text-blue-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">PATHLY AI Agent</div>
                <div className="text-[11px] text-slate-300 truncate">
                  {graph.primaryGoal?.title ?? 'Career Advisor'} · {graph.readiness.overallScore}% ready
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onNavigateAgentTab();
                }}
                aria-label="Open full AI Career Agent view"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close AI Career Agent drawer"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-950/60">
            {recentMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-xl text-xs space-y-2 ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white ml-8'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-4'
                }`}
              >
                <p className="leading-relaxed">{msg.content}</p>
                {msg.reasoning.length > 0 && (
                  <ul className="space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1.5">
                    {msg.reasoning.slice(0, 2).map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                )}
                {msg.proposedAction && (
                  <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-2">
                    <div className="font-semibold text-blue-900 dark:text-blue-100">
                      {msg.proposedAction.summary}
                    </div>
                    {msg.actionStatus === 'pending_approval' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirm(msg.id, 'approve')}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirm(msg.id, 'reject')}
                          className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded-md font-semibold"
                        >
                          Decline
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] capitalize text-slate-500">
                        {msg.actionStatus.replace(/_/g, ' ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={sending}
                  onClick={() => sendQuick(chip)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  {chip}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendQuick(input);
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="floating-agent-input" className="sr-only">
                Ask AI Career Agent
              </label>
              <input
                id="floating-agent-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about your career path..."
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message to AI Career Agent"
                className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </aside>
      )}
    </>
  );
};
