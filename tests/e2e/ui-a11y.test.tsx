// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App.tsx';
import { setAuthToken } from '../../src/client/api.ts';
import {
  buildDeterministicRoadmapMilestones,
  calculateCareerReadiness,
  calculateSkillGaps,
  computeNextBestAction,
} from '../../src/shared/careerEngine.ts';
import type { CareerIntelligenceGraphPayload } from '../../src/shared/types.ts';

function buildFixtureGraph(): CareerIntelligenceGraphPayload {
  const now = new Date().toISOString();
  const profile = {
    userId: 'demo_u1',
    academicYear: '1st Year Undergraduate',
    major: 'Computer Science',
    university: 'Pacific State University (Demo)',
    weeklyHours: 12,
    bio: 'First-year CS student building accessible web tools.',
    linkedinHeadline: '1st-Year CS Student',
    githubUsername: 'maya-lin-demo',
    interests: ['web apps', 'databases'],
    strengths: ['Debugging'],
    avatarUrl: '/src/assets/images/student_avatar_maya_1796275969873.jpg',
    onboardingCompleted: true,
    updatedAt: now,
  };
  const primaryGoal = {
    id: 'gol_1',
    userId: 'demo_u1',
    slug: 'fullstack',
    title: 'Full Stack Software Engineering',
    isPrimary: true,
    rationale: ['Matches product design preference'],
    targetTimelineWeeks: 12,
    createdAt: now,
  };
  const skills = [
    {
      id: 'sk_1',
      userId: 'demo_u1',
      name: 'TypeScript',
      category: 'Language',
      targetLevel: 4,
      currentLevel: 3,
      evidenceType: 'project_demonstrated' as const,
      verifiedCount: 1,
      updatedAt: now,
    },
    {
      id: 'sk_2',
      userId: 'demo_u1',
      name: 'SQL & Data Modeling',
      category: 'Database',
      targetLevel: 4,
      currentLevel: 2,
      evidenceType: 'assessment_verified' as const,
      verifiedCount: 1,
      updatedAt: now,
    },
  ];
  const plan = buildDeterministicRoadmapMilestones({
    goalSlug: 'fullstack',
    weeklyHours: 12,
    skills,
  });
  const milestones = plan.milestones.map((m, idx) => ({
    id: `ms_${idx}`,
    roadmapId: 'rmp_1',
    userId: 'demo_u1',
    weekNumber: m.weekNumber,
    monthLabel: m.monthLabel,
    title: m.title,
    description: m.description,
    skillName: m.skillName,
    prerequisiteId: idx > 0 ? `ms_${idx - 1}` : null,
    dailyTasks: m.dailyTasks,
    status: (idx === 0 ? 'completed' : 'in_progress') as 'completed' | 'in_progress',
    estimatedHours: m.estimatedHours,
    completedAt: idx === 0 ? now : null,
  }));
  const skillGaps = calculateSkillGaps('fullstack', skills);
  const readiness = calculateCareerReadiness({
    goalSlug: 'fullstack',
    skills,
    milestones,
    projects: [],
    projectEvidence: [],
    resume: null,
    interviews: [],
    profile,
  });
  const nextBestAction = computeNextBestAction({
    profile,
    primaryGoal,
    skillGaps,
    milestones,
    projects: [],
    opportunities: [],
    resume: null,
  });

  return {
    user: {
      id: 'demo_u1',
      email: 'maya.lin@demo.nextward.edu',
      fullName: 'Maya Lin',
      role: 'student',
      isDemo: true,
      createdAt: now,
    },
    profile,
    goals: [primaryGoal],
    primaryGoal,
    skills,
    skillGaps,
    readiness,
    nextBestAction,
    roadmap: {
      id: 'rmp_1',
      userId: 'demo_u1',
      goalId: 'gol_1',
      title: plan.title,
      weeklyHours: 12,
      totalWeeks: plan.totalWeeks,
      summary: plan.summary,
      generatedBy: 'demo_seed',
      createdAt: now,
      updatedAt: now,
    },
    milestones,
    learningResources: [
      {
        id: 'lr_1',
        userId: 'demo_u1',
        milestoneId: null,
        title: 'The TypeScript Handbook',
        provider: 'TypeScript Docs',
        url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
        difficulty: 'intermediate',
        resourceType: 'documentation',
        skillName: 'TypeScript',
        estimatedMinutes: 120,
        isVerifiedCurated: true,
        rationale: 'Core typing reference',
        status: 'in_progress',
        notes: '',
        completedAt: null,
      },
    ],
    projects: [],
    projectEvidence: [],
    opportunities: [
      {
        id: 'opp_1',
        title: 'Civic Tech Hackathon (Curated Sample)',
        organizer: 'Campus Innovation (Sample)',
        category: 'hackathon',
        deadline: '2026-12-20',
        eligibility: '1st year students',
        locationMode: 'Remote',
        description: 'Build campus accessibility apps.',
        skills: ['TypeScript'],
        url: 'https://developer.mozilla.org',
        listingType: 'curated_sample',
        saved: null,
      },
    ],
    resume: null,
    jobApplications: [],
    interviews: [],
    agentMessages: [
      {
        id: 'msg_1',
        userId: 'demo_u1',
        role: 'assistant',
        content: 'Welcome Maya! Ready to tackle your next milestone.',
        reasoning: ['TypeScript is project-verified'],
        proposedAction: null,
        actionStatus: 'none',
        aiSource: 'deterministic_fallback',
        createdAt: now,
      },
    ],
    achievements: [],
    notifications: [],
    timeline: [],
    assessments: [],
  };
}

describe('NEXTWARD UI End-to-End Journeys & WCAG Accessibility Audit', () => {
  beforeEach(() => {
    setAuthToken(null);
    const fixtureGraph = buildFixtureGraph();

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/auth/demo')) {
        return new Response(
          JSON.stringify({ token: 'demo_tok', user: fixtureGraph.user }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/auth/login')) {
        return new Response(
          JSON.stringify({ error: 'Incorrect email or password.' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/graph')) {
        return new Response(JSON.stringify(fixtureGraph), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/discover/digital-twin')) {
        return new Response(
          JSON.stringify({
            targetSlug: 'applied_ml',
            targetTitle: 'Applied Machine Learning Engineering',
            transferableSkills: ['SQL & Data Modeling'],
            newSkillsNeeded: [],
            projectedReadiness: 20,
            estimatedAdditionalWeeks: 6,
            tradeoffNote: 'Transition simulation note.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/agent/chat')) {
        const body = JSON.parse(String(init?.body ?? '{}'));
        const nextGraph: CareerIntelligenceGraphPayload = {
          ...fixtureGraph,
          agentMessages: [
            ...fixtureGraph.agentMessages,
            {
              id: 'msg_u2',
              userId: 'demo_u1',
              role: 'user',
              content: body.message,
              reasoning: [],
              proposedAction: null,
              actionStatus: 'none',
              createdAt: new Date().toISOString(),
            },
            {
              id: 'msg_a2',
              userId: 'demo_u1',
              role: 'assistant',
              content: 'Prioritize SQL & Data Modeling assessment next.',
              reasoning: ['Closes top skill gap'],
              proposedAction: null,
              actionStatus: 'none',
              aiSource: 'deterministic_fallback',
              createdAt: new Date().toISOString(),
            },
          ],
        };
        return new Response(
          JSON.stringify({ aiSource: 'deterministic_fallback', graph: nextGraph }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify(fixtureGraph), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as unknown as typeof fetch;
  });

  it('handles invalid login errors, passes axe accessibility audit, and navigates all 8 modules', async () => {
    const { container } = render(<App />);

    // 1. Negative test: failed login displays accessible alert
    fireEvent.change(screen.getByLabelText(/Academic or personal email/i), {
      target: { value: 'student@uni.edu' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'wrongpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In to Workspace/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Incorrect email or password/i,
      );
    });

    // 2. Axe WCAG check on AuthGate
    const authAxe = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(authAxe.violations).toHaveLength(0);

    // 3. Launch Demo Mode
    fireEvent.click(screen.getByRole('button', { name: /Launch Demo Mode/i }));
    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Maya/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Targeting Full Stack Software Engineering/i),
      ).toBeInTheDocument();
    });

    // 4. Axe WCAG check on Overview Command Center
    const overviewAxe = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(overviewAxe.violations).toHaveLength(0);

    // 5. Floating AI Career Agent Drawer opens from non-agent screens
    fireEvent.click(
      screen.getByRole('button', { name: /Open AI Career Agent assistant/i }),
    );
    expect(
      screen.getByRole('dialog', { name: /AI Career Agent Assistant/i }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /Close AI Career Agent drawer/i }),
    );

    // 6. Traverse all 8 modules + Agent interaction
    const moduleChecks: [RegExp, RegExp][] = [
      [/^1\. Discover$/i, /Career Direction & Skill-Gap Analysis/i],
      [/^2\. Career Roadmap$/i, /Prerequisite Skill Tree/i],
      [/^3\. Learn & Upskill$/i, /Curated Educational Resources/i],
      [/^4\. Build & Showcase$/i, /Portfolio Projects & Verified Proof/i],
      [/^5\. Opportunities$/i, /Hackathons, Programs & Fellowships/i],
      [/^6\. Professional Identity$/i, /Evidence-Grounded Resume & ATS Audit/i],
      [/^7\. Internships & Jobs$/i, /AI Mock Interview Studio/i],
      [/^8\. AI Career Agent$/i, /Live Context Snapshot/i],
    ];

    for (const [navPattern, headingPattern] of moduleChecks) {
      fireEvent.click(screen.getByRole('button', { name: navPattern }));
      await waitFor(() => {
        expect(screen.getByText(headingPattern)).toBeInTheDocument();
      });
    }

    // 7. Send a message to the AI Career Agent
    fireEvent.change(
      screen.getByLabelText(/Message the PATHLY AI Career Agent/i),
      { target: { value: 'What should I focus on today?' } },
    );
    fireEvent.click(screen.getByRole('button', { name: /^Send$/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Prioritize SQL & Data Modeling assessment next/i),
      ).toBeInTheDocument();
    });

    // 8. Ctrl+K Command Palette
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(
      screen.getByRole('dialog', { name: /Global workspace search/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText('Command Center Overview'));
    await waitFor(() => {
      expect(
        screen.getByText(/Explainable Career Readiness Breakdown/i),
      ).toBeInTheDocument();
    });
  });
});
