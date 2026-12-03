import React, { useState } from 'react';
import { ArrowRight, Check, Compass, GitCompare } from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../client/api.ts';
import {
  CAREER_BLUEPRINTS,
  recommendCareers,
} from '../shared/careerEngine.ts';
import type {
  CareerIntelligenceGraphPayload,
  CareerRecommendation,
  WorkspaceTab,
} from '../shared/types.ts';
import {
  ExpandablePanel,
  InfoTooltip,
  SkillProgressBar,
} from './ui/VisualPrimitives.tsx';

interface DiscoverModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onNavigate: (tab: WorkspaceTab) => void;
  onToast: (msg: string) => void;
}

const INTEREST_OPTIONS = [
  'web apps',
  'product design',
  'databases',
  'machine learning',
  'ai',
  'cloud',
  'cybersecurity',
  'data science',
  'hackathons',
  'linux',
];

const QUICK_SKILLS = [
  'TypeScript',
  'React',
  'Python',
  'SQL & Data Modeling',
  'Node.js & Express',
  'Linux & Networking',
  'Security Fundamentals',
  'Automated Testing',
];

export const DiscoverModule: React.FC<DiscoverModuleProps> = ({
  graph,
  onGraphUpdate,
  onNavigate,
  onToast,
}) => {
  const [interests, setInterests] = useState<string[]>(
    graph.profile.interests.length > 0
      ? graph.profile.interests
      : ['web apps', 'product design'],
  );
  const [aptitude, setAptitude] = useState<
    'systems' | 'product' | 'data' | 'security'
  >('product');
  const [weeklyHours, setWeeklyHours] = useState<number>(
    graph.profile.weeklyHours || 10,
  );
  const [academicYear, setAcademicYear] = useState<string>(
    graph.profile.academicYear || '1st Year Undergraduate',
  );
  const [skillRatings, setSkillRatings] = useState<Record<string, number>>(
    () => {
      const map: Record<string, number> = {};
      for (const sk of graph.skills) {
        map[sk.name] = sk.currentLevel;
      }
      return map;
    },
  );

  const [recommendations, setRecommendations] = useState<
    CareerRecommendation[]
  >(() =>
    recommendCareers({
      interests:
        graph.profile.interests.length > 0
          ? graph.profile.interests
          : ['web apps', 'product design'],
      aptitudePreference: 'product',
      currentSkills: graph.skills.map((s) => ({
        name: s.name,
        level: s.currentLevel,
      })),
      weeklyHours: graph.profile.weeklyHours || 10,
    }),
  );
  const [compareSlugs, setCompareSlugs] = useState<[string, string]>([
    'fullstack',
    'applied_ml',
  ]);
  const [submitting, setSubmitting] = useState(false);

  const toggleInterest = (tag: string) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleRunAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (interests.length === 0) {
      onToast('Select at least one interest area.');
      return;
    }
    setSubmitting(true);
    try {
      const currentSkills = Object.entries(skillRatings)
        .filter(([, lvl]) => lvl > 0)
        .map(([name, level]) => ({ name, level }));
      const res = await api.submitDiscovery({
        interests,
        aptitudePreference: aptitude,
        currentSkills,
        weeklyHours,
        academicYear,
      });
      setRecommendations(res.recommendations);
      onGraphUpdate(res.graph);
      onToast('Career recommendations updated.');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to save assessment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectGoal = async (slug: string) => {
    setSubmitting(true);
    try {
      const next = await api.selectGoal(slug, weeklyHours);
      onGraphUpdate(next);
      onToast('Primary career goal updated.');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to update career goal.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const compareA =
    CAREER_BLUEPRINTS.find((b) => b.slug === compareSlugs[0]) ??
    CAREER_BLUEPRINTS[0];
  const compareB =
    CAREER_BLUEPRINTS.find((b) => b.slug === compareSlugs[1]) ??
    CAREER_BLUEPRINTS[1];

  const skillGapChartData = graph.skillGaps.map((g) => ({
    skill: g.skillName.split(' ')[0],
    current: g.currentLevel,
    required: g.requiredLevel,
  }));

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            1. Discover
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white mt-0.5">
            Career Direction & Skill-Gap Analysis
          </h1>
        </div>
        {graph.primaryGoal && (
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto"
          >
            <span>Open {graph.primaryGoal.title} Roadmap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </header>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Compact Assessment Form */}
        <form
          onSubmit={handleRunAssessment}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-600" />
              Career Assessment
            </h2>
            <InfoTooltip
              label="How career matching works"
              text="Matches your selected interests, problem-solving style, and skill levels transparently without opaque percentage claims."
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="disc-year"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Academic standing
              </label>
              <select
                id="disc-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="1st Year Undergraduate">1st Year Undergraduate</option>
                <option value="2nd Year Undergraduate">2nd Year Undergraduate</option>
                <option value="3rd Year Undergraduate">3rd Year Undergraduate</option>
                <option value="Final Year / New Grad">Final Year / New Grad</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="disc-hours"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Pace ({weeklyHours} hrs/wk)
              </label>
              <input
                id="disc-hours"
                type="range"
                min={4}
                max={30}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Interests
            </span>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((tag) => {
                const active = interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white font-medium'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Problem-solving focus
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'product', label: 'Product & UI' },
                  { id: 'systems', label: 'Systems & Cloud' },
                  { id: 'data', label: 'Data & ML' },
                  { id: 'security', label: 'Cybersecurity' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAptitude(opt.id)}
                  className={`p-2.5 text-left text-xs rounded-xl border transition-colors ${
                    aptitude === opt.id
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 font-semibold'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <ExpandablePanel
            title="Self-assessed skill baseline"
            summary={`${Object.values(skillRatings).filter((v) => v > 0).length} rated`}
          >
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {QUICK_SKILLS.map((sk) => (
                <div
                  key={sk}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <label
                    htmlFor={`skill-${sk}`}
                    className="text-slate-700 dark:text-slate-300 truncate"
                  >
                    {sk}
                  </label>
                  <select
                    id={`skill-${sk}`}
                    value={skillRatings[sk] ?? 0}
                    onChange={(e) =>
                      setSkillRatings((prev) => ({
                        ...prev,
                        [sk]: Number(e.target.value),
                      }))
                    }
                    className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
                  >
                    <option value={0}>0 · None</option>
                    <option value={1}>1 · Intro</option>
                    <option value={2}>2 · Basic</option>
                    <option value={3}>3 · Applied</option>
                    <option value={4}>4 · Strong</option>
                  </select>
                </div>
              ))}
            </div>
          </ExpandablePanel>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors"
          >
            {submitting ? 'Updating...' : 'Update Career Matches'}
          </button>
        </form>

        {/* Visual Career Matches & Skill Comparison */}
        <section className="lg:col-span-7 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
                Recommended Career Paths
              </h2>
              <span className="text-xs text-slate-500">
                {recommendations.length} paths ranked
              </span>
            </div>

            <div className="space-y-3">
              {recommendations.map((rec) => {
                const isPrimary = graph.primaryGoal?.slug === rec.slug;
                const totalSkills =
                  rec.matchedSkills.length + rec.missingSkills.length;
                return (
                  <article
                    key={rec.slug}
                    className={`p-4 rounded-xl border transition-colors space-y-3 ${
                      isPrimary
                        ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                          {rec.fitTier} ·{' '}
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            ~{rec.estimatedWeeksAtCurrentPace} wks
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#0B1528] dark:text-white mt-0.5">
                          {rec.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSelectGoal(rec.slug)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                          isPrimary
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#0B1528] hover:bg-[#132240] dark:bg-slate-800 dark:hover:bg-slate-700 text-white'
                        }`}
                      >
                        {isPrimary && <Check className="w-3.5 h-3.5" />}
                        <span>
                          {isPrimary ? 'Active Goal' : 'Select Path'}
                        </span>
                      </button>
                    </div>

                    <SkillProgressBar
                      label="Current Skill Coverage"
                      value={rec.matchedSkills.length}
                      max={Math.max(1, totalSkills)}
                      meta={`${rec.matchedSkills.length}/${totalSkills} competencies`}
                      tone={isPrimary ? 'emerald' : 'royal'}
                    />

                    <ExpandablePanel
                      title="Why this fits & skill gaps"
                      summary={`${rec.missingSkills.length} gaps`}
                    >
                      <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                        <ul className="space-y-1">
                          {rec.reasoning.map((reason, idx) => (
                            <li key={idx}>• {reason}</li>
                          ))}
                        </ul>
                        <div className="text-[11px] text-slate-500">
                          Matched: {rec.matchedSkills.join(', ') || 'Foundations'}{' '}
                          · Gaps: {rec.missingSkills.join(', ') || 'None'}
                        </div>
                      </div>
                    </ExpandablePanel>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Visual Skill Comparison Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
                Skill Gap Comparison ({graph.primaryGoal?.title ?? 'Full Stack'})
              </h2>
              <InfoTooltip
                label="Skill comparison chart info"
                text="Compares your verified/current level (blue) against target internship proficiency (slate)."
              />
            </div>

            <div
              className="h-44 w-full"
              role="img"
              aria-label="Bar chart comparing current skill levels against target role requirements"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={skillGapChartData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <XAxis
                    dataKey="skill"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 5]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="current"
                    name="Current"
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="required"
                    name="Target"
                    fill="#cbd5e1"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              {graph.skillGaps.map((gap) => (
                <SkillProgressBar
                  key={gap.skillName}
                  label={gap.skillName}
                  value={gap.currentLevel}
                  max={gap.requiredLevel}
                  meta={`${gap.currentLevel}/${gap.requiredLevel} · ${gap.evidenceType.replace(/_/g, ' ')}`}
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
          </div>
        </section>
      </div>

      {/* Career Comparison Tool */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-blue-600" />
            Compare Career Tracks
          </h2>
          <div className="flex items-center gap-2">
            <label htmlFor="cmp-a" className="sr-only">
              First career track
            </label>
            <select
              id="cmp-a"
              value={compareSlugs[0]}
              onChange={(e) =>
                setCompareSlugs([e.target.value, compareSlugs[1]])
              }
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {CAREER_BLUEPRINTS.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.title}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-400">vs</span>
            <label htmlFor="cmp-b" className="sr-only">
              Second career track
            </label>
            <select
              id="cmp-b"
              value={compareSlugs[1]}
              onChange={(e) =>
                setCompareSlugs([compareSlugs[0], e.target.value])
              }
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {CAREER_BLUEPRINTS.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4 pt-2">
          {[compareA, compareB].map((bp) => (
            <div
              key={bp.slug}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#0B1528] dark:text-white">
                  {bp.title}
                </h3>
                <span className="font-mono text-[11px] text-slate-500">
                  {bp.requiredSkills.length} skills
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {bp.description}
              </p>
              <ExpandablePanel
                title="Competencies & progression"
                summary={`${bp.progressionStages.length} stages`}
              >
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">
                      Core Skills:{' '}
                    </strong>
                    {bp.requiredSkills
                      .map((s) => `${s.name} (Lvl ${s.targetLevel})`)
                      .join(' · ')}
                  </div>
                  <ul className="space-y-1">
                    {bp.progressionStages.map((stage) => (
                      <li key={stage}>• {stage}</li>
                    ))}
                  </ul>
                </div>
              </ExpandablePanel>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
