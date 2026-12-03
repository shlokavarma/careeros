export type EvidenceType =
  | 'self_reported'
  | 'assessment_verified'
  | 'project_demonstrated';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type MilestoneStatus = 'pending' | 'in_progress' | 'completed';

export type LearningStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'needs_revision';

export type ProjectStatus = 'planned' | 'in_progress' | 'completed';

export type OpportunityCategory =
  | 'hackathon'
  | 'competition'
  | 'scholarship'
  | 'workshop'
  | 'conference'
  | 'open_source'
  | 'certification'
  | 'innovation';

export type OpportunityApplicationStatus =
  | 'saved'
  | 'preparing'
  | 'applied'
  | 'accepted';

export type JobApplicationStatus =
  | 'exploring'
  | 'preparing'
  | 'applied'
  | 'interviewing'
  | 'offer';

export type WorkspaceTab =
  | 'overview'
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'opportunities'
  | 'identity'
  | 'jobs'
  | 'agent';

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  role: 'student' | 'admin';
  isDemo: boolean;
  createdAt: string;
}

export interface StudentProfile {
  userId: string;
  academicYear: string;
  major: string;
  university: string;
  weeklyHours: number;
  bio: string;
  linkedinHeadline: string;
  githubUsername: string;
  interests: string[];
  strengths: string[];
  avatarUrl: string;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface CareerGoal {
  id: string;
  userId: string;
  slug: string;
  title: string;
  isPrimary: boolean;
  rationale: string[];
  targetTimelineWeeks: number;
  createdAt: string;
}

export interface StudentSkill {
  id: string;
  userId: string;
  name: string;
  category: string;
  targetLevel: number;
  currentLevel: number;
  evidenceType: EvidenceType;
  verifiedCount: number;
  updatedAt: string;
}

export interface AssessmentRecord {
  id: string;
  userId: string;
  assessmentType: 'discovery' | 'skill_quiz';
  targetSlug: string;
  score: number;
  maxScore: number;
  summary: string;
  recommendations: CareerRecommendation[];
  createdAt: string;
}

export interface RoadmapRecord {
  id: string;
  userId: string;
  goalId: string;
  title: string;
  weeklyHours: number;
  totalWeeks: number;
  summary: string;
  generatedBy: 'gemini' | 'deterministic_fallback' | 'demo_seed';
  createdAt: string;
  updatedAt: string;
}

export interface RoadmapMilestone {
  id: string;
  roadmapId: string;
  userId: string;
  weekNumber: number;
  monthLabel: string;
  title: string;
  description: string;
  skillName: string;
  prerequisiteId: string | null;
  dailyTasks: string[];
  status: MilestoneStatus;
  estimatedHours: number;
  completedAt: string | null;
}

export interface LearningResource {
  id: string;
  userId: string;
  milestoneId: string | null;
  title: string;
  provider: string;
  url: string;
  difficulty: DifficultyLevel;
  resourceType: 'documentation' | 'course' | 'interactive_lab' | 'guide';
  skillName: string;
  estimatedMinutes: number;
  isVerifiedCurated: boolean;
  rationale: string;
  status: LearningStatus;
  notes: string;
  completedAt: string | null;
}

export interface ProjectRecord {
  id: string;
  userId: string;
  goalId: string | null;
  title: string;
  summary: string;
  difficulty: DifficultyLevel;
  techStack: string[];
  milestones: { title: string; done: boolean }[];
  skillMappings: string[];
  repoUrl: string;
  liveUrl: string;
  status: ProjectStatus;
  aiFeedback: {
    strengths: string[];
    improvements: string[];
    architectureNote: string;
    source: 'gemini' | 'deterministic_fallback';
  } | null;
  createdAt: string;
  completedAt: string | null;
}

export interface ProjectEvidenceRecord {
  id: string;
  userId: string;
  projectId: string;
  skillName: string;
  evidenceSummary: string;
  verificationSource: string;
  createdAt: string;
}

export interface OpportunityRecord {
  id: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  deadline: string;
  eligibility: string;
  locationMode: string;
  description: string;
  skills: string[];
  url: string;
  listingType: 'curated_sample' | 'verified_program';
  saved?: {
    id: string;
    applicationStatus: OpportunityApplicationStatus;
    prepPlan: string[];
    checklist: { label: string; done: boolean }[];
    savedAt: string;
  } | null;
}

export interface ResumeSection {
  education: {
    institution: string;
    degree: string;
    graduationYear: string;
    relevantCoursework: string[];
  };
  experienceAndProjects: {
    title: string;
    context: string;
    bullets: string[];
    groundedProjectId?: string;
  }[];
  skillsByEvidence: {
    demonstrated: string[];
    assessed: string[];
    selfReported: string[];
  };
}

export interface ResumeRecord {
  id: string;
  userId: string;
  title: string;
  targetRole: string;
  summaryBio: string;
  atsAudit: {
    keywordCoveragePct: number;
    matchedKeywords: string[];
    missingKeywords: string[];
    groundingWarnings: string[];
    formulaNote: string;
  };
  sections: ResumeSection;
  suggestions: string[];
  updatedAt: string;
}

export interface JobApplicationRecord {
  id: string;
  userId: string;
  roleTitle: string;
  company: string;
  location: string;
  listingType: 'curated_sample' | 'user_added';
  jobDescription: string;
  requiredSkills: string[];
  matchAnalysis: {
    matchedSkills: string[];
    partialSkills: string[];
    missingSkills: string[];
    transparencyNote: string;
  };
  status: JobApplicationStatus;
  prepSchedule: { week: string; focus: string; action: string }[];
  updatedAt: string;
}

export interface InterviewQuestionItem {
  id: string;
  question: string;
  type: 'technical' | 'behavioral';
  competency: string;
  userAnswer?: string;
  feedback?: {
    strengths: string[];
    gaps: string[];
    improvedFramework: string;
    rubricLevel: 'developing' | 'solid' | 'strong';
  };
}

export interface InterviewSessionRecord {
  id: string;
  userId: string;
  jobId: string | null;
  roleTitle: string;
  mode: 'technical' | 'behavioral' | 'mixed';
  questions: InterviewQuestionItem[];
  summaryFeedback: string;
  status: 'active' | 'completed';
  createdAt: string;
}

export interface AgentProposedAction {
  actionType:
    | 'add_roadmap_milestone'
    | 'create_project_plan'
    | 'save_opportunity_prep'
    | 'tailor_resume_summary'
    | 'prioritize_daily_tasks';
  summary: string;
  payload: Record<string, unknown>;
}

export interface AgentMessageRecord {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  reasoning: string[];
  proposedAction: AgentProposedAction | null;
  actionStatus: 'none' | 'pending_approval' | 'approved' | 'rejected';
  aiSource?: 'gemini' | 'deterministic_fallback';
  createdAt: string;
}

export interface AchievementRecord {
  id: string;
  userId: string;
  title: string;
  category: string;
  description: string;
  earnedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: string;
  isRead: boolean;
  actionTab: WorkspaceTab;
  createdAt: string;
}

export interface CareerBlueprint {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  progressionStages: string[];
  interestTags: string[];
  aptitudeProfile: ('systems' | 'product' | 'data' | 'security')[];
  requiredSkills: {
    name: string;
    category: string;
    targetLevel: number;
    weight: number;
    description: string;
  }[];
  starterProjects: {
    title: string;
    summary: string;
    difficulty: DifficultyLevel;
    techStack: string[];
    skillMappings: string[];
    milestones: string[];
  }[];
  curatedResources: {
    title: string;
    provider: string;
    url: string;
    difficulty: DifficultyLevel;
    resourceType: 'documentation' | 'course' | 'interactive_lab' | 'guide';
    skillName: string;
    estimatedMinutes: number;
    rationale: string;
  }[];
}

export interface CareerRecommendation {
  slug: string;
  title: string;
  fitTier: 'Strong Alignment' | 'Good Alignment' | 'Exploratory Fit';
  alignmentIndex: number;
  reasoning: string[];
  matchedSkills: string[];
  missingSkills: string[];
  estimatedWeeksAtCurrentPace: number;
}

export interface ReadinessComponent {
  id: string;
  label: string;
  weightPct: number;
  scorePct: number;
  weightedContribution: number;
  formula: string;
  explanation: string;
}

export interface CareerReadinessSummary {
  overallScore: number;
  readinessBand: 'Early Exploration' | 'Building Foundations' | 'Project Ready' | 'Internship Competitive';
  components: ReadinessComponent[];
  evidenceBreakdown: {
    projectDemonstrated: number;
    assessmentVerified: number;
    selfReported: number;
  };
}

export interface SkillGapItem {
  skillName: string;
  category: string;
  requiredLevel: number;
  currentLevel: number;
  evidenceType: EvidenceType | 'missing';
  gap: number;
  priority: 'high' | 'medium' | 'met';
}

export interface NextBestAction {
  title: string;
  reason: string;
  impact: string;
  estimatedMinutes: number;
  targetTab: WorkspaceTab;
  ctaLabel: string;
}

export interface CareerTimelineEvent {
  id: string;
  date: string;
  title: string;
  kind: 'completed' | 'active' | 'upcoming';
  module: WorkspaceTab;
  detail: string;
}

export interface DigitalTwinSimulation {
  targetSlug: string;
  targetTitle: string;
  transferableSkills: string[];
  newSkillsNeeded: SkillGapItem[];
  projectedReadiness: number;
  estimatedAdditionalWeeks: number;
  tradeoffNote: string;
}

export interface CareerIntelligenceGraphPayload {
  user: UserRecord;
  profile: StudentProfile;
  goals: CareerGoal[];
  primaryGoal: CareerGoal | null;
  skills: StudentSkill[];
  skillGaps: SkillGapItem[];
  readiness: CareerReadinessSummary;
  nextBestAction: NextBestAction;
  roadmap: RoadmapRecord | null;
  milestones: RoadmapMilestone[];
  learningResources: LearningResource[];
  projects: ProjectRecord[];
  projectEvidence: ProjectEvidenceRecord[];
  opportunities: OpportunityRecord[];
  resume: ResumeRecord | null;
  jobApplications: JobApplicationRecord[];
  interviews: InterviewSessionRecord[];
  agentMessages: AgentMessageRecord[];
  achievements: AchievementRecord[];
  notifications: NotificationRecord[];
  timeline: CareerTimelineEvent[];
  assessments: AssessmentRecord[];
}
