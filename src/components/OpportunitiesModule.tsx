import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckSquare,
  ExternalLink,
  Square,
} from 'lucide-react';
import { api } from '../client/api.ts';
import { matchOpportunity } from '../shared/careerEngine.ts';
import type {
  CareerIntelligenceGraphPayload,
  OpportunityApplicationStatus,
  OpportunityCategory,
} from '../shared/types.ts';
import {
  ExpandablePanel,
  InfoTooltip,
  SkillProgressBar,
} from './ui/VisualPrimitives.tsx';

interface OpportunitiesModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onToast: (msg: string) => void;
}

const CATEGORIES: ('all' | OpportunityCategory)[] = [
  'all',
  'hackathon',
  'competition',
  'scholarship',
  'workshop',
  'conference',
  'open_source',
  'certification',
  'innovation',
];

export const OpportunitiesModule: React.FC<OpportunitiesModuleProps> = ({
  graph,
  onGraphUpdate,
  onToast,
}) => {
  const [categoryFilter, setCategoryFilter] =
    useState<'all' | OpportunityCategory>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return graph.opportunities.filter((o) => {
      if (categoryFilter !== 'all' && o.category !== categoryFilter) return false;
      if (onlySaved && !o.saved) return false;
      return true;
    });
  }, [graph.opportunities, categoryFilter, onlySaved]);

  const handleSave = async (opportunityId: string) => {
    setBusyId(opportunityId);
    try {
      const res = await api.saveOpportunity(opportunityId, 'preparing');
      onGraphUpdate(res.graph);
      onToast(
        res.aiNotice
          ? `Saved opportunity (${res.aiNotice})`
          : 'Saved with personalized AI prep checklist.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save opportunity.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleChecklist = async (
    opportunityId: string,
    checklist: { label: string; done: boolean }[],
    idx: number,
    status?: OpportunityApplicationStatus,
  ) => {
    const next = checklist.map((c, i) =>
      i === idx ? { ...c, done: !c.done } : c,
    );
    try {
      const updated = await api.updateOpportunityChecklist(
        opportunityId,
        next,
        status,
      );
      onGraphUpdate(updated);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update checklist.');
    }
  };

  const handleStatusUpdate = async (
    opportunityId: string,
    checklist: { label: string; done: boolean }[],
    status: OpportunityApplicationStatus,
  ) => {
    try {
      const updated = await api.updateOpportunityChecklist(
        opportunityId,
        checklist,
        status,
      );
      onGraphUpdate(updated);
      onToast('Opportunity status updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            5. Opportunities
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white">
              Hackathons, Programs & Fellowships
            </h1>
            <InfoTooltip
              label="Listing types"
              text="Listings distinguish Verified Programs from Curated Sample templates without fabricating live deadlines."
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOnlySaved((v) => !v)}
          className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap self-start ${
            onlySaved
              ? 'bg-blue-600 border-blue-600 text-white'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {onlySaved ? 'Showing Saved Only' : 'Saved & Active Checklists'}
        </button>
      </header>

      {/* Category Filter Bar */}
      <div
        role="group"
        aria-label="Filter opportunities by category"
        className="flex flex-wrap gap-1.5"
      >
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-xl capitalize transition-colors whitespace-nowrap ${
              categoryFilter === cat
                ? 'bg-[#0B1528] dark:bg-blue-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {cat.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-500">
          No opportunities match the active filters.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((opp) => {
            const match = matchOpportunity(opp, graph.skills);
            const totalSkills = Math.max(1, opp.skills.length);
            const doneTasks =
              opp.saved?.checklist.filter((c) => c.done).length ?? 0;
            const totalTasks = opp.saved?.checklist.length ?? 0;

            return (
              <article
                key={opp.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {opp.listingType === 'verified_program'
                            ? 'Verified'
                            : 'Sample'}
                        </span>
                        <span>·</span>
                        <span className="capitalize">
                          {opp.category.replace(/_/g, ' ')}
                        </span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {opp.deadline}
                        </span>
                        <InfoTooltip
                          label={`Eligibility for ${opp.title}`}
                          text={`${opp.organizer} · ${opp.eligibility} · ${opp.locationMode}`}
                        />
                      </div>
                      <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white mt-0.5">
                        {opp.title}
                      </h2>
                    </div>

                    <a
                      href={opp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open external reference for ${opp.title}`}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {opp.description}
                  </p>

                  <SkillProgressBar
                    label={`Skill Match (${match.relevanceLevel})`}
                    value={match.matchedSkills.length}
                    max={totalSkills}
                    meta={`${match.matchedSkills.length}/${totalSkills} skills`}
                    tone={
                      match.matchedSkills.length >= totalSkills
                        ? 'emerald'
                        : 'royal'
                    }
                  />
                </div>

                {!opp.saved ? (
                  <button
                    type="button"
                    disabled={busyId === opp.id}
                    onClick={() => handleSave(opp.id)}
                    className="w-full py-2 px-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>
                      {busyId === opp.id
                        ? 'Generating Plan...'
                        : 'Save & Generate Prep'}
                    </span>
                  </button>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1">
                        <SkillProgressBar
                          label="Prep Checklist"
                          value={doneTasks}
                          max={Math.max(1, totalTasks)}
                          meta={`${doneTasks}/${totalTasks}`}
                          tone="emerald"
                        />
                      </div>
                      <label htmlFor={`opp-status-${opp.id}`} className="sr-only">
                        Application status for {opp.title}
                      </label>
                      <select
                        id={`opp-status-${opp.id}`}
                        value={opp.saved.applicationStatus}
                        onChange={(e) =>
                          handleStatusUpdate(
                            opp.id,
                            opp.saved!.checklist,
                            e.target.value as OpportunityApplicationStatus,
                          )
                        }
                        className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 shrink-0"
                      >
                        <option value="saved">Saved</option>
                        <option value="preparing">Preparing</option>
                        <option value="applied">Applied</option>
                        <option value="accepted">Accepted</option>
                      </select>
                    </div>

                    <ExpandablePanel
                      title="AI prep plan & tasks"
                      summary={`${doneTasks}/${totalTasks} done`}
                    >
                      <div className="space-y-2.5">
                        <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                          {opp.saved.prepPlan.map((step, i) => (
                            <li key={i}>• {step}</li>
                          ))}
                        </ul>
                        <ul className="space-y-1.5 pt-1">
                          {opp.saved.checklist.map((item, idx) => (
                            <li key={idx}>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleChecklist(
                                    opp.id,
                                    opp.saved!.checklist,
                                    idx,
                                  )
                                }
                                className="flex items-center gap-2 text-xs text-left text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                              >
                                {item.done ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400 shrink-0" />
                                )}
                                <span
                                  className={
                                    item.done
                                      ? 'line-through text-slate-400'
                                      : ''
                                  }
                                >
                                  {item.label}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </ExpandablePanel>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
