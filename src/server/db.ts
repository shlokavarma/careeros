import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  analyzeResumeGrounding,
  buildCareerTimeline,
  calculateCareerReadiness,
  calculateSkillGaps,
  computeNextBestAction,
  getCareerBlueprint,
} from '../shared/careerEngine.ts';
import type {
  AchievementRecord,
  AgentMessageRecord,
  AssessmentRecord,
  CareerGoal,
  CareerIntelligenceGraphPayload,
  EvidenceType,
  InterviewSessionRecord,
  JobApplicationRecord,
  LearningResource,
  NotificationRecord,
  OpportunityRecord,
  ProjectEvidenceRecord,
  ProjectRecord,
  ResumeRecord,
  RoadmapMilestone,
  RoadmapRecord,
  StudentProfile,
  StudentSkill,
  UserRecord,
} from '../shared/types.ts';

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function uid(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

export class NextwardDatabase {
  public readonly sqlite: DatabaseSync;

  constructor(dbPath?: string) {
    const resolved = dbPath ?? process.env.NEXTWARD_DB_PATH ?? './data/nextward.db';
    if (resolved !== ':memory:') {
      const dir = path.dirname(path.resolve(resolved));
      fs.mkdirSync(dir, { recursive: true });
    }
    this.sqlite = new DatabaseSync(resolved);
    this.sqlite.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
  }

  private initSchema(): void {
    this.sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS student_profiles (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        academic_year TEXT NOT NULL DEFAULT '1st Year Undergraduate',
        major TEXT NOT NULL DEFAULT 'Computer Science',
        university TEXT NOT NULL DEFAULT '',
        weekly_hours INTEGER NOT NULL DEFAULT 10,
        bio TEXT NOT NULL DEFAULT '',
        linkedin_headline TEXT NOT NULL DEFAULT '',
        github_username TEXT NOT NULL DEFAULT '',
        interests_json TEXT NOT NULL DEFAULT '[]',
        strengths_json TEXT NOT NULL DEFAULT '[]',
        avatar_url TEXT NOT NULL DEFAULT '',
        onboarding_completed INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS career_goals (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        slug TEXT NOT NULL,
        title TEXT NOT NULL,
        is_primary INTEGER NOT NULL DEFAULT 1,
        rationale_json TEXT NOT NULL DEFAULT '[]',
        target_timeline_weeks INTEGER NOT NULL DEFAULT 12,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS skills (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'General',
        target_level INTEGER NOT NULL DEFAULT 4,
        current_level INTEGER NOT NULL DEFAULT 1,
        evidence_type TEXT NOT NULL DEFAULT 'self_reported',
        verified_count INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, name)
      );

      CREATE TABLE IF NOT EXISTS assessments (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        assessment_type TEXT NOT NULL,
        target_slug TEXT NOT NULL,
        answers_json TEXT NOT NULL DEFAULT '{}',
        score INTEGER NOT NULL DEFAULT 0,
        max_score INTEGER NOT NULL DEFAULT 100,
        summary TEXT NOT NULL DEFAULT '',
        recommendations_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS roadmaps (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        goal_id TEXT NOT NULL REFERENCES career_goals(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        weekly_hours INTEGER NOT NULL,
        total_weeks INTEGER NOT NULL,
        summary TEXT NOT NULL,
        generated_by TEXT NOT NULL DEFAULT 'deterministic_fallback',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS milestones (
        id TEXT PRIMARY KEY,
        roadmap_id TEXT NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        week_number INTEGER NOT NULL,
        month_label TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        skill_name TEXT NOT NULL,
        prerequisite_id TEXT,
        daily_tasks_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'pending',
        estimated_hours INTEGER NOT NULL DEFAULT 6,
        completed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS learning_resources (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        milestone_id TEXT REFERENCES milestones(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        provider TEXT NOT NULL,
        url TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        resource_type TEXT NOT NULL,
        skill_name TEXT NOT NULL,
        estimated_minutes INTEGER NOT NULL DEFAULT 45,
        is_verified_curated INTEGER NOT NULL DEFAULT 1,
        rationale TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS learning_progress (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        resource_id TEXT NOT NULL REFERENCES learning_resources(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'not_started',
        notes TEXT NOT NULL DEFAULT '',
        completed_at TEXT,
        UNIQUE(user_id, resource_id)
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        goal_id TEXT REFERENCES career_goals(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        tech_stack_json TEXT NOT NULL DEFAULT '[]',
        milestones_json TEXT NOT NULL DEFAULT '[]',
        skill_mappings_json TEXT NOT NULL DEFAULT '[]',
        repo_url TEXT NOT NULL DEFAULT '',
        live_url TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'planned',
        ai_feedback_json TEXT,
        created_at TEXT NOT NULL,
        completed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS project_evidence (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        skill_name TEXT NOT NULL,
        evidence_summary TEXT NOT NULL,
        verification_source TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS opportunities (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        organizer TEXT NOT NULL,
        category TEXT NOT NULL,
        deadline TEXT NOT NULL,
        eligibility TEXT NOT NULL,
        location_mode TEXT NOT NULL,
        description TEXT NOT NULL,
        skills_json TEXT NOT NULL DEFAULT '[]',
        url TEXT NOT NULL,
        listing_type TEXT NOT NULL DEFAULT 'curated_sample'
      );

      CREATE TABLE IF NOT EXISTS saved_opportunities (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
        application_status TEXT NOT NULL DEFAULT 'saved',
        prep_plan_json TEXT NOT NULL DEFAULT '[]',
        checklist_json TEXT NOT NULL DEFAULT '[]',
        saved_at TEXT NOT NULL,
        UNIQUE(user_id, opportunity_id)
      );

      CREATE TABLE IF NOT EXISTS resumes (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        target_role TEXT NOT NULL,
        summary_bio TEXT NOT NULL,
        ats_audit_json TEXT NOT NULL DEFAULT '{}',
        sections_json TEXT NOT NULL DEFAULT '{}',
        suggestions_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS job_applications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role_title TEXT NOT NULL,
        company TEXT NOT NULL,
        location TEXT NOT NULL,
        listing_type TEXT NOT NULL DEFAULT 'curated_sample',
        job_description TEXT NOT NULL,
        required_skills_json TEXT NOT NULL DEFAULT '[]',
        match_analysis_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'exploring',
        prep_schedule_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS interview_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_id TEXT REFERENCES job_applications(id) ON DELETE SET NULL,
        role_title TEXT NOT NULL,
        mode TEXT NOT NULL,
        questions_json TEXT NOT NULL DEFAULT '[]',
        summary_feedback TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_conversations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        reasoning_json TEXT NOT NULL DEFAULT '[]',
        proposed_action_json TEXT,
        action_status TEXT NOT NULL DEFAULT 'none',
        ai_source TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS achievements (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        earned_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        category TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        action_tab TEXT NOT NULL DEFAULT 'overview',
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_goals_user ON career_goals(user_id);
      CREATE INDEX IF NOT EXISTS idx_skills_user ON skills(user_id);
      CREATE INDEX IF NOT EXISTS idx_milestones_user ON milestones(user_id);
      CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
      CREATE INDEX IF NOT EXISTS idx_saved_opp_user ON saved_opportunities(user_id);
      CREATE INDEX IF NOT EXISTS idx_jobs_user ON job_applications(user_id);
      CREATE INDEX IF NOT EXISTS idx_ai_conv_user ON ai_conversations(user_id);
    `);
  }

  public getUserByEmail(email: string): (UserRecord & { passwordHash: string }) | null {
    const row = this.sqlite
      .prepare('SELECT id, email, password_hash, full_name, role, is_demo, created_at FROM users WHERE lower(email) = lower(?)')
      .get(email.trim()) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      passwordHash: String(row.password_hash),
      fullName: String(row.full_name),
      role: (row.role as 'student' | 'admin') ?? 'student',
      isDemo: Boolean(row.is_demo),
      createdAt: String(row.created_at),
    };
  }

  public getUserById(userId: string): UserRecord | null {
    const row = this.sqlite
      .prepare('SELECT id, email, full_name, role, is_demo, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      fullName: String(row.full_name),
      role: (row.role as 'student' | 'admin') ?? 'student',
      isDemo: Boolean(row.is_demo),
      createdAt: String(row.created_at),
    };
  }

  public createUser(input: {
    email: string;
    passwordHash: string;
    fullName: string;
    isDemo?: boolean;
  }): UserRecord {
    const id = uid('usr');
    const now = new Date().toISOString();
    const isDemo = input.isDemo ? 1 : 0;

    this.sqlite
      .prepare(
        'INSERT INTO users (id, email, password_hash, full_name, role, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(id, input.email.toLowerCase(), input.passwordHash, input.fullName, 'student', isDemo, now);

    this.sqlite
      .prepare(
        `INSERT INTO student_profiles (
          user_id, academic_year, major, university, weekly_hours, bio, linkedin_headline,
          github_username, interests_json, strengths_json, avatar_url, onboarding_completed, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        '1st Year Undergraduate',
        'Computer Science',
        '',
        10,
        '',
        '',
        '',
        '[]',
        '[]',
        '',
        0,
        now,
      );

    this.addNotification(
      id,
      'Welcome to NEXTWARD',
      'Start with Career Discovery to map your interests and generate your connected roadmap.',
      'onboarding',
      'discover',
    );

    return {
      id,
      email: input.email.toLowerCase(),
      fullName: input.fullName,
      role: 'student',
      isDemo: Boolean(isDemo),
      createdAt: now,
    };
  }

  public upsertSkill(input: {
    userId: string;
    name: string;
    category: string;
    targetLevel: number;
    currentLevel: number;
    evidenceType: EvidenceType;
    incrementVerified?: boolean;
  }): void {
    const now = new Date().toISOString();
    const existing = this.sqlite
      .prepare('SELECT id, current_level, evidence_type, verified_count FROM skills WHERE user_id = ? AND lower(name) = lower(?)')
      .get(input.userId, input.name.trim()) as Record<string, unknown> | undefined;

    const evidenceRank: Record<EvidenceType, number> = {
      self_reported: 1,
      assessment_verified: 2,
      project_demonstrated: 3,
    };

    if (existing) {
      const prevEv = existing.evidence_type as EvidenceType;
      const nextEv =
        evidenceRank[input.evidenceType] >= evidenceRank[prevEv]
          ? input.evidenceType
          : prevEv;
      const nextLevel = Math.max(Number(existing.current_level), input.currentLevel);
      const nextVerified =
        Number(existing.verified_count) + (input.incrementVerified ? 1 : 0);

      this.sqlite
        .prepare(
          'UPDATE skills SET category = ?, target_level = ?, current_level = ?, evidence_type = ?, verified_count = ?, updated_at = ? WHERE id = ?',
        )
        .run(
          input.category,
          input.targetLevel,
          nextLevel,
          nextEv,
          nextVerified,
          now,
          String(existing.id),
        );
    } else {
      this.sqlite
        .prepare(
          'INSERT INTO skills (id, user_id, name, category, target_level, current_level, evidence_type, verified_count, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          uid('skl'),
          input.userId,
          input.name.trim(),
          input.category,
          input.targetLevel,
          input.currentLevel,
          input.evidenceType,
          input.incrementVerified ? 1 : 0,
          now,
        );
    }
  }

  public addAchievement(
    userId: string,
    title: string,
    category: string,
    description: string,
  ): void {
    const exists = this.sqlite
      .prepare('SELECT id FROM achievements WHERE user_id = ? AND title = ?')
      .get(userId, title);
    if (exists) return;
    this.sqlite
      .prepare(
        'INSERT INTO achievements (id, user_id, title, category, description, earned_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(uid('ach'), userId, title, category, description, new Date().toISOString());
  }

  public addNotification(
    userId: string,
    title: string,
    body: string,
    category: string,
    actionTab: NotificationRecord['actionTab'] = 'overview',
  ): void {
    this.sqlite
      .prepare(
        'INSERT INTO notifications (id, user_id, title, body, category, is_read, action_tab, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
      )
      .run(
        uid('ntf'),
        userId,
        title,
        body,
        category,
        actionTab,
        new Date().toISOString(),
      );
  }

  public syncCuratedResourcesForUser(userId: string, goalSlug: string): void {
    const blueprint = getCareerBlueprint(goalSlug);
    for (const res of blueprint.curatedResources) {
      const existing = this.sqlite
        .prepare('SELECT id FROM learning_resources WHERE user_id = ? AND url = ?')
        .get(userId, res.url);
      if (!existing) {
        const resId = uid('res');
        this.sqlite
          .prepare(
            `INSERT INTO learning_resources (
              id, user_id, milestone_id, title, provider, url, difficulty, resource_type,
              skill_name, estimated_minutes, is_verified_curated, rationale
            ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          )
          .run(
            resId,
            userId,
            res.title,
            res.provider,
            res.url,
            res.difficulty,
            res.resourceType,
            res.skillName,
            res.estimatedMinutes,
            res.rationale,
          );
        this.sqlite
          .prepare(
            'INSERT INTO learning_progress (id, user_id, resource_id, status, notes, completed_at) VALUES (?, ?, ?, ?, ?, NULL)',
          )
          .run(uid('lpr'), userId, resId, 'not_started', '');
      }
    }
  }

  public getCareerIntelligenceGraph(
    userId: string,
  ): CareerIntelligenceGraphPayload | null {
    const user = this.getUserById(userId);
    if (!user) return null;

    const pRow = this.sqlite
      .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;

    const profile: StudentProfile = {
      userId,
      academicYear: String(pRow?.academic_year ?? '1st Year Undergraduate'),
      major: String(pRow?.major ?? 'Computer Science'),
      university: String(pRow?.university ?? ''),
      weeklyHours: Number(pRow?.weekly_hours ?? 10),
      bio: String(pRow?.bio ?? ''),
      linkedinHeadline: String(pRow?.linkedin_headline ?? ''),
      githubUsername: String(pRow?.github_username ?? ''),
      interests: safeJsonParse<string[]>(pRow?.interests_json, []),
      strengths: safeJsonParse<string[]>(pRow?.strengths_json, []),
      avatarUrl: String(pRow?.avatar_url ?? ''),
      onboardingCompleted: Boolean(pRow?.onboarding_completed),
      updatedAt: String(pRow?.updated_at ?? user.createdAt),
    };

    const goalRows = this.sqlite
      .prepare('SELECT * FROM career_goals WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC')
      .all(userId) as Record<string, unknown>[];
    const goals: CareerGoal[] = goalRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      slug: String(r.slug),
      title: String(r.title),
      isPrimary: Boolean(r.is_primary),
      rationale: safeJsonParse<string[]>(r.rationale_json, []),
      targetTimelineWeeks: Number(r.target_timeline_weeks),
      createdAt: String(r.created_at),
    }));
    const primaryGoal = goals.find((g) => g.isPrimary) ?? goals[0] ?? null;

    const skillRows = this.sqlite
      .prepare('SELECT * FROM skills WHERE user_id = ? ORDER BY current_level DESC, name ASC')
      .all(userId) as Record<string, unknown>[];
    const skills: StudentSkill[] = skillRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      name: String(r.name),
      category: String(r.category),
      targetLevel: Number(r.target_level),
      currentLevel: Number(r.current_level),
      evidenceType: r.evidence_type as EvidenceType,
      verifiedCount: Number(r.verified_count),
      updatedAt: String(r.updated_at),
    }));

    const roadmapRow = this.sqlite
      .prepare('SELECT * FROM roadmaps WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const roadmap: RoadmapRecord | null = roadmapRow
      ? {
          id: String(roadmapRow.id),
          userId: String(roadmapRow.user_id),
          goalId: String(roadmapRow.goal_id),
          title: String(roadmapRow.title),
          weeklyHours: Number(roadmapRow.weekly_hours),
          totalWeeks: Number(roadmapRow.total_weeks),
          summary: String(roadmapRow.summary),
          generatedBy: roadmapRow.generated_by as RoadmapRecord['generatedBy'],
          createdAt: String(roadmapRow.created_at),
          updatedAt: String(roadmapRow.updated_at),
        }
      : null;

    const milestoneRows = roadmap
      ? (this.sqlite
          .prepare('SELECT * FROM milestones WHERE roadmap_id = ? AND user_id = ? ORDER BY week_number ASC')
          .all(roadmap.id, userId) as Record<string, unknown>[])
      : [];
    const milestones: RoadmapMilestone[] = milestoneRows.map((r) => ({
      id: String(r.id),
      roadmapId: String(r.roadmap_id),
      userId: String(r.user_id),
      weekNumber: Number(r.week_number),
      monthLabel: String(r.month_label),
      title: String(r.title),
      description: String(r.description),
      skillName: String(r.skill_name),
      prerequisiteId: r.prerequisite_id ? String(r.prerequisite_id) : null,
      dailyTasks: safeJsonParse<string[]>(r.daily_tasks_json, []),
      status: r.status as RoadmapMilestone['status'],
      estimatedHours: Number(r.estimated_hours),
      completedAt: r.completed_at ? String(r.completed_at) : null,
    }));

    const lrRows = this.sqlite
      .prepare(
        `SELECT lr.*, lp.status as progress_status, lp.notes as progress_notes, lp.completed_at as progress_completed_at
         FROM learning_resources lr
         LEFT JOIN learning_progress lp ON lp.resource_id = lr.id AND lp.user_id = lr.user_id
         WHERE lr.user_id = ?
         ORDER BY lr.difficulty ASC, lr.title ASC`,
      )
      .all(userId) as Record<string, unknown>[];
    const learningResources: LearningResource[] = lrRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      milestoneId: r.milestone_id ? String(r.milestone_id) : null,
      title: String(r.title),
      provider: String(r.provider),
      url: String(r.url),
      difficulty: r.difficulty as LearningResource['difficulty'],
      resourceType: r.resource_type as LearningResource['resourceType'],
      skillName: String(r.skill_name),
      estimatedMinutes: Number(r.estimated_minutes),
      isVerifiedCurated: Boolean(r.is_verified_curated),
      rationale: String(r.rationale),
      status: (r.progress_status as LearningResource['status']) ?? 'not_started',
      notes: String(r.progress_notes ?? ''),
      completedAt: r.progress_completed_at ? String(r.progress_completed_at) : null,
    }));

    const projectRows = this.sqlite
      .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Record<string, unknown>[];
    const projects: ProjectRecord[] = projectRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      goalId: r.goal_id ? String(r.goal_id) : null,
      title: String(r.title),
      summary: String(r.summary),
      difficulty: r.difficulty as ProjectRecord['difficulty'],
      techStack: safeJsonParse<string[]>(r.tech_stack_json, []),
      milestones: safeJsonParse<{ title: string; done: boolean }[]>(r.milestones_json, []),
      skillMappings: safeJsonParse<string[]>(r.skill_mappings_json, []),
      repoUrl: String(r.repo_url ?? ''),
      liveUrl: String(r.live_url ?? ''),
      status: r.status as ProjectRecord['status'],
      aiFeedback: safeJsonParse<ProjectRecord['aiFeedback']>(r.ai_feedback_json, null),
      createdAt: String(r.created_at),
      completedAt: r.completed_at ? String(r.completed_at) : null,
    }));

    const evRows = this.sqlite
      .prepare('SELECT * FROM project_evidence WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Record<string, unknown>[];
    const projectEvidence: ProjectEvidenceRecord[] = evRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      projectId: String(r.project_id),
      skillName: String(r.skill_name),
      evidenceSummary: String(r.evidence_summary),
      verificationSource: String(r.verification_source),
      createdAt: String(r.created_at),
    }));

    const oppRows = this.sqlite
      .prepare(
        `SELECT o.*, so.id as saved_id, so.application_status, so.prep_plan_json, so.checklist_json, so.saved_at
         FROM opportunities o
         LEFT JOIN saved_opportunities so ON so.opportunity_id = o.id AND so.user_id = ?
         ORDER BY o.deadline ASC`,
      )
      .all(userId) as Record<string, unknown>[];
    const opportunities: OpportunityRecord[] = oppRows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      organizer: String(r.organizer),
      category: r.category as OpportunityRecord['category'],
      deadline: String(r.deadline),
      eligibility: String(r.eligibility),
      locationMode: String(r.location_mode),
      description: String(r.description),
      skills: safeJsonParse<string[]>(r.skills_json, []),
      url: String(r.url),
      listingType: r.listing_type as OpportunityRecord['listingType'],
      saved: r.saved_id
        ? {
            id: String(r.saved_id),
            applicationStatus: r.application_status as NonNullable<OpportunityRecord['saved']>['applicationStatus'],
            prepPlan: safeJsonParse<string[]>(r.prep_plan_json, []),
            checklist: safeJsonParse<{ label: string; done: boolean }[]>(r.checklist_json, []),
            savedAt: String(r.saved_at),
          }
        : null,
    }));

    const resRow = this.sqlite
      .prepare('SELECT * FROM resumes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
      .get(userId) as Record<string, unknown> | undefined;
    const resume: ResumeRecord | null = resRow
      ? (() => {
          const sections = safeJsonParse<ResumeRecord['sections']>(resRow.sections_json, {
            education: {
              institution: profile.university || 'University',
              degree: `B.S. in ${profile.major}`,
              graduationYear: '2029',
              relevantCoursework: [],
            },
            experienceAndProjects: [],
            skillsByEvidence: { demonstrated: [], assessed: [], selfReported: [] },
          });
          const targetRole = String(resRow.target_role);
          const summaryBio = String(resRow.summary_bio);
          return {
            id: String(resRow.id),
            userId: String(resRow.user_id),
            title: String(resRow.title),
            targetRole,
            summaryBio,
            atsAudit: analyzeResumeGrounding({
              targetRole,
              summaryBio,
              sections,
              skills,
              projects,
            }),
            sections,
            suggestions: safeJsonParse<string[]>(resRow.suggestions_json, []),
            updatedAt: String(resRow.updated_at),
          };
        })()
      : null;

    const jobRows = this.sqlite
      .prepare('SELECT * FROM job_applications WHERE user_id = ? ORDER BY updated_at DESC')
      .all(userId) as Record<string, unknown>[];
    const jobApplications: JobApplicationRecord[] = jobRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      roleTitle: String(r.role_title),
      company: String(r.company),
      location: String(r.location),
      listingType: r.listing_type as JobApplicationRecord['listingType'],
      jobDescription: String(r.job_description),
      requiredSkills: safeJsonParse<string[]>(r.required_skills_json, []),
      matchAnalysis: safeJsonParse<JobApplicationRecord['matchAnalysis']>(
        r.match_analysis_json,
        {
          matchedSkills: [],
          partialSkills: [],
          missingSkills: [],
          transparencyNote: '',
        },
      ),
      status: r.status as JobApplicationRecord['status'],
      prepSchedule: safeJsonParse<JobApplicationRecord['prepSchedule']>(
        r.prep_schedule_json,
        [],
      ),
      updatedAt: String(r.updated_at),
    }));

    const intRows = this.sqlite
      .prepare('SELECT * FROM interview_sessions WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Record<string, unknown>[];
    const interviews: InterviewSessionRecord[] = intRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      jobId: r.job_id ? String(r.job_id) : null,
      roleTitle: String(r.role_title),
      mode: r.mode as InterviewSessionRecord['mode'],
      questions: safeJsonParse<InterviewSessionRecord['questions']>(r.questions_json, []),
      summaryFeedback: String(r.summary_feedback ?? ''),
      status: r.status as InterviewSessionRecord['status'],
      createdAt: String(r.created_at),
    }));

    const msgRows = this.sqlite
      .prepare('SELECT * FROM ai_conversations WHERE user_id = ? ORDER BY created_at ASC')
      .all(userId) as Record<string, unknown>[];
    const agentMessages: AgentMessageRecord[] = msgRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      role: r.role as AgentMessageRecord['role'],
      content: String(r.content),
      reasoning: safeJsonParse<string[]>(r.reasoning_json, []),
      proposedAction: safeJsonParse<AgentMessageRecord['proposedAction']>(
        r.proposed_action_json,
        null,
      ),
      actionStatus: r.action_status as AgentMessageRecord['actionStatus'],
      aiSource: (r.ai_source as AgentMessageRecord['aiSource']) ?? undefined,
      createdAt: String(r.created_at),
    }));

    const achRows = this.sqlite
      .prepare('SELECT * FROM achievements WHERE user_id = ? ORDER BY earned_at DESC')
      .all(userId) as Record<string, unknown>[];
    const achievements: AchievementRecord[] = achRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      title: String(r.title),
      category: String(r.category),
      description: String(r.description),
      earnedAt: String(r.earned_at),
    }));

    const ntfRows = this.sqlite
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20')
      .all(userId) as Record<string, unknown>[];
    const notifications: NotificationRecord[] = ntfRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      title: String(r.title),
      body: String(r.body),
      category: String(r.category),
      isRead: Boolean(r.is_read),
      actionTab: (r.action_tab as NotificationRecord['actionTab']) ?? 'overview',
      createdAt: String(r.created_at),
    }));

    const assessRows = this.sqlite
      .prepare('SELECT * FROM assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
      .all(userId) as Record<string, unknown>[];
    const assessments: AssessmentRecord[] = assessRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      assessmentType: r.assessment_type as AssessmentRecord['assessmentType'],
      targetSlug: String(r.target_slug),
      score: Number(r.score),
      maxScore: Number(r.max_score),
      summary: String(r.summary),
      recommendations: safeJsonParse<AssessmentRecord['recommendations']>(
        r.recommendations_json,
        [],
      ),
      createdAt: String(r.created_at),
    }));

    const activeSlug = primaryGoal?.slug ?? 'fullstack';
    const skillGaps = calculateSkillGaps(activeSlug, skills);
    const readiness = calculateCareerReadiness({
      goalSlug: primaryGoal?.slug ?? null,
      skills,
      milestones,
      projects,
      projectEvidence,
      resume,
      interviews,
      profile,
    });
    const nextBestAction = computeNextBestAction({
      profile,
      primaryGoal,
      skillGaps,
      milestones,
      projects,
      opportunities,
      resume,
    });
    const timeline = buildCareerTimeline({
      milestones,
      projects,
      achievements,
      opportunities,
    });

    return {
      user,
      profile,
      goals,
      primaryGoal,
      skills,
      skillGaps,
      readiness,
      nextBestAction,
      roadmap,
      milestones,
      learningResources,
      projects,
      projectEvidence,
      opportunities,
      resume,
      jobApplications,
      interviews,
      agentMessages,
      achievements,
      notifications,
      timeline,
      assessments,
    };
  }

  public exportUserData(userId: string): CareerIntelligenceGraphPayload | null {
    return this.getCareerIntelligenceGraph(userId);
  }

  public deleteUserAccount(userId: string): boolean {
    const res = this.sqlite.prepare('DELETE FROM users WHERE id = ?').run(userId);
    return Number(res.changes) > 0;
  }
}
