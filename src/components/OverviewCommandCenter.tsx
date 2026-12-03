import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  GitBranch,
  Layers,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../client/api.ts';
import { CAREER_BLUEPRINTS } from '../shared/careerEngine.ts';
import type {
  CareerIntelligenceGraphPayload,
  DigitalTwinSimulation,
  WorkspaceTab,
} from '../shared/types.ts';
import {
  CircularProgressRing,
  ExpandablePanel,
  InfoTooltip,
  SkillProgressBar,
} from './ui/VisualPrimitives.tsx';

interface OverviewCommandCenterProps {
  graph: CareerIntelligenceGraphPayload;
  onNavigate: (tab: WorkspaceTab) => void;
  onToast: (msg: string) => void;
}

export const OverviewCommandCenter: React.FC<OverviewCommandCenterProps> = ({
  graph,
  onNavigate,
  onToast,
}) => {
  const [twinSlug, setTwinSlug] = useState<string>(
    graph.primaryGoal?.slug === 'applied_ml' ? 'fullstack' : 'applied_ml',
  );
  const [twinSim, setTwinSim] = useState<DigitalTwinSimulation | null>(null);
  const [twinLoading, setTwinLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setTwinLoading(true);
    api
      .simulateDigitalTwin(twinSlug)
      .then((res) => {
        if (active) setTwinSim(res);
      })
      .catch(() => {
        if (active) onToast('Unable to load Career Digital Twin simulation.');
      })
      .finally(() => {
        if (active) setTwinLoading(false);
      });
    return () => {
      active = false;
    };
  }, [twinSlug, graph.skills.length, graph.projects.length]);

  const firstName = graph.user.fullName.split(' ')[0] || graph.user.fullName;
  const completedMilestones = graph.milestones.filter(
    (m) => m.status === 'completed',
  ).length;
  const milestonePct =
    graph.milestones.length > 0
      ? Math.round((completedMilestones / graph.milestones.length) * 100)
      : 0;

  const completedLearning = graph.learningResources.filter(
    (r) => r.status === 'completed',
  ).length;
  const learningPct =
    graph.learningResources.length > 0
      ? Math.round((completedLearning / graph.learningResources.length) * 100)
      : milestonePct;

  const completedProjects = graph.projects.filter(
    (p) => p.status === 'completed',
  ).length;
  const savedOpportunities = graph.opportunities.filter((o) => Boolean(o.saved));

  const upcomingMilestones = [...graph.milestones]
    .sort((a, b) => a.weekNumber - b.weekNumber)
    .filter((m) => m.status !== 'completed')
    .slice(0, 4);
  const displayMilestones =
    upcomingMilestones.length > 0
      ? upcomingMilestones
      : graph.milestones.slice(0, 4);

  const relevantOpportunities = (
    savedOpportunities.length > 0 ? savedOpportunities : graph.opportunities
  ).slice(0, 3);

  const workflowNodes: {
    step: string;
    title: string;
    metric: string;
    tab: WorkspaceTab;
  }[] = [
    {
      step: '01',
      title: 'Discover',
      metric: graph.primaryGoal?.title ?? 'Select path',
      tab: 'discover',
    },
    {
      step: '02',
      title: 'Roadmap',
      metric: `${completedMilestones}/${graph.milestones.length} done`,
      tab: 'roadmap',
    },
    {
      step: '03',
      title: 'Learn',
      metric: `${graph.readiness.evidenceBreakdown.assessmentVerified} quiz-verified`,
      tab: 'learn',
    },
    {
      step: '04',
      title: 'Build',
      metric: `${completedProjects} shipped`,
      tab: 'build',
    },
    {
      step: '05',
      title: 'Opportunities',
      metric: `${savedOpportunities.length} tracked`,
      tab: 'opportunities',
    },
    {
      step: '06',
      title: 'Identity',
      metric: graph.resume
        ? `${graph.resume.atsAudit.keywordCoveragePct}% ATS`
        : 'Resume draft',
      tab: 'identity',
    },
    {
      step: '07',
      title: 'Jobs & Prep',
      metric: `${graph.jobApplications.length} roles`,
      tab: 'jobs',
    },
    {
      step: '08',
      title: 'AI Agent',
      metric: `${graph.agentMessages.length} msgs`,
      tab: 'agent',
    },
  ];

  const chartData = graph.readiness.components.map((c) => ({
    name: c.label.split(' ')[0],
    fullName: c.label,
    score: c.scorePct,
    weight: c.weightPct,
  }));

  return (
    <div className="space-y-6">
      {/* Greeting Banner + Core Visual Rings */}
      <section className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 rounded-2xl bg-gradient-to-br from-[#0B1528] via-[#112240] to-blue-900 text-white p-6 shadow-md border border-slate-800 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-blue-200">
              <span>
                {graph.profile.academicYear} · {graph.profile.major}
              </span>
              <span className="font-mono tabular-nums">
                {graph.profile.weeklyHours}h / wk
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white text-balance">
              Welcome back, {firstName}
            </h1>
            <p className="text-sm text-blue-100/90 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-300 shrink-0" />
              <span>
                {graph.primaryGoal
                  ? `Targeting ${graph.primaryGoal.title}`
                  : 'Select your target career path in Discover'}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-xs">
            <div>
              <div className="text-blue-200">Verified</div>
              <div className="font-mono text-base font-bold tabular-nums text-white mt-0.5">
                {graph.readiness.evidenceBreakdown.projectDemonstrated +
                  graph.readiness.evidenceBreakdown.assessmentVerified}
              </div>
            </div>
            <div>
              <div className="text-blue-200">Milestones</div>
              <div className="font-mono text-base font-bold tabular-nums text-white mt-0.5">
                {completedMilestones}/{graph.milestones.length}
              </div>
            </div>
            <div>
              <div className="text-blue-200">Shipped</div>
              <div className="font-mono text-base font-bold tabular-nums text-white mt-0.5">
                {completedProjects}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Career Readiness
            </span>
            <InfoTooltip
              label="Readiness score formula info"
              text="Weighted score across verified skills, milestone completion, shipped projects, resume ATS coverage, and interview practice."
            />
          </div>
          <div className="py-2">
            <CircularProgressRing
              value={graph.readiness.overallScore}
              label={graph.readiness.readinessBand}
              sublabel={`${graph.readiness.overallScore}/100 overall`}
              tone="royal"
            />
          </div>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Learning & Roadmap
            </span>
            <InfoTooltip
              label="Learning progress info"
              text="Combines completed learning resources and active roadmap milestone progression."
            />
          </div>
          <div className="py-2">
            <CircularProgressRing
              value={
                graph.learningResources.length > 0 ? learningPct : milestonePct
              }
              label="Active Progress"
              sublabel={`${completedLearning}/${graph.learningResources.length} resources · ${milestonePct}% map`}
              tone="emerald"
            />
          </div>
        </div>
      </section>

      {/* Recommended Next Action + Skill Development Bars */}
      <section className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <Target className="w-4 h-4" />
                Recommended Next Action
              </span>
              <span className="font-mono tabular-nums text-slate-500">
                ~{graph.nextBestAction.estimatedMinutes}m
              </span>
            </div>

            <h2 className="font-display text-lg font-bold text-[#0B1528] dark:text-white text-balance">
              {graph.nextBestAction.title}
            </h2>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {graph.nextBestAction.reason}
            </p>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>Impact: {graph.nextBestAction.impact}</span>
              <InfoTooltip
                label="Next action impact details"
                text="Completing this step directly updates your readiness score and downstream resume/job alignment."
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate(graph.nextBestAction.targetTab)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>{graph.nextBestAction.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('agent')}
              className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              Ask AI Agent
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
                Skill Development Progress
              </h2>
              <InfoTooltip
                label="Skill evidence tiers"
                text="Green indicates target level met; Blue indicates active growth; Amber highlights top priority gaps."
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              View Skill Map
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
            {graph.skillGaps.slice(0, 6).map((gap) => (
              <SkillProgressBar
                key={gap.skillName}
                label={gap.skillName}
                value={gap.currentLevel}
                max={gap.requiredLevel}
                meta={`Lvl ${gap.currentLevel}/${gap.requiredLevel}`}
                tone={
                  gap.priority === 'met'
                    ? 'emerald'
                    : gap.priority === 'high'
                      ? 'amber'
                      : 'royal'
                }
              />
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              <strong className="text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                {graph.readiness.evidenceBreakdown.projectDemonstrated}
              </strong>{' '}
              Project-verified
            </span>
            <span>
              <strong className="text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                {graph.readiness.evidenceBreakdown.assessmentVerified}
              </strong>{' '}
              Quiz-verified
            </span>
            <span>
              <strong className="text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                {graph.readiness.evidenceBreakdown.selfReported}
              </strong>{' '}
              Self-reported
            </span>
          </div>
        </div>
      </section>

      {/* Upcoming Milestones Timeline & Relevant Opportunities */}
      <section className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
              Upcoming Milestones
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Full Roadmap
            </button>
          </div>

          {displayMilestones.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Generate a personalized roadmap to see weekly milestones here.
            </p>
          ) : (
            <ol className="space-y-3">
              {displayMilestones.map((ms) => (
                <li
                  key={ms.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800"
                >
                  <div className="mt-0.5 shrink-0">
                    {ms.status === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : ms.status === 'in_progress' ? (
                      <Clock className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-mono tabular-nums">
                        Week {ms.weekNumber} · {ms.skillName}
                      </span>
                      <span className="font-mono tabular-nums">
                        {ms.estimatedHours}h
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                      {ms.title}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-600" />
              Relevant Opportunities
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Browse All
            </button>
          </div>

          {relevantOpportunities.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Explore hackathons, fellowships, and research programs.
            </p>
          ) : (
            <div className="space-y-3">
              {relevantOpportunities.map((opp) => {
                const doneTasks =
                  opp.saved?.checklist.filter((c) => c.done).length ?? 0;
                const totalTasks = opp.saved?.checklist.length ?? 0;
                return (
                  <div
                    key={opp.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="capitalize">{opp.category}</span>
                      <span className="font-mono tabular-nums">
                        Due {opp.deadline}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {opp.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {opp.saved
                        ? `${opp.saved.applicationStatus} · ${doneTasks}/${totalTasks} prep tasks`
                        : `${opp.locationMode} · ${opp.skills.slice(0, 2).join(', ')}`}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Visual Charts: Readiness Breakdown + Career Digital Twin */}
      <section className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
                Explainable Career Readiness Breakdown
              </h2>
              <InfoTooltip
                label="Explainable Readiness chart info"
                text="Each bar reflects one weighted pillar out of 100%. Expand details below to inspect the exact calculation."
              />
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-blue-600 dark:text-blue-400">
              {graph.readiness.overallScore}%
            </span>
          </div>

          <div
            className="h-52 w-full"
            role="img"
            aria-label="Bar chart showing readiness percentage across the five Career Readiness pillars"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, 'Pillar Score']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ExpandablePanel
            title="Inspect pillar formulas & contributions"
            summary="5 deterministic weights"
          >
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {graph.readiness.components.map((comp) => (
                <div key={comp.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {comp.label} ({comp.weightPct}%)
                    </span>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {comp.scorePct}% · +{comp.weightedContribution} pts
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {comp.explanation}
                  </p>
                </div>
              ))}
            </div>
          </ExpandablePanel>
        </div>

        {/* Career Digital Twin */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              Career Digital Twin
            </h2>
            <InfoTooltip
              label="Digital Twin info"
              text="Simulate switching to a different role using your verified skills before changing your roadmap."
            />
          </div>

          <div>
            <label
              htmlFor="digital-twin-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Simulate alternative path
            </label>
            <select
              id="digital-twin-select"
              value={twinSlug}
              onChange={(e) => setTwinSlug(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {CAREER_BLUEPRINTS.map((bp) => (
                <option key={bp.slug} value={bp.slug}>
                  {bp.title}
                </option>
              ))}
            </select>
          </div>

          {twinLoading ? (
            <div className="space-y-3 py-4" aria-busy="true">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4 animate-pulse" />
              <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            </div>
          ) : twinSim ? (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500">Carryover</div>
                  <div className="font-mono text-xl font-bold tabular-nums text-[#0B1528] dark:text-white mt-0.5">
                    {twinSim.projectedReadiness}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500">Bridge Time</div>
                  <div className="font-mono text-xl font-bold tabular-nums text-[#0B1528] dark:text-white mt-0.5">
                    {twinSim.estimatedAdditionalWeeks} wks
                  </div>
                </div>
              </div>

              <ExpandablePanel
                title="View transferable skills & gap delta"
                summary={`${twinSim.transferableSkills.length} match · ${twinSim.newSkillsNeeded.length} gaps`}
              >
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <p>{twinSim.tradeoffNote}</p>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">
                      Transferable:{' '}
                    </strong>
                    {twinSim.transferableSkills.join(' · ') || 'Foundations'}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">
                      New gaps:{' '}
                    </strong>
                    {twinSim.newSkillsNeeded.map((g) => g.skillName).join(' · ') ||
                      'None'}
                  </div>
                </div>
              </ExpandablePanel>
            </div>
          ) : null}
        </div>
      </section>

      {/* Connected 8-Step Career Workflow Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-blue-600" />
            Connected Career Workflow
          </h2>
          <span className="text-xs text-slate-500">Select any stage</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {workflowNodes.map((node) => (
            <button
              key={node.step}
              type="button"
              onClick={() => onNavigate(node.tab)}
              className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 tabular-nums">
                {node.step}
              </div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                {node.title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                {node.metric}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
