import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, HelpCircle } from 'lucide-react';
import { api } from '../client/api.ts';
import type {
  CareerIntelligenceGraphPayload,
  DifficultyLevel,
  LearningStatus,
} from '../shared/types.ts';
import {
  ExpandablePanel,
  InfoTooltip,
  SkillProgressBar,
} from './ui/VisualPrimitives.tsx';

interface LearnModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onToast: (msg: string) => void;
}

export const LearnModule: React.FC<LearnModuleProps> = ({
  graph,
  onGraphUpdate,
  onToast,
}) => {
  const [difficultyFilter, setDifficultyFilter] = useState<
    'all' | DifficultyLevel
  >('all');
  const [conceptInput, setConceptInput] = useState(
    graph.skillGaps[0]?.skillName ?? 'SQL & Data Modeling',
  );
  const [conceptLevel, setConceptLevel] = useState<DifficultyLevel>('beginner');
  const [explanation, setExplanation] = useState<{
    aiSource: 'gemini' | 'deterministic_fallback';
    aiNotice?: string;
    data: {
      concept: string;
      plainExplanation: string;
      mentalModel: string;
      commonPitfall: string;
      practiceExercise: string;
    };
  } | null>(null);
  const [explaining, setExplaining] = useState(false);

  const [quizSkill, setQuizSkill] = useState(
    graph.skillGaps[0]?.skillName ?? 'TypeScript',
  );
  const [quizDiff, setQuizDiff] = useState<DifficultyLevel>('beginner');
  const [quizData, setQuizData] = useState<{
    aiSource: 'gemini' | 'deterministic_fallback';
    aiNotice?: string;
    questions: {
      id: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
  } | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{
    passed: boolean;
    scorePct: number;
  } | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);

  const filteredResources = useMemo(() => {
    if (difficultyFilter === 'all') return graph.learningResources;
    return graph.learningResources.filter(
      (r) => r.difficulty === difficultyFilter,
    );
  }, [graph.learningResources, difficultyFilter]);

  const completedCount = graph.learningResources.filter(
    (r) => r.status === 'completed',
  ).length;

  const handleLearningStatus = async (id: string, status: LearningStatus) => {
    try {
      const next = await api.updateLearningStatus(id, status);
      onGraphUpdate(next);
      onToast('Learning progress updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update resource.');
    }
  };

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conceptInput.trim()) return;
    setExplaining(true);
    try {
      const res = await api.explainConcept(conceptInput, conceptLevel);
      setExplanation(res);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Unable to generate explanation.',
      );
    } finally {
      setExplaining(false);
    }
  };

  const handleStartQuiz = async () => {
    setQuizLoading(true);
    setQuizResult(null);
    setAnswers({});
    try {
      const res = await api.generateQuiz(quizSkill, quizDiff);
      setQuizData({
        aiSource: res.aiSource,
        aiNotice: res.aiNotice,
        questions: res.data.questions,
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!quizData) return;
    let correct = 0;
    for (const q of quizData.questions) {
      if (answers[q.id] === q.correctIndex) correct += 1;
    }
    try {
      const res = await api.submitQuiz(
        quizSkill,
        correct,
        quizData.questions.length,
      );
      setQuizResult({ passed: res.passed, scorePct: res.scorePct });
      onGraphUpdate(res.graph);
      onToast(
        res.passed
          ? `Passed (${res.scorePct}%) — ${quizSkill} verified.`
          : `Scored ${res.scorePct}% — review explanations and retry.`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to submit quiz.');
    }
  };

  const revisionResources = graph.learningResources.filter(
    (r) => r.status === 'needs_revision',
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            3. Learn & Upskill
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white mt-0.5">
            Targeted Learning & Skill Quizzes
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2">
            <SkillProgressBar
              label="Completed"
              value={completedCount}
              max={Math.max(1, graph.learningResources.length)}
              meta={`${completedCount}/${graph.learningResources.length}`}
              tone="emerald"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map(
              (lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyFilter(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize whitespace-nowrap transition-colors ${
                    difficultyFilter === lvl
                      ? 'bg-white dark:bg-slate-900 text-[#0B1528] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ),
            )}
          </div>
        </div>
      </header>

      {revisionResources.length > 0 && (
        <section className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl p-3.5 text-xs text-amber-900 dark:text-amber-100">
          <strong>Revision Queue: </strong>
          {revisionResources.map((r) => r.title).join(' · ')}
        </section>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Curated Educational Resources */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" />
              Curated Educational Resources
            </h2>
            <InfoTooltip
              label="Resource verification"
              text="Public documentation and courses mapped directly to your open career skill gaps."
            />
          </div>

          {filteredResources.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">
              No resources match this difficulty filter yet.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredResources.map((res) => (
                <article
                  key={res.id}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 capitalize">
                      <span>{res.provider}</span>
                      <span>·</span>
                      <span>{res.difficulty}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        {res.estimatedMinutes}m
                      </span>
                      <InfoTooltip
                        label={`Why ${res.title} is recommended`}
                        text={res.rationale}
                      />
                    </div>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-display text-sm font-bold text-[#0B1528] dark:text-white hover:text-blue-600 inline-flex items-center gap-1.5"
                    >
                      <span className="truncate">{res.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                      {res.skillName}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <label className="sr-only" htmlFor={`lr-status-${res.id}`}>
                      Progress status for {res.title}
                    </label>
                    <select
                      id={`lr-status-${res.id}`}
                      value={res.status}
                      onChange={(e) =>
                        handleLearningStatus(
                          res.id,
                          e.target.value as LearningStatus,
                        )
                      }
                      className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="needs_revision">Needs Revision</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right Stack: AI Concept Explainer + Quiz */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-600" />
              AI Concept Explainer
            </h2>

            <form onSubmit={handleExplain} className="space-y-3">
              <div>
                <label
                  htmlFor="concept-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Topic
                </label>
                <input
                  id="concept-input"
                  type="text"
                  value={conceptInput}
                  onChange={(e) => setConceptInput(e.target.value)}
                  placeholder="e.g., Parameterized SQL queries"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="concept-level" className="sr-only">
                  Explanation depth
                </label>
                <select
                  id="concept-level"
                  value={conceptLevel}
                  onChange={(e) =>
                    setConceptLevel(e.target.value as DifficultyLevel)
                  }
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                <button
                  type="submit"
                  disabled={explaining}
                  className="flex-1 py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl whitespace-nowrap"
                >
                  {explaining ? 'Explaining...' : 'Explain Concept'}
                </button>
              </div>
            </form>

            {explanation && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                {explanation.aiNotice && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    {explanation.aiNotice}
                  </p>
                )}
                <ul className="space-y-2 text-slate-700 dark:text-slate-300">
                  <li>
                    <strong className="text-[#0B1528] dark:text-white">
                      Core Idea:{' '}
                    </strong>
                    {explanation.data.plainExplanation}
                  </li>
                  <li>
                    <strong className="text-[#0B1528] dark:text-white">
                      Mental Model:{' '}
                    </strong>
                    {explanation.data.mentalModel}
                  </li>
                  <li>
                    <strong className="text-[#0B1528] dark:text-white">
                      Watch Out:{' '}
                    </strong>
                    {explanation.data.commonPitfall}
                  </li>
                </ul>
                <ExpandablePanel title="Quick practice exercise">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {explanation.data.practiceExercise}
                  </p>
                </ExpandablePanel>
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                Skill Verification Quiz
              </h2>
              <InfoTooltip
                label="Quiz verification rules"
                text="Passing upgrades a skill from Self-Reported to Assessment-Verified in your Career Graph."
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="quiz-skill" className="sr-only">
                Skill to test
              </label>
              <select
                id="quiz-skill"
                value={quizSkill}
                onChange={(e) => setQuizSkill(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {graph.skillGaps.map((g) => (
                  <option key={g.skillName} value={g.skillName}>
                    {g.skillName}
                  </option>
                ))}
              </select>
              <label htmlFor="quiz-diff" className="sr-only">
                Quiz difficulty
              </label>
              <select
                id="quiz-diff"
                value={quizDiff}
                onChange={(e) => setQuizDiff(e.target.value as DifficultyLevel)}
                className="px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <button
                type="button"
                disabled={quizLoading}
                onClick={handleStartQuiz}
                className="px-3.5 py-2 bg-[#0B1528] hover:bg-[#132240] dark:bg-slate-800 text-white text-xs font-semibold rounded-xl whitespace-nowrap"
              >
                {quizLoading ? 'Loading...' : 'Start Quiz'}
              </button>
            </div>

            {quizData && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <SkillProgressBar
                  label="Quiz Progress"
                  value={Object.keys(answers).length}
                  max={quizData.questions.length}
                  meta={`${Object.keys(answers).length}/${quizData.questions.length} answered`}
                />

                {quizData.questions.map((q, qIdx) => (
                  <fieldset key={q.id} className="space-y-2">
                    <legend className="text-xs font-semibold text-slate-900 dark:text-white">
                      {qIdx + 1}. {q.prompt}
                    </legend>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={`quiz-${q.id}`}
                            checked={answers[q.id] === oIdx}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className="mt-0.5 accent-blue-600"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                    {quizResult && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {q.explanation}
                      </p>
                    )}
                  </fieldset>
                ))}

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    disabled={
                      Object.keys(answers).length < quizData.questions.length
                    }
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl"
                  >
                    Submit & Verify Skill
                  </button>
                  {quizResult && (
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {quizResult.scorePct}% ·{' '}
                      {quizResult.passed ? 'Verified' : 'Retry'}
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
