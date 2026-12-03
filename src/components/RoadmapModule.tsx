import React, { useState } from 'react';
import { CheckCircle2, Circle, Clock, GitFork, Sparkles } from 'lucide-react';
import { api } from '../client/api.ts';
import { CAREER_BLUEPRINTS } from '../shared/careerEngine.ts';
import type {
  CareerIntelligenceGraphPayload,
  MilestoneStatus,
  WorkspaceTab,
} from '../shared/types.ts';
import {
  ExpandablePanel,
  InfoTooltip,
  SkillProgressBar,
} from './ui/VisualPrimitives.tsx';

interface RoadmapModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onNavigate: (tab: WorkspaceTab) => void;
  onToast: (msg: string) => void;
}

export const RoadmapModule: React.FC<RoadmapModuleProps> = ({
  graph,
  onGraphUpdate,
  onNavigate,
  onToast,
}) => {
  const [goalSlug, setGoalSlug] = useState(
    graph.primaryGoal?.slug ?? 'fullstack',
  );
  const [weeklyHours, setWeeklyHours] = useState(
    graph.roadmap?.weeklyHours ?? graph.profile.weeklyHours ?? 12,
  );
  const [focusArea, setFocusArea] = useState('');
  const [generating, setGenerating] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setAiNotice(null);
    try {
      const res = await api.generateRoadmap({
        goalSlug,
        weeklyHours,
        focusArea: focusArea.trim() || undefined,
      });
      onGraphUpdate(res.graph);
      if (res.aiNotice) setAiNotice(res.aiNotice);
      onToast('Dynamic career roadmap updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusChange = async (id: string, status: MilestoneStatus) => {
    setUpdatingId(id);
    try {
      const next = await api.updateMilestoneStatus(id, status);
      onGraphUpdate(next);
      onToast(
        status === 'completed'
          ? 'Milestone completed — skill progress updated.'
          : 'Milestone status updated.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update milestone.');
    } finally {
      setUpdatingId(null);
    }
  };

  const completedCount = graph.milestones.filter(
    (m) => m.status === 'completed',
  ).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            2. Career Roadmap
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white mt-0.5">
            {graph.roadmap?.title ?? 'Personalized Career Roadmap'}
          </h1>
        </div>

        <div className="w-full sm:w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
          <SkillProgressBar
            label="Roadmap Completion"
            value={completedCount}
            max={Math.max(1, graph.milestones.length)}
            meta={`${completedCount}/${graph.milestones.length}`}
            tone="emerald"
          />
        </div>
      </header>

      {/* Schedule & Generator Controls */}
      <form
        onSubmit={handleGenerate}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3"
      >
        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="rm-goal"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Target track
            </label>
            <select
              id="rm-goal"
              value={goalSlug}
              onChange={(e) => setGoalSlug(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {CAREER_BLUEPRINTS.map((bp) => (
                <option key={bp.slug} value={bp.slug}>
                  {bp.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="rm-hours"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Study pace ({weeklyHours} hrs/wk)
            </label>
            <input
              id="rm-hours"
              type="range"
              min={4}
              max={30}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full accent-blue-600 my-2"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="rm-focus"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Focus note (optional)
            </label>
            <input
              id="rm-focus"
              type="text"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              placeholder="e.g., Summer hackathon prep"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={generating}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              {generating ? 'Building...' : 'Generate Plan'}
            </button>
          </div>
        </div>

        {aiNotice && (
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200">
            {aiNotice}
          </div>
        )}
      </form>

      {graph.milestones.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <Sparkles className="w-6 h-6 text-blue-600 mx-auto" />
          <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
            No active roadmap yet
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Choose your study hours above and click Generate Plan.
          </p>
        </section>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Visual Prerequisite Skill Tree */}
          <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
                <GitFork className="w-4 h-4 text-blue-600" />
                Prerequisite Skill Tree
              </h2>
              <InfoTooltip
                label="Skill tree ordering"
                text="Steps follow foundational dependencies so each milestone unlocks the next."
              />
            </div>

            <ol className="relative space-y-3 pl-5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
              {graph.milestones.map((ms, index) => {
                const prereq = ms.prerequisiteId
                  ? graph.milestones.find((m) => m.id === ms.prerequisiteId)
                  : null;
                const dotColor =
                  ms.status === 'completed'
                    ? 'bg-emerald-500 ring-emerald-100 dark:ring-emerald-950'
                    : ms.status === 'in_progress'
                      ? 'bg-blue-600 ring-blue-100 dark:ring-blue-950'
                      : 'bg-slate-300 dark:bg-slate-700 ring-slate-100 dark:ring-slate-900';

                return (
                  <li key={ms.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-5 top-3 w-3.5 h-3.5 rounded-full ring-4 ${dotColor}`}
                    />
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono tabular-nums">
                          Step {index + 1} · Wk {ms.weekNumber}
                        </span>
                        <span className="capitalize">
                          {ms.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {ms.skillName}
                      </div>
                      {prereq && (
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                          After: {prereq.skillName}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Timeline Milestone Cards */}
          <section className="lg:col-span-8 space-y-4">
            {graph.milestones.map((ms) => (
              <article
                key={ms.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      {ms.monthLabel} · Week{' '}
                      <span className="font-mono tabular-nums">
                        {ms.weekNumber}
                      </span>{' '}
                      ·{' '}
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {ms.estimatedHours}h
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0B1528] dark:text-white mt-0.5">
                      {ms.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 self-start">
                    {(
                      [
                        { id: 'pending', label: 'Pending', icon: Circle },
                        { id: 'in_progress', label: 'Active', icon: Clock },
                        { id: 'completed', label: 'Done', icon: CheckCircle2 },
                      ] as const
                    ).map((st) => {
                      const active = ms.status === st.id;
                      const Icon = st.icon;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          disabled={updatingId === ms.id}
                          onClick={() => handleStatusChange(ms.id, st.id)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-white dark:bg-slate-900 text-[#0B1528] dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {ms.description}
                </p>

                <ExpandablePanel
                  title="Daily actionable checklist"
                  summary={`${ms.dailyTasks.length} tasks`}
                  defaultOpen={ms.status === 'in_progress'}
                >
                  <div className="space-y-2.5">
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {ms.dailyTasks.map((task, idx) => (
                        <li key={idx}>• {task}</li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-4 text-xs pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('learn')}
                        className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                      >
                        Matching resources
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('build')}
                        className="text-slate-600 dark:text-slate-300 font-semibold hover:underline"
                      >
                        Build project
                      </button>
                    </div>
                  </div>
                </ExpandablePanel>
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  );
};
