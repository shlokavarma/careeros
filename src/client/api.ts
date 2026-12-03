import type {
  CareerIntelligenceGraphPayload,
  CareerRecommendation,
  DifficultyLevel,
  DigitalTwinSimulation,
  JobApplicationStatus,
  LearningStatus,
  MilestoneStatus,
  OpportunityApplicationStatus,
  ProjectStatus,
  ResumeRecord,
  UserRecord,
} from '../shared/types.ts';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof payload?.error === 'string'
        ? payload.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return payload as T;
}

export const api = {
  signup(data: { email: string; password: string; fullName: string }) {
    return apiRequest<{ token: string; user: UserRecord }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  login(data: { email: string; password: string }) {
    return apiRequest<{ token: string; user: UserRecord }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  demoLogin() {
    return apiRequest<{ token: string; user: UserRecord }>('/api/auth/demo', {
      method: 'POST',
    });
  },
  resetDemo() {
    return apiRequest<{
      token: string;
      user: UserRecord;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/auth/demo/reset', {
      method: 'POST',
    });
  },
  getGraph() {
    return apiRequest<CareerIntelligenceGraphPayload>('/api/graph');
  },
  updateProfile(data: Record<string, unknown>) {
    return apiRequest<CareerIntelligenceGraphPayload>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  exportData() {
    return apiRequest<CareerIntelligenceGraphPayload>('/api/profile/export');
  },
  deleteAccount() {
    return apiRequest<{ deleted: boolean }>('/api/profile', {
      method: 'DELETE',
    });
  },
  submitDiscovery(data: {
    interests: string[];
    aptitudePreference: 'systems' | 'product' | 'data' | 'security';
    currentSkills: { name: string; level: number }[];
    weeklyHours: number;
    academicYear: string;
  }) {
    return apiRequest<{
      recommendations: CareerRecommendation[];
      graph: CareerIntelligenceGraphPayload;
    }>('/api/discover/assessment', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  selectGoal(slug: string, weeklyHours?: number) {
    return apiRequest<CareerIntelligenceGraphPayload>('/api/discover/goal', {
      method: 'POST',
      body: JSON.stringify({ slug, weeklyHours }),
    });
  },
  simulateDigitalTwin(targetSlug: string) {
    return apiRequest<DigitalTwinSimulation>(
      `/api/discover/digital-twin?targetSlug=${encodeURIComponent(targetSlug)}`,
    );
  },
  generateRoadmap(data: {
    goalSlug: string;
    weeklyHours: number;
    focusArea?: string;
  }) {
    return apiRequest<{
      aiSource: 'gemini' | 'deterministic_fallback';
      aiNotice?: string;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/roadmap/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  updateMilestoneStatus(id: string, status: MilestoneStatus) {
    return apiRequest<CareerIntelligenceGraphPayload>(
      `/api/roadmap/milestones/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    );
  },
  updateLearningStatus(id: string, status: LearningStatus, notes?: string) {
    return apiRequest<CareerIntelligenceGraphPayload>(
      `/api/learn/resources/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, notes }),
      },
    );
  },
  explainConcept(concept: string, difficulty: DifficultyLevel) {
    return apiRequest<{
      aiSource: 'gemini' | 'deterministic_fallback';
      aiNotice?: string;
      data: {
        concept: string;
        plainExplanation: string;
        mentalModel: string;
        commonPitfall: string;
        practiceExercise: string;
      };
    }>('/api/learn/explain', {
      method: 'POST',
      body: JSON.stringify({ concept, difficulty }),
    });
  },
  generateQuiz(skillName: string, difficulty: DifficultyLevel) {
    return apiRequest<{
      aiSource: 'gemini' | 'deterministic_fallback';
      aiNotice?: string;
      data: {
        skillName: string;
        questions: {
          id: string;
          prompt: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }[];
      };
    }>('/api/learn/quiz/generate', {
      method: 'POST',
      body: JSON.stringify({ skillName, difficulty }),
    });
  },
  submitQuiz(skillName: string, correctCount: number, totalQuestions: number) {
    return apiRequest<{
      passed: boolean;
      scorePct: number;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/learn/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ skillName, correctCount, totalQuestions }),
    });
  },
  createProject(data: {
    title: string;
    summary: string;
    difficulty: DifficultyLevel;
    techStack: string[];
    skillMappings: string[];
    milestones: string[];
    repoUrl?: string;
  }) {
    return apiRequest<{
      projectId: string;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  updateProject(
    id: string,
    data: {
      status?: ProjectStatus;
      repoUrl?: string;
      liveUrl?: string;
      milestones?: { title: string; done: boolean }[];
      submissionNotes?: string;
    },
  ) {
    return apiRequest<{
      aiNotice?: string;
      graph: CareerIntelligenceGraphPayload;
    }>(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  saveOpportunity(
    opportunityId: string,
    applicationStatus?: OpportunityApplicationStatus,
  ) {
    return apiRequest<{
      aiSource: 'gemini' | 'deterministic_fallback';
      aiNotice?: string;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/opportunities/save', {
      method: 'POST',
      body: JSON.stringify({ opportunityId, applicationStatus }),
    });
  },
  updateOpportunityChecklist(
    opportunityId: string,
    checklist: { label: string; done: boolean }[],
    applicationStatus?: OpportunityApplicationStatus,
  ) {
    return apiRequest<CareerIntelligenceGraphPayload>(
      `/api/opportunities/${encodeURIComponent(opportunityId)}/checklist`,
      {
        method: 'PATCH',
        body: JSON.stringify({ checklist, applicationStatus }),
      },
    );
  },
  generateResume(targetRole?: string) {
    return apiRequest<CareerIntelligenceGraphPayload>(
      '/api/identity/generate-resume',
      {
        method: 'POST',
        body: JSON.stringify({ targetRole }),
      },
    );
  },
  updateResume(data: {
    title: string;
    targetRole: string;
    summaryBio: string;
    sections: ResumeRecord['sections'];
  }) {
    return apiRequest<CareerIntelligenceGraphPayload>('/api/identity/resume', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  analyzeJob(data: {
    roleTitle: string;
    company: string;
    location: string;
    jobDescription: string;
  }) {
    return apiRequest<{
      jobId: string;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/jobs/analyze', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  updateJobStatus(id: string, status: JobApplicationStatus) {
    return apiRequest<CareerIntelligenceGraphPayload>(
      `/api/jobs/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    );
  },
  startInterview(data: {
    jobId?: string;
    roleTitle: string;
    mode: 'technical' | 'behavioral' | 'mixed';
  }) {
    return apiRequest<{
      sessionId: string;
      aiSource: 'gemini' | 'deterministic_fallback';
      aiNotice?: string;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/interviews/start', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  answerInterview(sessionId: string, questionId: string, answer: string) {
    return apiRequest<{
      aiSource: 'gemini' | 'deterministic_fallback';
      aiNotice?: string;
      graph: CareerIntelligenceGraphPayload;
    }>(`/api/interviews/${encodeURIComponent(sessionId)}/answer`, {
      method: 'POST',
      body: JSON.stringify({ questionId, answer }),
    });
  },
  chatWithAgent(message: string) {
    return apiRequest<{
      aiSource: 'gemini' | 'deterministic_fallback';
      aiNotice?: string;
      graph: CareerIntelligenceGraphPayload;
    }>('/api/agent/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },
  confirmAgentAction(messageId: string, decision: 'approve' | 'reject') {
    return apiRequest<CareerIntelligenceGraphPayload>('/api/agent/confirm', {
      method: 'POST',
      body: JSON.stringify({ messageId, decision }),
    });
  },
  markNotificationRead(id: string) {
    return apiRequest<CareerIntelligenceGraphPayload>(
      `/api/notifications/${encodeURIComponent(id)}/read`,
      { method: 'PATCH' },
    );
  },
};
