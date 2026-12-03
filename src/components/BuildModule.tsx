import React, { useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  FolderGit2,
  Plus,
  Square,
} from 'lucide-react';
import { api } from '../client/api.ts';
import { getCareerBlueprint } from '../shared/careerEngine.ts';
import type {
  CareerIntelligenceGraphPayload,
  DifficultyLevel,
  ProjectRecord,
} from '../shared/types.ts';
import {
  ExpandablePanel,
  SkillProgressBar,
} from './ui/VisualPrimitives.tsx';

interface BuildModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onToast: (msg: string) => void;
}

export const BuildModule: React.FC<BuildModuleProps> = ({
  graph,
  onGraphUpdate,
  onToast,
}) => {
  const blueprint = getCareerBlueprint(graph.primaryGoal?.slug ?? 'fullstack');
  const [showCreator, setShowCreator] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [skillsText, setSkillsText] = useState(
    graph.skillGaps[0]?.skillName ?? 'TypeScript, React',
  );
  const [milestonesText, setMilestonesText] = useState(
    'Design schema and state model\nImplement validated API or UI\nWrite tests and architecture README',
  );
  const [repoInputs, setRepoInputs] = useState<Record<string, string>>({});
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleStartTemplate = async (
    tpl: (typeof blueprint.starterProjects)[number],
  ) => {
    setBusyId(tpl.title);
    try {
      const res = await api.createProject({
        title: tpl.title,
        summary: tpl.summary,
        difficulty: tpl.difficulty,
        techStack: tpl.techStack,
        skillMappings: tpl.skillMappings,
        milestones: tpl.milestones,
      });
      onGraphUpdate(res.graph);
      onToast(`Started "${tpl.title}".`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to start project.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const mappedSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const msList = milestonesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (
      !title.trim() ||
      !summary.trim() ||
      mappedSkills.length === 0 ||
      msList.length === 0
    ) {
      onToast('Fill in project title, summary, skills, and milestones.');
      return;
    }

    setBusyId('create');
    try {
      const res = await api.createProject({
        title,
        summary,
        difficulty,
        techStack: mappedSkills,
        skillMappings: mappedSkills,
        milestones: msList,
      });
      onGraphUpdate(res.graph);
      setTitle('');
      setSummary('');
      setShowCreator(false);
      onToast('Custom project added.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to create project.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleMilestone = async (project: ProjectRecord, idx: number) => {
    const nextMilestones = project.milestones.map((m, i) =>
      i === idx ? { ...m, done: !m.done } : m,
    );
    setBusyId(project.id);
    try {
      const res = await api.updateProject(project.id, {
        milestones: nextMilestones,
      });
      onGraphUpdate(res.graph);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update milestone.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteProject = async (project: ProjectRecord) => {
    setBusyId(project.id);
    try {
      const res = await api.updateProject(project.id, {
        status: 'completed',
        repoUrl:
          repoInputs[project.id] !== undefined
            ? repoInputs[project.id]
            : project.repoUrl,
        submissionNotes: noteInputs[project.id] ?? '',
        milestones: project.milestones.map((m) => ({ ...m, done: true })),
      });
      onGraphUpdate(res.graph);
      onToast(
        res.aiNotice
          ? `Project completed (${res.aiNotice})`
          : 'Project completed — skills promoted to Project-Demonstrated Evidence.',
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to complete project.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const completedProjects = graph.projects.filter(
    (p) => p.status === 'completed',
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            4. Build & Showcase
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white mt-0.5">
            Portfolio Projects & Verified Proof
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreator((v) => !v)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showCreator ? 'Close Form' : 'New Custom Project'}</span>
        </button>
      </header>

      {showCreator && (
        <form
          onSubmit={handleCreateCustom}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4"
        >
          <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
            Create Portfolio Project
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prj-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Project title
              </label>
              <input
                id="prj-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Campus Transit Visualizer"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label
                htmlFor="prj-diff"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Difficulty
              </label>
              <select
                id="prj-diff"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as DifficultyLevel)
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div>
            <label
              htmlFor="prj-summary"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Architecture summary
            </label>
            <textarea
              id="prj-summary"
              required
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What it solves and what skills it proves..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prj-skills"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Mapped skills (comma-separated)
              </label>
              <input
                id="prj-skills"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label
                htmlFor="prj-ms"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Milestones (one per line)
              </label>
              <textarea
                id="prj-ms"
                rows={3}
                value={milestonesText}
                onChange={(e) => setMilestonesText(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busyId === 'create'}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl"
          >
            {busyId === 'create' ? 'Saving...' : 'Create Project'}
          </button>
        </form>
      )}

      {/* Recommended Project Ideas */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
            Starter Ideas for {blueprint.title}
          </h2>
          <span className="text-xs text-slate-500">Skill-gap mapped</span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {blueprint.starterProjects.map((tpl) => {
            const alreadyAdded = graph.projects.some(
              (p) => p.title.toLowerCase() === tpl.title.toLowerCase(),
            );
            return (
              <article
                key={tpl.title}
                className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400 capitalize">
                    {tpl.difficulty} · {tpl.skillMappings.join(', ')}
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0B1528] dark:text-white">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {tpl.summary}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={alreadyAdded || busyId === tpl.title}
                  onClick={() => handleStartTemplate(tpl)}
                  className="px-3.5 py-2 bg-[#0B1528] hover:bg-[#132240] dark:bg-slate-800 disabled:opacity-45 text-white text-xs font-semibold rounded-xl self-start whitespace-nowrap"
                >
                  {alreadyAdded
                    ? 'In Workspace'
                    : busyId === tpl.title
                      ? 'Adding...'
                      : 'Start Project'}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Active & Completed Projects */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
          Project Workspace
        </h2>

        {graph.projects.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-500">
            Start a recommended project above or create your own.
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-5">
            {graph.projects.map((proj) => {
              const doneCount = proj.milestones.filter((m) => m.done).length;
              return (
                <article
                  key={proj.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400 capitalize">
                        {proj.status.replace(/_/g, ' ')} · {proj.difficulty}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0B1528] dark:text-white mt-0.5">
                        {proj.title}
                      </h3>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {proj.skillMappings.join(', ')}
                      </div>
                    </div>

                    {proj.repoUrl && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>Repo</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {proj.summary}
                  </p>

                  <SkillProgressBar
                    label="Build Milestones"
                    value={doneCount}
                    max={Math.max(1, proj.milestones.length)}
                    meta={`${doneCount}/${proj.milestones.length}`}
                    tone={proj.status === 'completed' ? 'emerald' : 'royal'}
                  />

                  <ExpandablePanel
                    title="Checklist & submission"
                    defaultOpen={proj.status !== 'completed'}
                  >
                    <div className="space-y-4">
                      <ul className="space-y-1.5">
                        {proj.milestones.map((ms, idx) => (
                          <li key={idx}>
                            <button
                              type="button"
                              disabled={busyId === proj.id}
                              onClick={() => handleToggleMilestone(proj, idx)}
                              className="flex items-center gap-2 text-xs text-left text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                            >
                              {ms.done ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span
                                className={
                                  ms.done ? 'line-through text-slate-400' : ''
                                }
                              >
                                {ms.title}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>

                      {proj.status !== 'completed' ? (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                          <div>
                            <label
                              htmlFor={`repo-${proj.id}`}
                              className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
                            >
                              GitHub URL (optional)
                            </label>
                            <input
                              id={`repo-${proj.id}`}
                              type="url"
                              value={repoInputs[proj.id] ?? proj.repoUrl}
                              onChange={(e) =>
                                setRepoInputs((p) => ({
                                  ...p,
                                  [proj.id]: e.target.value,
                                }))
                              }
                              placeholder="https://github.com/username/project"
                              className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`notes-${proj.id}`}
                              className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
                            >
                              Reflection notes
                            </label>
                            <input
                              id={`notes-${proj.id}`}
                              type="text"
                              value={noteInputs[proj.id] ?? ''}
                              onChange={(e) =>
                                setNoteInputs((p) => ({
                                  ...p,
                                  [proj.id]: e.target.value,
                                }))
                              }
                              placeholder="What you built and tested..."
                              className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={busyId === proj.id}
                            onClick={() => handleCompleteProject(proj)}
                            className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl"
                          >
                            {busyId === proj.id
                              ? 'Reviewing...'
                              : 'Complete & Verify Skills'}
                          </button>
                        </div>
                      ) : (
                        proj.aiFeedback && (
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                            <div>
                              <strong>Strengths:</strong>{' '}
                              {proj.aiFeedback.strengths.join(' ')}
                            </div>
                            <div>
                              <strong>Next:</strong>{' '}
                              {proj.aiFeedback.improvements.join(' ')}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </ExpandablePanel>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Portfolio Showcase Banner */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs grid md:grid-cols-12 items-stretch">
        <div className="md:col-span-4 bg-[#0B1528] min-h-44">
          <img
            src="/src/assets/images/project_workspace_preview_1796275970477.jpg"
            alt="Student developer portfolio showcase"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-90"
          />
        </div>
        <div className="md:col-span-8 p-6 space-y-3">
          <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <FolderGit2 className="w-4 h-4" />
            <span>
              Automated Portfolio Showcase · {completedProjects.length} shipped
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-[#0B1528] dark:text-white">
            {graph.user.fullName}&apos;s Verified Proof-of-Work
          </h2>
          {completedProjects.length === 0 ? (
            <p className="text-xs text-slate-500">
              Complete any project above to publish verified skill proof.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {completedProjects.map((cp) => (
                <div
                  key={cp.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 text-xs"
                >
                  <div className="font-semibold text-slate-900 dark:text-white truncate">
                    {cp.title}
                  </div>
                  <div className="text-slate-500 mt-0.5 truncate">
                    {cp.skillMappings.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
