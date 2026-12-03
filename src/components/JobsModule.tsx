import React, { useState } from 'react';
import { Briefcase, MessageSquare, Send } from 'lucide-react';
import { api } from '../client/api.ts';
import type {
  CareerIntelligenceGraphPayload,
  JobApplicationStatus,
} from '../shared/types.ts';
import {
  ExpandablePanel,
  InfoTooltip,
  SkillProgressBar,
} from './ui/VisualPrimitives.tsx';

interface JobsModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onToast: (msg: string) => void;
}

export const JobsModule: React.FC<JobsModuleProps> = ({
  graph,
  onGraphUpdate,
  onToast,
}) => {
  const [roleTitle, setRoleTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const [interviewRole, setInterviewRole] = useState(
    graph.jobApplications[0]?.roleTitle ??
      `${graph.primaryGoal?.title ?? 'Software Engineering'} Intern`,
  );
  const [interviewMode, setInterviewMode] = useState<
    'technical' | 'behavioral' | 'mixed'
  >('mixed');
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [interviewBusy, setInterviewBusy] = useState(false);

  const handleAnalyzeJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const res = await api.analyzeJob({
        roleTitle,
        company,
        location: 'Hybrid / Remote',
        jobDescription,
      });
      onGraphUpdate(res.graph);
      setRoleTitle('');
      setCompany('');
      setJobDescription('');
      onToast('Role analyzed with skill match and 3-week prep plan.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to analyze role.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStatusChange = async (id: string, status: JobApplicationStatus) => {
    try {
      const next = await api.updateJobStatus(id, status);
      onGraphUpdate(next);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleStartInterview = async (jobId?: string, titleOverride?: string) => {
    setInterviewBusy(true);
    try {
      const res = await api.startInterview({
        jobId,
        roleTitle: titleOverride ?? interviewRole,
        mode: interviewMode,
      });
      onGraphUpdate(res.graph);
      onToast(
        res.aiNotice
          ? `Mock interview ready (${res.aiNotice})`
          : 'Mock interview session started.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to start interview.');
    } finally {
      setInterviewBusy(false);
    }
  };

  const handleSubmitAnswer = async (sessionId: string, questionId: string) => {
    const answer = answerDrafts[questionId]?.trim() ?? '';
    if (answer.length < 10) {
      onToast('Write at least 10 characters for rubric feedback.');
      return;
    }
    setInterviewBusy(true);
    try {
      const res = await api.answerInterview(sessionId, questionId, answer);
      onGraphUpdate(res.graph);
      setAnswerDrafts((p) => ({ ...p, [questionId]: '' }));
      onToast('Interview feedback recorded.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to evaluate answer.');
    } finally {
      setInterviewBusy(false);
    }
  };

  const activeInterview = graph.interviews[0] ?? null;
  const answeredCount = activeInterview
    ? activeInterview.questions.filter((q) => Boolean(q.userAnswer)).length
    : 0;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
          7. Internships & Jobs
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white mt-0.5">
          Role Fit Analysis & Mock Interviews
        </h1>
      </header>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Role Analyzer + Tracked Roles */}
        <div className="lg:col-span-6 space-y-5">
          <form
            onSubmit={handleAnalyzeJob}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-blue-600" />
              Analyze Internship or Job
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="job-role"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Role title
                </label>
                <input
                  id="job-role"
                  required
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="Backend Engineering Intern"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="job-company"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Company
                </label>
                <input
                  id="job-company"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Acme Labs"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="job-desc"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Requirements / description
              </label>
              <textarea
                id="job-desc"
                required
                rows={3}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste qualifications (e.g., TypeScript, React, SQL, REST APIs)..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl"
            >
              {analyzing ? 'Analyzing...' : 'Analyze Role & Prep Plan'}
            </button>
          </form>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
              Tracked Roles
            </h2>

            {graph.jobApplications.length === 0 ? (
              <p className="text-xs text-slate-500">
                Paste any role above to inspect matched vs missing skills.
              </p>
            ) : (
              <div className="space-y-4">
                {graph.jobApplications.map((job) => {
                  const totalReq = Math.max(
                    1,
                    job.matchAnalysis.matchedSkills.length +
                      job.matchAnalysis.partialSkills.length +
                      job.matchAnalysis.missingSkills.length,
                  );
                  return (
                    <article
                      key={job.id}
                      className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <span>{job.company}</span>
                            <span>·</span>
                            <span>{job.location}</span>
                            <InfoTooltip
                              label={`Fit transparency for ${job.roleTitle}`}
                              text={job.matchAnalysis.transparencyNote}
                            />
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#0B1528] dark:text-white mt-0.5">
                            {job.roleTitle}
                          </h3>
                        </div>

                        <label htmlFor={`job-st-${job.id}`} className="sr-only">
                          Application status for {job.roleTitle}
                        </label>
                        <select
                          id={`job-st-${job.id}`}
                          value={job.status}
                          onChange={(e) =>
                            handleStatusChange(
                              job.id,
                              e.target.value as JobApplicationStatus,
                            )
                          }
                          className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 self-start"
                        >
                          <option value="exploring">Exploring</option>
                          <option value="preparing">Preparing</option>
                          <option value="applied">Applied</option>
                          <option value="interviewing">Interviewing</option>
                          <option value="offer">Offer</option>
                        </select>
                      </div>

                      <SkillProgressBar
                        label="Verified Skill Match"
                        value={job.matchAnalysis.matchedSkills.length}
                        max={totalReq}
                        meta={`${job.matchAnalysis.matchedSkills.length}/${totalReq} verified`}
                        tone={
                          job.matchAnalysis.missingSkills.length === 0
                            ? 'emerald'
                            : 'royal'
                        }
                      />

                      <ExpandablePanel
                        title="Skill breakdown & 3-week prep"
                        summary={`${job.matchAnalysis.missingSkills.length} gaps`}
                      >
                        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                          <div>
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              Verified:{' '}
                            </strong>
                            {job.matchAnalysis.matchedSkills.join(', ') || 'None'}
                          </div>
                          <div>
                            <strong className="text-blue-700 dark:text-blue-400">
                              Partial:{' '}
                            </strong>
                            {job.matchAnalysis.partialSkills.join(', ') || 'None'}
                          </div>
                          <div>
                            <strong className="text-amber-700 dark:text-amber-400">
                              Missing:{' '}
                            </strong>
                            {job.matchAnalysis.missingSkills.join(', ') || 'None'}
                          </div>
                          <div className="pt-1 space-y-1 text-slate-500">
                            {job.prepSchedule.map((item, i) => (
                              <div key={i}>
                                <span className="font-mono">{item.week}:</span>{' '}
                                {item.focus} — {item.action}
                              </div>
                            ))}
                          </div>
                        </div>
                      </ExpandablePanel>

                      <button
                        type="button"
                        disabled={interviewBusy}
                        onClick={() => handleStartInterview(job.id, job.roleTitle)}
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Practice Mock Interview
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: AI Mock Interview Studio */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              AI Mock Interview Studio
            </h2>
            <InfoTooltip
              label="Rubric interview scoring"
              text="Evaluates your technical and behavioral answers with concrete feedback and improvement frameworks."
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="int-role" className="sr-only">
              Interview target role
            </label>
            <input
              id="int-role"
              type="text"
              value={interviewRole}
              onChange={(e) => setInterviewRole(e.target.value)}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <label htmlFor="int-mode" className="sr-only">
              Interview mode
            </label>
            <select
              id="int-mode"
              value={interviewMode}
              onChange={(e) =>
                setInterviewMode(
                  e.target.value as 'technical' | 'behavioral' | 'mixed',
                )
              }
              className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="mixed">Mixed</option>
              <option value="technical">Technical</option>
              <option value="behavioral">Behavioral</option>
            </select>
            <button
              type="button"
              disabled={interviewBusy}
              onClick={() => handleStartInterview()}
              className="px-4 py-2 bg-[#0B1528] hover:bg-[#132240] dark:bg-blue-600 text-white text-xs font-semibold rounded-xl whitespace-nowrap"
            >
              {interviewBusy ? 'Starting...' : 'New Session'}
            </button>
          </div>

          {activeInterview ? (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <SkillProgressBar
                label={`${activeInterview.roleTitle} (${activeInterview.mode})`}
                value={answeredCount}
                max={Math.max(1, activeInterview.questions.length)}
                meta={`${answeredCount}/${activeInterview.questions.length} answered`}
                tone="emerald"
              />

              {activeInterview.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3"
                >
                  <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400 capitalize">
                    Q{idx + 1} · {q.type} · {q.competency}
                  </div>
                  <p className="text-sm font-medium text-[#0B1528] dark:text-white">
                    {q.question}
                  </p>

                  {q.userAnswer ? (
                    <div className="space-y-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-slate-600 dark:text-slate-300">
                        <strong>Your Response:</strong> {q.userAnswer}
                      </div>
                      {q.feedback && (
                        <ExpandablePanel
                          title={`Rubric feedback (${q.feedback.rubricLevel})`}
                          defaultOpen
                        >
                          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                            <div>
                              <strong>Strengths:</strong>{' '}
                              {q.feedback.strengths.join(' ')}
                            </div>
                            <div>
                              <strong>Next Step:</strong>{' '}
                              {q.feedback.gaps.join(' ')}
                            </div>
                            <div>
                              <strong>Framework:</strong>{' '}
                              {q.feedback.improvedFramework}
                            </div>
                          </div>
                        </ExpandablePanel>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label htmlFor={`ans-${q.id}`} className="sr-only">
                        Your answer to question {idx + 1}
                      </label>
                      <textarea
                        id={`ans-${q.id}`}
                        rows={3}
                        value={answerDrafts[q.id] ?? ''}
                        onChange={(e) =>
                          setAnswerDrafts((p) => ({
                            ...p,
                            [q.id]: e.target.value,
                          }))
                        }
                        placeholder="Structured response (context, architecture/action, result)..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <button
                        type="button"
                        disabled={interviewBusy}
                        onClick={() =>
                          handleSubmitAnswer(activeInterview.id, q.id)
                        }
                        className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Answer</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {activeInterview.summaryFeedback && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                  <strong>Session Summary:</strong>{' '}
                  {activeInterview.summaryFeedback}
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-500">
              Click New Session above to start practicing.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
