import { z } from 'zod';

export function isSafeHttpUrl(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePromptInput(input: string, maxLen = 1500): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\/?(system|user_input|student_context|instruction)[^>]*>/gi, '')
    .trim()
    .slice(0, maxLen);
}

export const signupSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  fullName: z.string().trim().min(2, 'Enter your full name').max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(160),
  password: z.string().min(1, 'Password is required').max(128),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  academicYear: z.string().trim().min(1).max(60).optional(),
  major: z.string().trim().min(1).max(100).optional(),
  university: z.string().trim().max(120).optional(),
  weeklyHours: z.number().int().min(2).max(60).optional(),
  bio: z.string().trim().max(600).optional(),
  linkedinHeadline: z.string().trim().max(180).optional(),
  githubUsername: z
    .string()
    .trim()
    .max(40)
    .regex(/^[a-zA-Z0-9-]*$/, 'Invalid GitHub username format')
    .optional(),
  interests: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
  strengths: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
  onboardingCompleted: z.boolean().optional(),
});

export const discoveryAssessmentSchema = z.object({
  interests: z.array(z.string().trim().min(1).max(50)).min(1).max(12),
  aptitudePreference: z.enum(['systems', 'product', 'data', 'security']),
  currentSkills: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        level: z.number().int().min(1).max(5),
      }),
    )
    .max(25),
  weeklyHours: z.number().int().min(2).max(60),
  academicYear: z.string().trim().min(1).max(60),
  careerPriority: z.string().trim().max(240).optional(),
});

export const selectGoalSchema = z.object({
  slug: z.string().trim().min(2).max(60),
  weeklyHours: z.number().int().min(2).max(60).optional(),
});

export const generateRoadmapSchema = z.object({
  goalSlug: z.string().trim().min(2).max(60),
  weeklyHours: z.number().int().min(2).max(60),
  focusArea: z.string().trim().max(200).optional(),
});

export const milestoneStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed']),
});

export const learningStatusSchema = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed', 'needs_revision']),
  notes: z.string().trim().max(600).optional(),
});

export const quizGenerateSchema = z.object({
  skillName: z.string().trim().min(1).max(80),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
});

export const quizSubmitSchema = z.object({
  skillName: z.string().trim().min(1).max(80),
  correctCount: z.number().int().min(0).max(20),
  totalQuestions: z.number().int().min(1).max(20),
});

export const conceptExplainSchema = z.object({
  concept: z.string().trim().min(2).max(120),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(800),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  techStack: z.array(z.string().trim().min(1).max(40)).min(1).max(12),
  skillMappings: z.array(z.string().trim().min(1).max(60)).min(1).max(10),
  milestones: z.array(z.string().trim().min(2).max(160)).min(1).max(10),
  repoUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeHttpUrl, 'Repository URL must use http:// or https://')
    .optional(),
});

export const projectUpdateSchema = z.object({
  status: z.enum(['planned', 'in_progress', 'completed']).optional(),
  repoUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeHttpUrl, 'Repository URL must use http:// or https://')
    .optional(),
  liveUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeHttpUrl, 'Live URL must use http:// or https://')
    .optional(),
  milestones: z
    .array(z.object({ title: z.string().min(1).max(200), done: z.boolean() }))
    .max(15)
    .optional(),
  submissionNotes: z.string().trim().max(1500).optional(),
});

export const opportunitySaveSchema = z.object({
  opportunityId: z.string().trim().min(1).max(80),
  applicationStatus: z
    .enum(['saved', 'preparing', 'applied', 'accepted'])
    .optional(),
});

export const opportunityChecklistSchema = z.object({
  checklist: z
    .array(z.object({ label: z.string().min(1).max(240), done: z.boolean() }))
    .max(20),
  applicationStatus: z
    .enum(['saved', 'preparing', 'applied', 'accepted'])
    .optional(),
});

export const resumeUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  targetRole: z.string().trim().min(2).max(120),
  summaryBio: z.string().trim().min(10).max(800),
  sections: z.object({
    education: z.object({
      institution: z.string().trim().max(140),
      degree: z.string().trim().max(140),
      graduationYear: z.string().trim().max(20),
      relevantCoursework: z.array(z.string().trim().max(80)).max(15),
    }),
    experienceAndProjects: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(140),
          context: z.string().trim().max(140),
          bullets: z.array(z.string().trim().min(1).max(280)).max(8),
          groundedProjectId: z.string().trim().max(80).optional(),
        }),
      )
      .max(12),
    skillsByEvidence: z.object({
      demonstrated: z.array(z.string().trim().max(60)).max(25),
      assessed: z.array(z.string().trim().max(60)).max(25),
      selfReported: z.array(z.string().trim().max(60)).max(25),
    }),
  }),
});

export const jobAnalyzeSchema = z.object({
  roleTitle: z.string().trim().min(2).max(120),
  company: z.string().trim().min(1).max(100),
  location: z.string().trim().max(100).default('Remote / Hybrid'),
  jobDescription: z.string().trim().min(20).max(4000),
});

export const jobStatusSchema = z.object({
  status: z.enum(['exploring', 'preparing', 'applied', 'interviewing', 'offer']),
});

export const interviewStartSchema = z.object({
  jobId: z.string().trim().max(80).optional(),
  roleTitle: z.string().trim().min(2).max(120),
  mode: z.enum(['technical', 'behavioral', 'mixed']),
});

export const interviewAnswerSchema = z.object({
  questionId: z.string().trim().min(1).max(80),
  answer: z.string().trim().min(10).max(2500),
});

export const agentChatSchema = z.object({
  message: z.string().trim().min(1).max(1500),
});

export const agentConfirmSchema = z.object({
  messageId: z.string().trim().min(1).max(80),
  decision: z.enum(['approve', 'reject']),
});
