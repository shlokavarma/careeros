import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type {
  CareerIntelligenceGraphPayload,
  WorkspaceTab,
} from '../shared/types.ts';

interface CommandPaletteProps {
  open: boolean;
  graph: CareerIntelligenceGraphPayload;
  onClose: () => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

interface CommandItem {
  id: string;
  label: string;
  meta: string;
  tab: WorkspaceTab;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  graph,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: 'nav-overview', label: 'Command Center Overview', meta: 'Module · Digital Twin & Readiness', tab: 'overview' },
      { id: 'nav-discover', label: 'Discover Career Paths', meta: 'Module 1 · Assessment & Comparison', tab: 'discover' },
      { id: 'nav-roadmap', label: 'Career Roadmap & Skill Tree', meta: 'Module 2 · Milestones & Schedule', tab: 'roadmap' },
      { id: 'nav-learn', label: 'Learn & Upskill Hub', meta: 'Module 3 · Resources & Quizzes', tab: 'learn' },
      { id: 'nav-build', label: 'Build & Showcase Projects', meta: 'Module 4 · Evidence & Portfolio', tab: 'build' },
      { id: 'nav-opportunities', label: 'Opportunities & Prep Checklists', meta: 'Module 5 · Hackathons & Programs', tab: 'opportunities' },
      { id: 'nav-identity', label: 'Professional Identity & ATS Resume', meta: 'Module 6 · Resume & Portfolio', tab: 'identity' },
      { id: 'nav-jobs', label: 'Internships, Jobs & Mock Interviews', meta: 'Module 7 · Role Analysis & Prep', tab: 'jobs' },
      { id: 'nav-agent', label: 'PATHLY AI Career Agent', meta: 'Module 8 · Connected Advisor', tab: 'agent' },
    ];

    for (const ms of graph.milestones) {
      base.push({
        id: `ms-${ms.id}`,
        label: `Week ${ms.weekNumber}: ${ms.title}`,
        meta: `Milestone · ${ms.skillName} · ${ms.status}`,
        tab: 'roadmap',
      });
    }
    for (const proj of graph.projects) {
      base.push({
        id: `prj-${proj.id}`,
        label: proj.title,
        meta: `Project · ${proj.status}`,
        tab: 'build',
      });
    }
    for (const opp of graph.opportunities) {
      base.push({
        id: `opp-${opp.id}`,
        label: opp.title,
        meta: `Opportunity · ${opp.category} · Due ${opp.deadline}`,
        tab: 'opportunities',
      });
    }
    for (const sk of graph.skills) {
      base.push({
        id: `skl-${sk.id}`,
        label: `Skill: ${sk.name}`,
        meta: `${sk.evidenceType.replace(/_/g, ' ')} · Level ${sk.currentLevel}/${sk.targetLevel}`,
        tab: 'learn',
      });
    }
    return base;
  }, [graph]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <label htmlFor="cmd-palette-input" className="sr-only">
            Search modules, skills, milestones, projects, and opportunities
          </label>
          <input
            id="cmd-palette-input"
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a module, skill, milestone, project, or opportunity..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-slate-500">
              No matching modules, skills, or records found.
            </li>
          ) : (
            filtered.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(item.tab);
                    onClose();
                  }}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.meta}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
};
