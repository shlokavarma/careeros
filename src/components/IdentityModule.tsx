import React, { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Printer,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { api } from '../client/api.ts';
import type { CareerIntelligenceGraphPayload } from '../shared/types.ts';
import {
  CircularProgressRing,
  ExpandablePanel,
  InfoTooltip,
} from './ui/VisualPrimitives.tsx';

interface IdentityModuleProps {
  graph: CareerIntelligenceGraphPayload;
  onGraphUpdate: (graph: CareerIntelligenceGraphPayload) => void;
  onAccountDeleted: () => void;
  onToast: (msg: string) => void;
}

export const IdentityModule: React.FC<IdentityModuleProps> = ({
  graph,
  onGraphUpdate,
  onAccountDeleted,
  onToast,
}) => {
  const [targetRole, setTargetRole] = useState(
    graph.resume?.targetRole ??
      `${graph.primaryGoal?.title ?? 'Full Stack Software Engineering'} Intern`,
  );
  const [summaryBio, setSummaryBio] = useState(
    graph.resume?.summaryBio ?? graph.profile.bio ?? '',
  );
  const [linkedinHeadline, setLinkedinHeadline] = useState(
    graph.profile.linkedinHeadline ?? '',
  );
  const [githubUsername, setGithubUsername] = useState(
    graph.profile.githubUsername ?? '',
  );
  const [university, setUniversity] = useState(graph.profile.university ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (graph.resume) {
      setTargetRole(graph.resume.targetRole);
      setSummaryBio(graph.resume.summaryBio);
    }
  }, [graph.resume?.updatedAt]);

  const handleGenerateFromEvidence = async () => {
    setSaving(true);
    try {
      const next = await api.generateResume(targetRole);
      onGraphUpdate(next);
      onToast(
        'Generated evidence-grounded resume strictly from verified work.',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to generate resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let next = await api.updateProfile({
        university,
        githubUsername,
        linkedinHeadline,
        bio: summaryBio,
      });
      if (graph.resume) {
        next = await api.updateResume({
          title: `${graph.user.fullName} — ${targetRole}`,
          targetRole,
          summaryBio,
          sections: graph.resume.sections,
        });
      }
      onGraphUpdate(next);
      onToast('Professional identity & ATS audit updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save identity.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = async () => {
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pathly-career-data.json';
      a.click();
      URL.revokeObjectURL(url);
      onToast('Exported your career data archive.');
    } catch {
      onToast('Unable to export user data.');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await api.deleteAccount();
      onAccountDeleted();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete account.');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            6. Professional Identity
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1528] dark:text-white mt-0.5">
            Evidence-Grounded Resume & ATS Audit
          </h1>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            disabled={saving}
            onClick={handleGenerateFromEvidence}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl whitespace-nowrap"
          >
            Sync Resume from Evidence
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Save PDF</span>
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Profile Controls */}
        <form
          onSubmit={handleSaveIdentity}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 no-print"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
              Profile & Resume Tailoring
            </h2>
            <InfoTooltip
              label="Evidence grounding guarantee"
              text="Only verified projects, quizzes, and real academic details appear in your generated resume."
            />
          </div>

          <div>
            <label
              htmlFor="id-role"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Target role
            </label>
            <input
              id="id-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label
              htmlFor="id-bio"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Summary bio
            </label>
            <textarea
              id="id-bio"
              rows={3}
              value={summaryBio}
              onChange={(e) => setSummaryBio(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label
              htmlFor="id-li"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              LinkedIn headline
            </label>
            <input
              id="id-li"
              type="text"
              value={linkedinHeadline}
              onChange={(e) => setLinkedinHeadline(e.target.value)}
              placeholder="1st-Year CS Student | TypeScript, React & SQL Builder"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="id-univ"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                University
              </label>
              <input
                id="id-univ"
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label
                htmlFor="id-gh"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                GitHub handle
              </label>
              <input
                id="id-gh"
                type="text"
                value={githubUsername}
                onChange={(e) => setGithubUsername(e.target.value)}
                placeholder="username"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 bg-[#0B1528] hover:bg-[#132240] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs font-semibold rounded-xl"
          >
            {saving ? 'Saving...' : 'Save & Re-Audit ATS'}
          </button>

          <ExpandablePanel title="Data export & account privacy">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Data (JSON)</span>
              </button>
              {!graph.user.isDemo && (
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-3 py-1.5 text-xs border border-red-300 dark:border-red-900 text-red-700 dark:text-red-300 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Account</span>
                </button>
              )}
            </div>
          </ExpandablePanel>
        </form>

        {/* ATS Score & Printable Resume Sheet */}
        <section className="lg:col-span-7 space-y-5">
          {graph.resume ? (
            <>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 no-print">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <CircularProgressRing
                    value={graph.resume.atsAudit.keywordCoveragePct}
                    size={84}
                    strokeWidth={8}
                    label="ATS Role Alignment"
                    sublabel={`${graph.resume.atsAudit.matchedKeywords.length} matched keywords`}
                    tone={
                      graph.resume.atsAudit.keywordCoveragePct >= 70
                        ? 'emerald'
                        : 'royal'
                    }
                  />

                  <div className="text-xs space-y-1 flex-1">
                    <div>
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        Matched:{' '}
                      </strong>
                      <span className="text-slate-600 dark:text-slate-300">
                        {graph.resume.atsAudit.matchedKeywords.join(', ') ||
                          'None yet'}
                      </span>
                    </div>
                    <div>
                      <strong className="text-amber-700 dark:text-amber-400">
                        Missing:{' '}
                      </strong>
                      <span className="text-slate-600 dark:text-slate-300">
                        {graph.resume.atsAudit.missingKeywords.join(', ') ||
                          'None'}
                      </span>
                    </div>
                  </div>
                </div>

                {graph.resume.atsAudit.groundingWarnings.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {graph.resume.atsAudit.groundingWarnings.join(' ')}
                    </span>
                  </div>
                )}

                <ExpandablePanel title="ATS calculation formula">
                  <p className="text-xs text-slate-500">
                    {graph.resume.atsAudit.formulaNote}
                  </p>
                </ExpandablePanel>
              </div>

              {/* Printable ATS Resume Sheet */}
              <article className="bg-white text-slate-900 border border-slate-200 rounded-2xl p-8 space-y-5 shadow-xs">
                <div className="border-b border-slate-200 pb-4">
                  <h2 className="font-display text-xl font-bold text-[#0B1528]">
                    {graph.user.fullName}
                  </h2>
                  <div className="text-xs text-slate-600 mt-1">
                    {graph.user.email}
                    {githubUsername ? ` · github.com/${githubUsername}` : ''}
                    {university ? ` · ${university}` : ''}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-1">
                    Summary
                  </h3>
                  <p className="text-xs text-slate-800 leading-relaxed">
                    {graph.resume.summaryBio}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
                    Education
                  </h3>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{graph.resume.sections.education.institution}</span>
                    <span className="font-mono tabular-nums">
                      Expected {graph.resume.sections.education.graduationYear}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700">
                    {graph.resume.sections.education.degree}
                  </div>
                  {graph.resume.sections.education.relevantCoursework.length >
                    0 && (
                    <div className="text-xs text-slate-600 mt-1">
                      Coursework:{' '}
                      {graph.resume.sections.education.relevantCoursework.join(
                        ', ',
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-2">
                    Verified Projects
                  </h3>
                  {graph.resume.sections.experienceAndProjects.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Complete a project in Build & Showcase to populate
                      grounded entries.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {graph.resume.sections.experienceAndProjects.map(
                        (item, idx) => (
                          <div key={idx}>
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span>{item.title}</span>
                              <span className="text-slate-500 font-normal">
                                {item.context}
                              </span>
                            </div>
                            <ul className="mt-1 space-y-1 text-xs text-slate-700">
                              {item.bullets.map((b, bIdx) => (
                                <li key={bIdx}>• {b}</li>
                              ))}
                            </ul>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
                    Verified Technical Skills
                  </h3>
                  <div className="space-y-1 text-xs text-slate-700">
                    <div>
                      <strong>Project-Demonstrated:</strong>{' '}
                      {graph.resume.sections.skillsByEvidence.demonstrated.join(
                        ', ',
                      ) || 'None yet'}
                    </div>
                    <div>
                      <strong>Assessment-Verified:</strong>{' '}
                      {graph.resume.sections.skillsByEvidence.assessed.join(
                        ', ',
                      ) || 'None yet'}
                    </div>
                    <div>
                      <strong>In Progress:</strong>{' '}
                      {graph.resume.sections.skillsByEvidence.selfReported.join(
                        ', ',
                      ) || 'None'}
                    </div>
                  </div>
                </div>
              </article>
            </>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <FileText className="w-6 h-6 text-blue-600 mx-auto" />
              <h2 className="font-display text-base font-bold text-[#0B1528] dark:text-white">
                No resume assembled yet
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click Sync Resume from Evidence above to build an ATS resume from
                verified work.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
