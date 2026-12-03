import express, { type NextFunction, type Request, type Response } from 'express';
import {
  analyzeResumeGrounding,
  extractSkillsFromJobDescription,
  getCareerBlueprint,
  matchJobRequirements,
  recommendCareers,
  simulateCareerSwitch,
} from '../shared/careerEngine.ts';
import type {
  AgentProposedAction,
  InterviewQuestionItem,
  ResumeRecord,
} from '../shared/types.ts';
import {
  agentChatSchema,
  agentConfirmSchema,
  conceptExplainSchema,
  discoveryAssessmentSchema,
  generateRoadmapSchema,
  interviewAnswerSchema,
  interviewStartSchema,
  jobAnalyzeSchema,
  jobStatusSchema,
  learningStatusSchema,
  loginSchema,
  milestoneStatusSchema,
  opportunityChecklistSchema,
  opportunitySaveSchema,
  profileUpdateSchema,
  projectCreateSchema,
  projectUpdateSchema,
  quizGenerateSchema,
  quizSubmitSchema,
  resumeUpdateSchema,
  selectGoalSchema,
  signupSchema,
} from '../shared/validation.ts';
import {
  evaluateInterviewAnswerWithAI,
  explainConceptWithAI,
  generateInterviewQuestionsWithAI,
  generateOpportunityPrepWithAI,
  generateRoadmapWithAI,
  generateSkillQuizWithAI,
  reviewProjectWithAI,
  runCareerAgentWithAI,
} from './aiService.ts';
import { type NextwardDatabase, uid } from './db.ts';
import {
  createRateLimiter,
  hashPassword,
  securityHeadersMiddleware,
  signSessionToken,
  type TokenPayload,
  verifyPassword,
  verifySessionToken,
} from './security.ts';
import {
  DEMO_STUDENT_EMAIL,
  ensureDemoStudentSeeded,
  seedCuratedOpportunities,
} from './seedDemo.ts';

export interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

export function createNextwardApp(db: NextwardDatabase) {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '1mb' }));

  const authLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 30,
    keyPrefix: 'auth',
  });
  const aiLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 40,
    keyPrefix: 'ai',
  });

  function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return;
    }
    const user = db.getUserById(payload.userId);
    if (!user) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }
    req.auth = payload;
    next();
  }

  // Health endpoint for Cloud Run & monitoring
  app.get('/api/health', (_req, res) => {
    try {
      db.sqlite.prepare('SELECT 1 as ok').get();
      res.json({
        status: 'ok',
        service: 'nextward-api',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
      });
    } catch {
      res.status(503).json({ status: 'error' });
    }
  });

  // --- Auth Routes ---
  app.post('/api/auth/signup', authLimiter, (req, res) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid registration data.',
      });
      return;
    }

    const existing = db.getUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = hashPassword(parsed.data.password);
    const user = db.createUser({
      email: parsed.data.email,
      passwordHash,
      fullName: parsed.data.fullName,
      isDemo: false,
    });
    seedCuratedOpportunities(db);

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      isDemo: false,
    });
    res.status(201).json({ token, user });
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid login credentials.',
      });
      return;
    }

    const found = db.getUserByEmail(parsed.data.email);
    if (!found || !verifyPassword(parsed.data.password, found.passwordHash)) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }

    const token = signSessionToken({
      userId: found.id,
      email: found.email,
      isDemo: found.isDemo,
    });
    res.json({
      token,
      user: {
        id: found.id,
        email: found.email,
        fullName: found.fullName,
        role: found.role,
        isDemo: found.isDemo,
        createdAt: found.createdAt,
      },
    });
  });

  app.post('/api/auth/demo', authLimiter, (_req, res) => {
    const demoUserId = ensureDemoStudentSeeded(db);
    const demoUser = db.getUserById(demoUserId);
    if (!demoUser) {
      res.status(500).json({ error: 'Unable to initialize demo sandbox.' });
      return;
    }
    const token = signSessionToken({
      userId: demoUser.id,
      email: demoUser.email,
      isDemo: true,
    });
    res.json({ token, user: demoUser });
  });

  app.post('/api/auth/demo/reset', requireAuth, (req: AuthedRequest, res) => {
    if (!req.auth?.isDemo) {
      res.status(403).json({ error: 'Demo reset is only available in Demo Mode.' });
      return;
    }
    const demoUser = db.getUserByEmail(DEMO_STUDENT_EMAIL);
    if (demoUser) {
      db.deleteUserAccount(demoUser.id);
    }
    const newId = ensureDemoStudentSeeded(db);
    const freshUser = db.getUserById(newId)!;
    const token = signSessionToken({
      userId: freshUser.id,
      email: freshUser.email,
      isDemo: true,
    });
    res.json({
      token,
      user: freshUser,
      graph: db.getCareerIntelligenceGraph(freshUser.id),
    });
  });

  // --- Career Intelligence Graph & Profile ---
  app.get('/api/graph', requireAuth, (req: AuthedRequest, res) => {
    seedCuratedOpportunities(db);
    const graph = db.getCareerIntelligenceGraph(req.auth!.userId);
    if (!graph) {
      res.status(404).json({ error: 'Student workspace not found.' });
      return;
    }
    res.json(graph);
  });

  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile payload.' });
      return;
    }

    const userId = req.auth!.userId;
    const current = db.getCareerIntelligenceGraph(userId);
    if (!current) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const data = parsed.data;
    const now = new Date().toISOString();

    if (data.fullName) {
      db.sqlite
        .prepare('UPDATE users SET full_name = ? WHERE id = ?')
        .run(data.fullName, userId);
    }

    db.sqlite
      .prepare(
        `UPDATE student_profiles SET
          academic_year = ?, major = ?, university = ?, weekly_hours = ?, bio = ?,
          linkedin_headline = ?, github_username = ?, interests_json = ?, strengths_json = ?,
          onboarding_completed = ?, updated_at = ?
         WHERE user_id = ?`,
      )
      .run(
        data.academicYear ?? current.profile.academicYear,
        data.major ?? current.profile.major,
        data.university ?? current.profile.university,
        data.weeklyHours ?? current.profile.weeklyHours,
        data.bio ?? current.profile.bio,
        data.linkedinHeadline ?? current.profile.linkedinHeadline,
        data.githubUsername ?? current.profile.githubUsername,
        JSON.stringify(data.interests ?? current.profile.interests),
        JSON.stringify(data.strengths ?? current.profile.strengths),
        data.onboardingCompleted !== undefined
          ? data.onboardingCompleted
            ? 1
            : 0
          : current.profile.onboardingCompleted
            ? 1
            : 0,
        now,
        userId,
      );

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  app.get('/api/profile/export', requireAuth, (req: AuthedRequest, res) => {
    const exported = db.exportUserData(req.auth!.userId);
    if (!exported) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.setHeader('Content-Disposition', 'attachment; filename="nextward-export.json"');
    res.json(exported);
  });

  app.delete('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    if (req.auth!.isDemo) {
      res.status(403).json({
        error: 'The shared Hackathon Demo account cannot be permanently deleted. Use Reset Demo instead.',
      });
      return;
    }
    const deleted = db.deleteUserAccount(req.auth!.userId);
    res.json({ deleted });
  });

  // --- Module 1: Discover ---
  app.post('/api/discover/assessment', requireAuth, (req: AuthedRequest, res) => {
    const parsed = discoveryAssessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid assessment data.' });
      return;
    }

    const userId = req.auth!.userId;
    const recs = recommendCareers({
      interests: parsed.data.interests,
      aptitudePreference: parsed.data.aptitudePreference,
      currentSkills: parsed.data.currentSkills,
      weeklyHours: parsed.data.weeklyHours,
    });

    const now = new Date().toISOString();
    db.sqlite
      .prepare(
        `UPDATE student_profiles SET
          academic_year = ?, weekly_hours = ?, interests_json = ?, onboarding_completed = 1, updated_at = ?
         WHERE user_id = ?`,
      )
      .run(
        parsed.data.academicYear,
        parsed.data.weeklyHours,
        JSON.stringify(parsed.data.interests),
        now,
        userId,
      );

    for (const sk of parsed.data.currentSkills) {
      db.upsertSkill({
        userId,
        name: sk.name,
        category: 'Assessed Input',
        targetLevel: 4,
        currentLevel: sk.level,
        evidenceType: 'self_reported',
      });
    }

    const topRec = recs[0];
    db.sqlite
      .prepare(
        'INSERT INTO assessments (id, user_id, assessment_type, target_slug, answers_json, score, max_score, summary, recommendations_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        uid('asm'),
        userId,
        'discovery',
        topRec?.slug ?? 'fullstack',
        JSON.stringify(parsed.data),
        topRec?.alignmentIndex ?? 70,
        100,
        `Top recommendation: ${topRec?.title ?? 'Full Stack Software Engineering'} (${topRec?.fitTier ?? 'Strong Alignment'}).`,
        JSON.stringify(recs),
        now,
      );

    db.addAchievement(
      userId,
      'Career Discovery Completed',
      'Discover',
      'Mapped interests, aptitude, and initial skills into explainable career recommendations.',
    );

    res.json({
      recommendations: recs,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  app.post('/api/discover/goal', requireAuth, (req: AuthedRequest, res) => {
    const parsed = selectGoalSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid career goal.' });
      return;
    }

    const userId = req.auth!.userId;
    const blueprint = getCareerBlueprint(parsed.data.slug);
    const now = new Date().toISOString();

    db.sqlite
      .prepare('UPDATE career_goals SET is_primary = 0 WHERE user_id = ?')
      .run(userId);

    const existingGoal = db.sqlite
      .prepare('SELECT id FROM career_goals WHERE user_id = ? AND slug = ?')
      .get(userId, blueprint.slug) as { id: string } | undefined;

    if (existingGoal) {
      db.sqlite
        .prepare('UPDATE career_goals SET is_primary = 1 WHERE id = ? AND user_id = ?')
        .run(existingGoal.id, userId);
    } else {
      db.sqlite
        .prepare(
          'INSERT INTO career_goals (id, user_id, slug, title, is_primary, rationale_json, target_timeline_weeks, created_at) VALUES (?, ?, ?, ?, 1, ?, 12, ?)',
        )
        .run(
          uid('gol'),
          userId,
          blueprint.slug,
          blueprint.title,
          JSON.stringify([
            `Selected ${blueprint.title} as your primary Career Intelligence Graph anchor.`,
            `Tracks ${blueprint.requiredSkills.length} core competencies and curated learning links.`,
          ]),
          now,
        );
    }

    if (parsed.data.weeklyHours) {
      db.sqlite
        .prepare('UPDATE student_profiles SET weekly_hours = ?, onboarding_completed = 1, updated_at = ? WHERE user_id = ?')
        .run(parsed.data.weeklyHours, now, userId);
    } else {
      db.sqlite
        .prepare('UPDATE student_profiles SET onboarding_completed = 1, updated_at = ? WHERE user_id = ?')
        .run(now, userId);
    }

    db.syncCuratedResourcesForUser(userId, blueprint.slug);

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  app.get('/api/discover/digital-twin', requireAuth, (req: AuthedRequest, res) => {
    const targetSlug = String(req.query.targetSlug ?? 'applied_ml');
    const graph = db.getCareerIntelligenceGraph(req.auth!.userId);
    if (!graph) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const simulation = simulateCareerSwitch({
      targetSlug,
      skills: graph.skills,
      projects: graph.projects,
      weeklyHours: graph.profile.weeklyHours,
    });
    res.json(simulation);
  });

  // --- Module 2: Roadmap ---
  app.post('/api/roadmap/generate', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = generateRoadmapSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid roadmap parameters.' });
      return;
    }

    const userId = req.auth!.userId;
    const blueprint = getCareerBlueprint(parsed.data.goalSlug);
    const now = new Date().toISOString();

    // Ensure primary goal exists
    let goalRow = db.sqlite
      .prepare('SELECT id FROM career_goals WHERE user_id = ? AND slug = ?')
      .get(userId, blueprint.slug) as { id: string } | undefined;

    if (!goalRow) {
      const newGoalId = uid('gol');
      db.sqlite
        .prepare('UPDATE career_goals SET is_primary = 0 WHERE user_id = ?')
        .run(userId);
      db.sqlite
        .prepare(
          'INSERT INTO career_goals (id, user_id, slug, title, is_primary, rationale_json, target_timeline_weeks, created_at) VALUES (?, ?, ?, ?, 1, ?, 12, ?)',
        )
        .run(
          newGoalId,
          userId,
          blueprint.slug,
          blueprint.title,
          JSON.stringify([`Generated dynamic roadmap for ${blueprint.title}.`]),
          now,
        );
      goalRow = { id: newGoalId };
    }

    db.sqlite
      .prepare('UPDATE student_profiles SET weekly_hours = ?, onboarding_completed = 1, updated_at = ? WHERE user_id = ?')
      .run(parsed.data.weeklyHours, now, userId);

    const graph = db.getCareerIntelligenceGraph(userId);
    const aiResult = await generateRoadmapWithAI({
      goalSlug: blueprint.slug,
      weeklyHours: parsed.data.weeklyHours,
      focusArea: parsed.data.focusArea,
      skills: graph?.skills ?? [],
    });

    // Replace previous roadmap for clean active state
    db.sqlite.prepare('DELETE FROM roadmaps WHERE user_id = ?').run(userId);

    const roadmapId = uid('rmp');
    db.sqlite
      .prepare(
        'INSERT INTO roadmaps (id, user_id, goal_id, title, weekly_hours, total_weeks, summary, generated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        roadmapId,
        userId,
        goalRow.id,
        aiResult.data.title,
        parsed.data.weeklyHours,
        aiResult.data.totalWeeks,
        aiResult.data.summary,
        aiResult.aiSource,
        now,
        now,
      );

    let prevId: string | null = null;
    aiResult.data.milestones.forEach((m, index) => {
      const msId = uid('mls');
      db.sqlite
        .prepare(
          `INSERT INTO milestones (
            id, roadmap_id, user_id, week_number, month_label, title, description, skill_name,
            prerequisite_id, daily_tasks_json, status, estimated_hours, completed_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        )
        .run(
          msId,
          roadmapId,
          userId,
          m.weekNumber,
          m.monthLabel,
          m.title,
          m.description,
          m.skillName,
          prevId,
          JSON.stringify(m.dailyTasks),
          index === 0 ? 'in_progress' : 'pending',
          m.estimatedHours,
        );
      prevId = msId;
    });

    db.syncCuratedResourcesForUser(userId, blueprint.slug);

    res.json({
      aiSource: aiResult.aiSource,
      aiNotice: aiResult.aiNotice,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  app.patch('/api/roadmap/milestones/:id', requireAuth, (req: AuthedRequest, res) => {
    const parsed = milestoneStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid milestone status.' });
      return;
    }

    const userId = req.auth!.userId;
    const ms = db.sqlite
      .prepare('SELECT * FROM milestones WHERE id = ? AND user_id = ?')
      .get(req.params.id, userId) as Record<string, unknown> | undefined;

    if (!ms) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }

    const now = new Date().toISOString();
    const completedAt = parsed.data.status === 'completed' ? now : null;
    db.sqlite
      .prepare('UPDATE milestones SET status = ?, completed_at = ? WHERE id = ? AND user_id = ?')
      .run(parsed.data.status, completedAt, req.params.id, userId);

    if (parsed.data.status === 'completed') {
      const skillName = String(ms.skill_name);
      db.upsertSkill({
        userId,
        name: skillName,
        category: 'Roadmap Skill',
        targetLevel: 4,
        currentLevel: 2,
        evidenceType: 'self_reported',
      });
      db.addAchievement(
        userId,
        `Milestone Completed: ${String(ms.title)}`,
        'Roadmap',
        `Completed week ${Number(ms.week_number)} milestone for ${skillName}.`,
      );
    }

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  // --- Module 3: Learn & Upskill ---
  app.patch('/api/learn/resources/:id', requireAuth, (req: AuthedRequest, res) => {
    const parsed = learningStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid learning status payload.' });
      return;
    }

    const userId = req.auth!.userId;
    const resource = db.sqlite
      .prepare('SELECT id FROM learning_resources WHERE id = ? AND user_id = ?')
      .get(req.params.id, userId);
    if (!resource) {
      res.status(404).json({ error: 'Learning resource not found.' });
      return;
    }

    const now = new Date().toISOString();
    const completedAt = parsed.data.status === 'completed' ? now : null;

    db.sqlite
      .prepare(
        `INSERT INTO learning_progress (id, user_id, resource_id, status, notes, completed_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, resource_id) DO UPDATE SET
           status = excluded.status,
           notes = COALESCE(excluded.notes, learning_progress.notes),
           completed_at = excluded.completed_at`,
      )
      .run(
        uid('lpr'),
        userId,
        req.params.id,
        parsed.data.status,
        parsed.data.notes ?? '',
        completedAt,
      );

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  app.post('/api/learn/explain', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = conceptExplainSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid concept request.' });
      return;
    }

    const graph = db.getCareerIntelligenceGraph(req.auth!.userId);
    const result = await explainConceptWithAI({
      concept: parsed.data.concept,
      difficulty: parsed.data.difficulty,
      goalTitle: graph?.primaryGoal?.title ?? 'Software Engineering',
    });

    res.json(result);
  });

  app.post('/api/learn/quiz/generate', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = quizGenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid quiz request.' });
      return;
    }
    const result = await generateSkillQuizWithAI(parsed.data);
    res.json(result);
  });

  app.post('/api/learn/quiz/submit', requireAuth, (req: AuthedRequest, res) => {
    const parsed = quizSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid quiz submission.' });
      return;
    }

    const userId = req.auth!.userId;
    const { skillName, correctCount, totalQuestions } = parsed.data;
    const pct = Math.round((correctCount / totalQuestions) * 100);
    const passed = pct >= 67;
    const now = new Date().toISOString();

    db.sqlite
      .prepare(
        'INSERT INTO assessments (id, user_id, assessment_type, target_slug, answers_json, score, max_score, summary, recommendations_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        uid('asm'),
        userId,
        'skill_quiz',
        skillName,
        JSON.stringify({ correctCount, totalQuestions }),
        correctCount,
        totalQuestions,
        passed
          ? `Passed ${skillName} assessment (${correctCount}/${totalQuestions}). Evidence upgraded to Assessment-Verified.`
          : `Scored ${correctCount}/${totalQuestions} on ${skillName}. Recommended revision before re-taking.`,
        '[]',
        now,
      );

    if (passed) {
      db.upsertSkill({
        userId,
        name: skillName,
        category: 'Assessed Competency',
        targetLevel: 4,
        currentLevel: 3,
        evidenceType: 'assessment_verified',
        incrementVerified: true,
      });
      db.addAchievement(
        userId,
        `${skillName} Assessment Verified`,
        'Learn & Upskill',
        `Scored ${pct}% on the ${skillName} knowledge check.`,
      );
    }

    res.json({
      passed,
      scorePct: pct,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  // --- Module 4: Build & Showcase ---
  app.post('/api/projects', requireAuth, (req: AuthedRequest, res) => {
    const parsed = projectCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid project payload.' });
      return;
    }

    const userId = req.auth!.userId;
    const graph = db.getCareerIntelligenceGraph(userId);
    const now = new Date().toISOString();
    const projectId = uid('prj');

    db.sqlite
      .prepare(
        `INSERT INTO projects (
          id, user_id, goal_id, title, summary, difficulty, tech_stack_json, milestones_json,
          skill_mappings_json, repo_url, live_url, status, ai_feedback_json, created_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'in_progress', NULL, ?, NULL)`,
      )
      .run(
        projectId,
        userId,
        graph?.primaryGoal?.id ?? null,
        parsed.data.title,
        parsed.data.summary,
        parsed.data.difficulty,
        JSON.stringify(parsed.data.techStack),
        JSON.stringify(parsed.data.milestones.map((m) => ({ title: m, done: false }))),
        JSON.stringify(parsed.data.skillMappings),
        parsed.data.repoUrl ?? '',
        now,
      );

    res.status(201).json({
      projectId,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  app.patch('/api/projects/:id', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = projectUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid project update.' });
      return;
    }

    const userId = req.auth!.userId;
    const existingRow = db.sqlite
      .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(req.params.id, userId) as Record<string, unknown> | undefined;

    if (!existingRow) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const graph = db.getCareerIntelligenceGraph(userId);
    const currentProj = graph?.projects.find((p) => p.id === req.params.id);
    if (!currentProj) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const nextStatus = parsed.data.status ?? currentProj.status;
    const nextMilestones = parsed.data.milestones ?? currentProj.milestones;
    const nextRepoUrl =
      parsed.data.repoUrl !== undefined ? parsed.data.repoUrl : currentProj.repoUrl;
    const nextLiveUrl =
      parsed.data.liveUrl !== undefined ? parsed.data.liveUrl : currentProj.liveUrl;
    const now = new Date().toISOString();

    let aiFeedback = currentProj.aiFeedback;
    let aiNotice: string | undefined;

    if (nextStatus === 'completed' && currentProj.status !== 'completed') {
      const review = await reviewProjectWithAI({
        project: {
          ...currentProj,
          milestones: nextMilestones,
          repoUrl: nextRepoUrl,
          status: 'completed',
        },
        submissionNotes: parsed.data.submissionNotes,
      });
      aiFeedback = {
        ...review.data,
        source: review.aiSource,
      };
      aiNotice = review.aiNotice;

      // Interconnected Graph Upgrade: Project -> Evidence -> Skills -> Achievements -> Notification
      for (const skillName of currentProj.skillMappings) {
        db.upsertSkill({
          userId,
          name: skillName,
          category: 'Project Verified',
          targetLevel: 4,
          currentLevel: 4,
          evidenceType: 'project_demonstrated',
          incrementVerified: true,
        });

        const existingEv = db.sqlite
          .prepare('SELECT id FROM project_evidence WHERE user_id = ? AND project_id = ? AND skill_name = ?')
          .get(userId, currentProj.id, skillName);
        if (!existingEv) {
          db.sqlite
            .prepare(
              'INSERT INTO project_evidence (id, user_id, project_id, skill_name, evidence_summary, verification_source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            )
            .run(
              uid('pev'),
              userId,
              currentProj.id,
              skillName,
              `Demonstrated ${skillName} in completed project "${currentProj.title}".`,
              nextRepoUrl ? 'github_linked_submission' : 'project_submission',
              now,
            );
        }
      }

      db.addAchievement(
        userId,
        `Shipped: ${currentProj.title}`,
        'Build & Showcase',
        `Demonstrated ${currentProj.skillMappings.join(', ')} and upgraded career readiness.`,
      );
      db.addNotification(
        userId,
        'Project Evidence Added',
        `"${currentProj.title}" upgraded ${currentProj.skillMappings.join(', ')} to Project-Demonstrated Evidence.`,
        'project',
        'identity',
      );
    }

    db.sqlite
      .prepare(
        `UPDATE projects SET
          status = ?, milestones_json = ?, repo_url = ?, live_url = ?, ai_feedback_json = ?, completed_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .run(
        nextStatus,
        JSON.stringify(nextMilestones),
        nextRepoUrl,
        nextLiveUrl,
        aiFeedback ? JSON.stringify(aiFeedback) : null,
        nextStatus === 'completed' ? currentProj.completedAt ?? now : null,
        req.params.id,
        userId,
      );

    res.json({
      aiNotice,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  // --- Module 5: Opportunities ---
  app.post('/api/opportunities/save', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = opportunitySaveSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid opportunity request.' });
      return;
    }

    const userId = req.auth!.userId;
    const graph = db.getCareerIntelligenceGraph(userId);
    const opportunity = graph?.opportunities.find(
      (o) => o.id === parsed.data.opportunityId,
    );
    if (!opportunity) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }

    const prep = await generateOpportunityPrepWithAI({
      opportunity,
      goalTitle: graph?.primaryGoal?.title ?? 'Software Engineering',
      skills: graph?.skills ?? [],
    });

    const now = new Date().toISOString();
    const checklistItems = prep.data.checklist.map((label) => ({
      label,
      done: false,
    }));

    db.sqlite
      .prepare(
        `INSERT INTO saved_opportunities (id, user_id, opportunity_id, application_status, prep_plan_json, checklist_json, saved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, opportunity_id) DO UPDATE SET
           application_status = excluded.application_status`,
      )
      .run(
        uid('sop'),
        userId,
        opportunity.id,
        parsed.data.applicationStatus ?? 'preparing',
        JSON.stringify(prep.data.prepPlan),
        JSON.stringify(checklistItems),
        now,
      );

    res.json({
      aiSource: prep.aiSource,
      aiNotice: prep.aiNotice,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  app.patch('/api/opportunities/:opportunityId/checklist', requireAuth, (req: AuthedRequest, res) => {
    const parsed = opportunityChecklistSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid checklist update.' });
      return;
    }

    const userId = req.auth!.userId;
    const existing = db.sqlite
      .prepare('SELECT id FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?')
      .get(userId, req.params.opportunityId);
    if (!existing) {
      res.status(404).json({ error: 'Saved opportunity not found.' });
      return;
    }

    if (parsed.data.applicationStatus) {
      db.sqlite
        .prepare(
          'UPDATE saved_opportunities SET checklist_json = ?, application_status = ? WHERE user_id = ? AND opportunity_id = ?',
        )
        .run(
          JSON.stringify(parsed.data.checklist),
          parsed.data.applicationStatus,
          userId,
          req.params.opportunityId,
        );
    } else {
      db.sqlite
        .prepare(
          'UPDATE saved_opportunities SET checklist_json = ? WHERE user_id = ? AND opportunity_id = ?',
        )
        .run(JSON.stringify(parsed.data.checklist), userId, req.params.opportunityId);
    }

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  // --- Module 6: Professional Identity ---
  app.post('/api/identity/generate-resume', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.userId;
    const graph = db.getCareerIntelligenceGraph(userId);
    if (!graph) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const targetRole =
      typeof req.body?.targetRole === 'string' && req.body.targetRole.trim().length >= 2
        ? req.body.targetRole.trim().slice(0, 120)
        : `${graph.primaryGoal?.title ?? 'Software Engineering'} Intern`;

    const completedProjects = graph.projects.filter((p) => p.status === 'completed');
    const demonstrated = graph.skills
      .filter((s) => s.evidenceType === 'project_demonstrated')
      .map((s) => s.name);
    const assessed = graph.skills
      .filter((s) => s.evidenceType === 'assessment_verified')
      .map((s) => s.name);
    const selfReported = graph.skills
      .filter((s) => s.evidenceType === 'self_reported')
      .map((s) => s.name);

    const sections: ResumeRecord['sections'] = {
      education: {
        institution: graph.profile.university || 'University (Update in Profile)',
        degree: `B.S. in ${graph.profile.major}`,
        graduationYear: '2029',
        relevantCoursework: ['Data Structures & Foundations', 'Web & Systems Engineering'],
      },
      experienceAndProjects: completedProjects.map((p) => ({
        title: p.title,
        context: `${p.difficulty.toUpperCase()} · Verified Portfolio Project`,
        bullets: [
          p.summary,
          `Applied ${p.techStack.join(', ')} and mapped verified evidence to ${p.skillMappings.join(', ')}.`,
        ],
        groundedProjectId: p.id,
      })),
      skillsByEvidence: {
        demonstrated,
        assessed,
        selfReported,
      },
    };

    const summaryBio = `${graph.profile.academicYear} ${graph.profile.major} student targeting ${targetRole}. ${
      demonstrated.length > 0
        ? `Demonstrated practical experience in ${demonstrated.join(', ')} through completed software projects.`
        : 'Actively building foundational projects and verified technical assessments.'
    }`;

    const atsAudit = analyzeResumeGrounding({
      targetRole,
      summaryBio,
      sections,
      skills: graph.skills,
      projects: graph.projects,
    });

    const suggestions: string[] = [];
    if (completedProjects.length === 0) {
      suggestions.push(
        'Complete at least one project in Build & Showcase so your resume includes concrete, grounded project bullets.',
      );
    }
    if (atsAudit.missingKeywords.length > 0) {
      suggestions.push(
        `Build verified evidence in ${atsAudit.missingKeywords.slice(0, 2).join(' and ')} to strengthen ATS keyword coverage honestly.`,
      );
    }

    const now = new Date().toISOString();
    const existing = db.sqlite
      .prepare('SELECT id FROM resumes WHERE user_id = ? LIMIT 1')
      .get(userId) as { id: string } | undefined;

    if (existing) {
      db.sqlite
        .prepare(
          'UPDATE resumes SET title = ?, target_role = ?, summary_bio = ?, ats_audit_json = ?, sections_json = ?, suggestions_json = ?, updated_at = ? WHERE id = ? AND user_id = ?',
        )
        .run(
          `${graph.user.fullName} — ${targetRole}`,
          targetRole,
          summaryBio,
          JSON.stringify(atsAudit),
          JSON.stringify(sections),
          JSON.stringify(suggestions),
          now,
          existing.id,
          userId,
        );
    } else {
      db.sqlite
        .prepare(
          'INSERT INTO resumes (id, user_id, title, target_role, summary_bio, ats_audit_json, sections_json, suggestions_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          uid('rsm'),
          userId,
          `${graph.user.fullName} — ${targetRole}`,
          targetRole,
          summaryBio,
          JSON.stringify(atsAudit),
          JSON.stringify(sections),
          JSON.stringify(suggestions),
          now,
        );
    }

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  app.put('/api/identity/resume', requireAuth, (req: AuthedRequest, res) => {
    const parsed = resumeUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid resume payload.' });
      return;
    }

    const userId = req.auth!.userId;
    const graph = db.getCareerIntelligenceGraph(userId);
    if (!graph) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const atsAudit = analyzeResumeGrounding({
      targetRole: parsed.data.targetRole,
      summaryBio: parsed.data.summaryBio,
      sections: parsed.data.sections,
      skills: graph.skills,
      projects: graph.projects,
    });

    const suggestions: string[] = [...atsAudit.groundingWarnings];
    if (atsAudit.missingKeywords.length > 0) {
      suggestions.push(
        `Role alignment gaps to close via projects/quizzes: ${atsAudit.missingKeywords.join(', ')}.`,
      );
    }

    const now = new Date().toISOString();
    const existing = db.sqlite
      .prepare('SELECT id FROM resumes WHERE user_id = ? LIMIT 1')
      .get(userId) as { id: string } | undefined;

    if (existing) {
      db.sqlite
        .prepare(
          'UPDATE resumes SET title = ?, target_role = ?, summary_bio = ?, ats_audit_json = ?, sections_json = ?, suggestions_json = ?, updated_at = ? WHERE id = ? AND user_id = ?',
        )
        .run(
          parsed.data.title,
          parsed.data.targetRole,
          parsed.data.summaryBio,
          JSON.stringify(atsAudit),
          JSON.stringify(parsed.data.sections),
          JSON.stringify(suggestions),
          now,
          existing.id,
          userId,
        );
    } else {
      db.sqlite
        .prepare(
          'INSERT INTO resumes (id, user_id, title, target_role, summary_bio, ats_audit_json, sections_json, suggestions_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          uid('rsm'),
          userId,
          parsed.data.title,
          parsed.data.targetRole,
          parsed.data.summaryBio,
          JSON.stringify(atsAudit),
          JSON.stringify(parsed.data.sections),
          JSON.stringify(suggestions),
          now,
        );
    }

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  // --- Module 7: Internships, Jobs & Mock Interviews ---
  app.post('/api/jobs/analyze', requireAuth, (req: AuthedRequest, res) => {
    const parsed = jobAnalyzeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid job description.' });
      return;
    }

    const userId = req.auth!.userId;
    const graph = db.getCareerIntelligenceGraph(userId);
    const requiredSkills = extractSkillsFromJobDescription(parsed.data.jobDescription);
    const matchAnalysis = matchJobRequirements(requiredSkills, graph?.skills ?? []);

    const prepSchedule = [
      {
        week: 'Week 1',
        focus: matchAnalysis.missingSkills[0] ?? matchAnalysis.partialSkills[0] ?? 'Core Foundations',
        action: 'Complete targeted learning module and verification quiz in Learn & Upskill',
      },
      {
        week: 'Week 2',
        focus: 'Project Evidence & Tailoring',
        action: 'Link completed project bullets to this role in Professional Identity',
      },
      {
        week: 'Week 3',
        focus: 'Interview Readiness',
        action: `Complete a mixed technical + behavioral mock interview for ${parsed.data.roleTitle}`,
      },
    ];

    const now = new Date().toISOString();
    const jobId = uid('job');
    db.sqlite
      .prepare(
        `INSERT INTO job_applications (
          id, user_id, role_title, company, location, listing_type, job_description,
          required_skills_json, match_analysis_json, status, prep_schedule_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        jobId,
        userId,
        parsed.data.roleTitle,
        parsed.data.company,
        parsed.data.location,
        'user_added',
        parsed.data.jobDescription,
        JSON.stringify(requiredSkills),
        JSON.stringify(matchAnalysis),
        'preparing',
        JSON.stringify(prepSchedule),
        now,
      );

    res.status(201).json({
      jobId,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  app.patch('/api/jobs/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const parsed = jobStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid job application status.' });
      return;
    }

    const userId = req.auth!.userId;
    const existing = db.sqlite
      .prepare('SELECT id FROM job_applications WHERE id = ? AND user_id = ?')
      .get(req.params.id, userId);
    if (!existing) {
      res.status(404).json({ error: 'Job record not found.' });
      return;
    }

    db.sqlite
      .prepare('UPDATE job_applications SET status = ?, updated_at = ? WHERE id = ? AND user_id = ?')
      .run(parsed.data.status, new Date().toISOString(), req.params.id, userId);

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  app.post('/api/interviews/start', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = interviewStartSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid mock interview request.' });
      return;
    }

    const userId = req.auth!.userId;
    let jobDescription: string | undefined;
    if (parsed.data.jobId) {
      const job = db.sqlite
        .prepare('SELECT job_description FROM job_applications WHERE id = ? AND user_id = ?')
        .get(parsed.data.jobId, userId) as { job_description: string } | undefined;
      jobDescription = job?.job_description;
    }

    const qRes = await generateInterviewQuestionsWithAI({
      roleTitle: parsed.data.roleTitle,
      mode: parsed.data.mode,
      jobDescription,
    });

    const sessionId = uid('int');
    const now = new Date().toISOString();
    db.sqlite
      .prepare(
        'INSERT INTO interview_sessions (id, user_id, job_id, role_title, mode, questions_json, summary_feedback, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        sessionId,
        userId,
        parsed.data.jobId ?? null,
        parsed.data.roleTitle,
        parsed.data.mode,
        JSON.stringify(qRes.data),
        '',
        'active',
        now,
      );

    res.status(201).json({
      sessionId,
      aiSource: qRes.aiSource,
      aiNotice: qRes.aiNotice,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  app.post('/api/interviews/:id/answer', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = interviewAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Answer must be at least 10 characters.' });
      return;
    }

    const userId = req.auth!.userId;
    const row = db.sqlite
      .prepare('SELECT * FROM interview_sessions WHERE id = ? AND user_id = ?')
      .get(req.params.id, userId) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Interview session not found.' });
      return;
    }

    const questions = JSON.parse(String(row.questions_json)) as InterviewQuestionItem[];
    const idx = questions.findIndex((q) => q.id === parsed.data.questionId);
    if (idx === -1) {
      res.status(404).json({ error: 'Question not found in session.' });
      return;
    }

    const evalRes = await evaluateInterviewAnswerWithAI({
      roleTitle: String(row.role_title),
      question: questions[idx],
      answer: parsed.data.answer,
    });

    questions[idx] = {
      ...questions[idx],
      userAnswer: parsed.data.answer,
      feedback: evalRes.data,
    };

    const allAnswered = questions.every((q) => Boolean(q.userAnswer));
    const status = allAnswered ? 'completed' : 'active';
    const summaryFeedback = allAnswered
      ? `Completed ${questions.length} ${String(row.mode)} prompts for ${String(row.role_title)}. Review improvement frameworks above and connect gaps back to your roadmap.`
      : String(row.summary_feedback ?? '');

    db.sqlite
      .prepare('UPDATE interview_sessions SET questions_json = ?, status = ?, summary_feedback = ? WHERE id = ? AND user_id = ?')
      .run(JSON.stringify(questions), status, summaryFeedback, req.params.id, userId);

    if (allAnswered) {
      db.addAchievement(
        userId,
        `Mock Interview Completed: ${String(row.role_title)}`,
        'Internships & Jobs',
        'Completed all prompts in a structured mock interview session.',
      );
    }

    res.json({
      aiSource: evalRes.aiSource,
      aiNotice: evalRes.aiNotice,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  // --- Module 8: Connected AI Career Agent ---
  app.post('/api/agent/chat', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    const parsed = agentChatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Message is required.' });
      return;
    }

    const userId = req.auth!.userId;
    const graph = db.getCareerIntelligenceGraph(userId);
    if (!graph) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const userMsgId = uid('msg');
    const now = new Date().toISOString();
    db.sqlite
      .prepare(
        'INSERT INTO ai_conversations (id, user_id, role, content, reasoning_json, proposed_action_json, action_status, ai_source, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?, NULL, ?)',
      )
      .run(userMsgId, userId, 'user', parsed.data.message, '[]', 'none', now);

    const agentRes = await runCareerAgentWithAI({
      userMessage: parsed.data.message,
      graph,
    });

    const assistantMsgId = uid('msg');
    const actionStatus = agentRes.data.proposedAction ? 'pending_approval' : 'none';
    db.sqlite
      .prepare(
        'INSERT INTO ai_conversations (id, user_id, role, content, reasoning_json, proposed_action_json, action_status, ai_source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        assistantMsgId,
        userId,
        'assistant',
        agentRes.data.content,
        JSON.stringify(agentRes.data.reasoning),
        agentRes.data.proposedAction ? JSON.stringify(agentRes.data.proposedAction) : null,
        actionStatus,
        agentRes.aiSource,
        new Date().toISOString(),
      );

    res.json({
      aiSource: agentRes.aiSource,
      aiNotice: agentRes.aiNotice,
      graph: db.getCareerIntelligenceGraph(userId),
    });
  });

  app.post('/api/agent/confirm', requireAuth, (req: AuthedRequest, res) => {
    const parsed = agentConfirmSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid confirmation payload.' });
      return;
    }

    const userId = req.auth!.userId;
    const msgRow = db.sqlite
      .prepare('SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?')
      .get(parsed.data.messageId, userId) as Record<string, unknown> | undefined;

    if (!msgRow || !msgRow.proposed_action_json) {
      res.status(404).json({ error: 'Pending action proposal not found.' });
      return;
    }
    if (msgRow.action_status !== 'pending_approval') {
      res.status(400).json({ error: 'This action proposal has already been resolved.' });
      return;
    }

    if (parsed.data.decision === 'reject') {
      db.sqlite
        .prepare("UPDATE ai_conversations SET action_status = 'rejected' WHERE id = ? AND user_id = ?")
        .run(parsed.data.messageId, userId);
      res.json(db.getCareerIntelligenceGraph(userId));
      return;
    }

    const action = JSON.parse(String(msgRow.proposed_action_json)) as AgentProposedAction;
    const graph = db.getCareerIntelligenceGraph(userId)!;
    const now = new Date().toISOString();

    if (action.actionType === 'add_roadmap_milestone' && graph.roadmap) {
      const nextWeek =
        Math.max(...graph.milestones.map((m) => m.weekNumber), 0) + 2;
      const skillName =
        typeof action.payload.milestoneSkill === 'string' && action.payload.milestoneSkill
          ? action.payload.milestoneSkill
          : graph.skillGaps[0]?.skillName ?? 'Automated Testing';
      const title =
        typeof action.payload.milestoneTitle === 'string' && action.payload.milestoneTitle
          ? action.payload.milestoneTitle
          : `${skillName} Practical Sprint`;

      db.sqlite
        .prepare(
          `INSERT INTO milestones (
            id, roadmap_id, user_id, week_number, month_label, title, description, skill_name,
            prerequisite_id, daily_tasks_json, status, estimated_hours, completed_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 'pending', 6, NULL)`,
        )
        .run(
          uid('mls'),
          graph.roadmap.id,
          userId,
          nextWeek,
          `Month ${Math.floor((nextWeek - 1) / 4) + 1}`,
          title,
          `Approved AI Career Agent milestone targeting ${skillName}.`,
          skillName,
          JSON.stringify([
            `Review core ${skillName} patterns`,
            `Complete one scoped implementation exercise`,
          ]),
        );
    } else if (action.actionType === 'create_project_plan') {
      const skillName =
        typeof action.payload.milestoneSkill === 'string' && action.payload.milestoneSkill
          ? action.payload.milestoneSkill
          : graph.skillGaps[0]?.skillName ?? 'SQL & Data Modeling';
      const title =
        typeof action.payload.projectTitle === 'string' && action.payload.projectTitle
          ? action.payload.projectTitle
          : `${skillName} Verification App`;
      const summary =
        typeof action.payload.projectSummary === 'string' && action.payload.projectSummary
          ? action.payload.projectSummary
          : `Scoped portfolio build created with Career Agent to verify ${skillName}.`;

      db.sqlite
        .prepare(
          `INSERT INTO projects (
            id, user_id, goal_id, title, summary, difficulty, tech_stack_json, milestones_json,
            skill_mappings_json, repo_url, live_url, status, ai_feedback_json, created_at, completed_at
          ) VALUES (?, ?, ?, ?, ?, 'intermediate', ?, ?, ?, '', '', 'planned', NULL, ?, NULL)`,
        )
        .run(
          uid('prj'),
          userId,
          graph.primaryGoal?.id ?? null,
          title,
          summary,
          JSON.stringify([skillName, 'TypeScript']),
          JSON.stringify([
            { title: `Design ${skillName} architecture`, done: false },
            { title: 'Implement core workflow and tests', done: false },
          ]),
          JSON.stringify([skillName]),
          now,
        );
    } else if (action.actionType === 'tailor_resume_summary' && graph.resume) {
      const summary =
        typeof action.payload.resumeSummary === 'string' && action.payload.resumeSummary
          ? action.payload.resumeSummary
          : graph.resume.summaryBio;
      db.sqlite
        .prepare('UPDATE resumes SET summary_bio = ?, updated_at = ? WHERE id = ? AND user_id = ?')
        .run(summary, now, graph.resume.id, userId);
    }

    db.sqlite
      .prepare("UPDATE ai_conversations SET action_status = 'approved' WHERE id = ? AND user_id = ?")
      .run(parsed.data.messageId, userId);

    db.addNotification(
      userId,
      'Career Agent Action Applied',
      action.summary,
      'agent',
      action.actionType === 'create_project_plan'
        ? 'build'
        : action.actionType === 'tailor_resume_summary'
          ? 'identity'
          : 'roadmap',
    );

    res.json(db.getCareerIntelligenceGraph(userId));
  });

  app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    db.sqlite
      .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.auth!.userId);
    res.json(db.getCareerIntelligenceGraph(req.auth!.userId));
  });

  // Safe JSON error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'An internal server error occurred.' });
  });

  return app;
}
