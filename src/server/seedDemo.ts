import {
  buildDeterministicRoadmapMilestones,
  matchJobRequirements,
} from '../shared/careerEngine.ts';
import type { NextwardDatabase } from './db.ts';
import { uid } from './db.ts';
import { hashPassword } from './security.ts';

export const DEMO_STUDENT_EMAIL = 'maya.lin@demo.nextward.edu';

function futureIsoDate(daysAhead: number): string {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

export function seedCuratedOpportunities(db: NextwardDatabase): void {
  const catalog = [
    {
      id: 'opp_sample_civic_hack',
      title: 'Civic Tech & Campus Accessibility Hackathon (Curated Sample)',
      organizer: 'University Open Innovation Collective (Sample)',
      category: 'hackathon',
      deadline: futureIsoDate(11),
      eligibility: 'Undergraduate & first-year students · Teams of 1–4',
      locationMode: 'Hybrid / Online Submission',
      description:
        'Build practical software tools improving campus accessibility, transit clarity, or student academic workflows.',
      skills: ['TypeScript', 'React', 'SQL & Data Modeling'],
      url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility',
      listingType: 'curated_sample',
    },
    {
      id: 'opp_verified_google_oss',
      title: 'Google Summer of Code — Beginner Contributor Prep Guide',
      organizer: 'Google Open Source',
      category: 'open_source',
      deadline: futureIsoDate(42),
      eligibility: '18+ university students & beginner open-source contributors',
      locationMode: 'Remote Worldwide',
      description:
        'Verified annual open-source mentorship program connecting students with mentoring organizations. Review official timelines before applying.',
      skills: ['Git & Cloud Deployment', 'TypeScript', 'Python', 'Automated Testing'],
      url: 'https://summerofcode.withgoogle.com/',
      listingType: 'verified_program',
    },
    {
      id: 'opp_verified_github_education',
      title: 'GitHub Student Developer Pack & Campus Programs',
      organizer: 'GitHub Education',
      category: 'certification',
      deadline: futureIsoDate(120),
      eligibility: 'Enrolled university/high-school students with academic verification',
      locationMode: 'Online',
      description:
        'Verified student developer resource bundle offering cloud credits, developer tooling, and GitHub Foundations preparation.',
      skills: ['Git & Cloud Deployment', 'Node.js & Express'],
      url: 'https://education.github.com/pack',
      listingType: 'verified_program',
    },
    {
      id: 'opp_sample_ml_workshop',
      title: 'Applied Evaluation & Responsible AI Workshop Series (Curated Sample)',
      organizer: 'Student Data & Systems Guild (Sample)',
      category: 'workshop',
      deadline: futureIsoDate(19),
      eligibility: 'First & second-year STEM undergraduates',
      locationMode: 'Live Remote Workshop',
      description:
        'Hands-on weekend lab covering structured LLM outputs, precision/recall benchmarking, and prompt safety boundaries.',
      skills: ['Python', 'Model Evaluation & Metrics', 'LLM & Prompt Engineering'],
      url: 'https://developers.google.com/machine-learning/crash-course',
      listingType: 'curated_sample',
    },
    {
      id: 'opp_verified_mlh',
      title: 'Major League Hacking (MLH) Global Hackathon Season',
      organizer: 'Major League Hacking',
      category: 'competition',
      deadline: futureIsoDate(30),
      eligibility: 'Students worldwide · Check specific event page for live dates',
      locationMode: 'In-Person & Digital Events',
      description:
        'Verified student hackathon league hosting weekend buildathons focused on web engineering, security, and hardware.',
      skills: ['React', 'Node.js & Express', 'Git & Cloud Deployment'],
      url: 'https://mlh.io/seasons/2026/events',
      listingType: 'verified_program',
    },
    {
      id: 'opp_sample_security_scholar',
      title: 'Undergraduate AppSec Micro-Grant & Mentorship Cohort (Curated Sample)',
      organizer: 'Academic Security Alliance (Sample)',
      category: 'scholarship',
      deadline: futureIsoDate(26),
      eligibility: 'Full-time CS/Cybersecurity undergraduates with 1+ public repo',
      locationMode: 'Remote Stipend Program',
      description:
        'Sample scholarship program demonstrating eligibility filtering, skill readiness checks, and preparation checklists.',
      skills: ['Security Fundamentals', 'Node.js & Express', 'Automated Testing'],
      url: 'https://owasp.org/www-project-top-ten/',
      listingType: 'curated_sample',
    },
    {
      id: 'opp_sample_cloud_conf',
      title: 'Student Cloud Architecture Lightning Talks (Curated Sample)',
      organizer: 'Campus Cloud Builders Chapter (Sample)',
      category: 'conference',
      deadline: futureIsoDate(35),
      eligibility: 'All undergraduate students',
      locationMode: 'Virtual Track',
      description:
        'Submit a 5-minute architecture walkthrough showing how you containerized and tested a student project.',
      skills: ['Git & Cloud Deployment', 'Linux & Networking'],
      url: 'https://docs.docker.com/get-started/',
      listingType: 'curated_sample',
    },
    {
      id: 'opp_sample_innovation_fellow',
      title: 'First-Year Product Innovation Builder Track (Curated Sample)',
      organizer: 'Campus Venture & Engineering Lab (Sample)',
      category: 'innovation',
      deadline: futureIsoDate(16),
      eligibility: 'First-year & sophomore builders',
      locationMode: 'Hybrid',
      description:
        'Eight-week cohort turning early campus utility prototypes into user-tested software releases.',
      skills: ['React', 'TypeScript', 'SQL & Data Modeling'],
      url: 'https://react.dev/learn',
      listingType: 'curated_sample',
    },
  ];

  const stmt = db.sqlite.prepare(
    `INSERT OR REPLACE INTO opportunities (
      id, title, organizer, category, deadline, eligibility, location_mode, description, skills_json, url, listing_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (const opp of catalog) {
    stmt.run(
      opp.id,
      opp.title,
      opp.organizer,
      opp.category,
      opp.deadline,
      opp.eligibility,
      opp.locationMode,
      opp.description,
      JSON.stringify(opp.skills),
      opp.url,
      opp.listingType,
    );
  }
}

export function ensureDemoStudentSeeded(db: NextwardDatabase): string {
  seedCuratedOpportunities(db);
  const existing = db.getUserByEmail(DEMO_STUDENT_EMAIL);
  if (existing) return existing.id;

  const demoPasswordHash = hashPassword('DemoStudent!2026');
  const demoUser = db.createUser({
    email: DEMO_STUDENT_EMAIL,
    passwordHash: demoPasswordHash,
    fullName: 'Maya Lin',
    isDemo: true,
  });

  const now = new Date().toISOString();

  db.sqlite
    .prepare(
      `UPDATE student_profiles SET
        academic_year = ?, major = ?, university = ?, weekly_hours = ?, bio = ?,
        linkedin_headline = ?, github_username = ?, interests_json = ?, strengths_json = ?,
        avatar_url = ?, onboarding_completed = 1, updated_at = ?
       WHERE user_id = ?`,
    )
    .run(
      '1st Year Undergraduate',
      'Computer Science',
      'Pacific State University (Demo)',
      12,
      'First-year Computer Science student focused on building accessible full-stack web tools and learning reliable backend data modeling.',
      '1st-Year CS Student | Building TypeScript, React & SQL Web Applications',
      'maya-lin-demo',
      JSON.stringify(['web apps', 'product design', 'databases', 'hackathons']),
      JSON.stringify(['Structured debugging', 'Rapid prototyping', 'Clear documentation']),
      '/src/assets/images/student_avatar_maya_1796275969873.jpg',
      now,
      demoUser.id,
    );

  // Goal
  const goalId = uid('gol');
  db.sqlite
    .prepare(
      'INSERT INTO career_goals (id, user_id, slug, title, is_primary, rationale_json, target_timeline_weeks, created_at) VALUES (?, ?, ?, ?, 1, ?, 12, ?)',
    )
    .run(
      goalId,
      demoUser.id,
      'fullstack',
      'Full Stack Software Engineering',
      JSON.stringify([
        'Aligns with your product-oriented problem solving preference.',
        'Connects directly to your interests in web apps, product design, and hackathons.',
        'Builds cleanly on your early TypeScript and React coursework.',
      ]),
      now,
    );

  // Skills across all 3 evidence tiers
  db.upsertSkill({
    userId: demoUser.id,
    name: 'TypeScript',
    category: 'Language',
    targetLevel: 4,
    currentLevel: 3,
    evidenceType: 'project_demonstrated',
    incrementVerified: true,
  });
  db.upsertSkill({
    userId: demoUser.id,
    name: 'React',
    category: 'Frontend',
    targetLevel: 4,
    currentLevel: 3,
    evidenceType: 'project_demonstrated',
    incrementVerified: true,
  });
  db.upsertSkill({
    userId: demoUser.id,
    name: 'SQL & Data Modeling',
    category: 'Database',
    targetLevel: 4,
    currentLevel: 2,
    evidenceType: 'assessment_verified',
    incrementVerified: true,
  });
  db.upsertSkill({
    userId: demoUser.id,
    name: 'Node.js & Express',
    category: 'Backend',
    targetLevel: 4,
    currentLevel: 2,
    evidenceType: 'self_reported',
  });
  db.upsertSkill({
    userId: demoUser.id,
    name: 'Automated Testing',
    category: 'Quality',
    targetLevel: 3,
    currentLevel: 1,
    evidenceType: 'self_reported',
  });

  // Assessment record
  db.sqlite
    .prepare(
      'INSERT INTO assessments (id, user_id, assessment_type, target_slug, answers_json, score, max_score, summary, recommendations_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      uid('asm'),
      demoUser.id,
      'discovery',
      'fullstack',
      JSON.stringify({ aptitudePreference: 'product', weeklyHours: 12 }),
      84,
      100,
      'Initial discovery profile indicates strong product engineering and full-stack builder alignment.',
      JSON.stringify([]),
      now,
    );

  // Roadmap & Milestones
  const roadmapId = uid('rmp');
  const plan = buildDeterministicRoadmapMilestones({
    goalSlug: 'fullstack',
    weeklyHours: 12,
    skills: [],
  });
  db.sqlite
    .prepare(
      'INSERT INTO roadmaps (id, user_id, goal_id, title, weekly_hours, total_weeks, summary, generated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      roadmapId,
      demoUser.id,
      goalId,
      plan.title,
      12,
      plan.totalWeeks,
      plan.summary,
      'demo_seed',
      now,
      now,
    );

  let prevMilestoneId: string | null = null;
  plan.milestones.forEach((m, idx) => {
    const msId = uid('mls');
    const status = idx === 0 ? 'completed' : idx === 1 ? 'in_progress' : 'pending';
    db.sqlite
      .prepare(
        `INSERT INTO milestones (
          id, roadmap_id, user_id, week_number, month_label, title, description, skill_name,
          prerequisite_id, daily_tasks_json, status, estimated_hours, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        msId,
        roadmapId,
        demoUser.id,
        m.weekNumber,
        m.monthLabel,
        m.title,
        m.description,
        m.skillName,
        prevMilestoneId,
        JSON.stringify(m.dailyTasks),
        status,
        m.estimatedHours,
        status === 'completed' ? now : null,
      );
    prevMilestoneId = msId;
  });

  db.syncCuratedResourcesForUser(demoUser.id, 'fullstack');

  // Completed project + active project
  const completedProjId = uid('prj');
  db.sqlite
    .prepare(
      `INSERT INTO projects (
        id, user_id, goal_id, title, summary, difficulty, tech_stack_json, milestones_json,
        skill_mappings_json, repo_url, live_url, status, ai_feedback_json, created_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      completedProjId,
      demoUser.id,
      goalId,
      'Campus Study Room Availability Tracker',
      'Built an accessible room-availability board for first-year engineering students using React, TypeScript, and keyboard-first filtering.',
      'beginner',
      JSON.stringify(['TypeScript', 'React', 'Tailwind CSS']),
      JSON.stringify([
        { title: 'Design room status filter state', done: true },
        { title: 'Build accessible schedule grid', done: true },
        { title: 'Document setup and architecture in README', done: true },
      ]),
      JSON.stringify(['TypeScript', 'React']),
      'https://github.com/maya-lin-demo/campus-room-tracker',
      '',
      'completed',
      JSON.stringify({
        strengths: [
          'Clear component boundaries and strong semantic HTML structure.',
          'Demonstrates practical TypeScript state modeling.',
        ],
        improvements: [
          'Add server-backed persistence and API conflict tests as your next iteration.',
        ],
        architectureNote:
          'Strong foundational frontend proof. Pairing this with Express + SQL completes the full-stack loop.',
        source: 'deterministic_fallback',
      }),
      now,
      now,
    );

  db.sqlite
    .prepare(
      'INSERT INTO project_evidence (id, user_id, project_id, skill_name, evidence_summary, verification_source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      uid('pev'),
      demoUser.id,
      completedProjId,
      'TypeScript',
      'Completed Campus Study Room Availability Tracker with typed component props and filters.',
      'project_submission',
      now,
    );
  db.sqlite
    .prepare(
      'INSERT INTO project_evidence (id, user_id, project_id, skill_name, evidence_summary, verification_source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      uid('pev'),
      demoUser.id,
      completedProjId,
      'React',
      'Implemented accessible interactive schedule UI in Campus Study Room Availability Tracker.',
      'project_submission',
      now,
    );

  db.sqlite
    .prepare(
      `INSERT INTO projects (
        id, user_id, goal_id, title, summary, difficulty, tech_stack_json, milestones_json,
        skill_mappings_json, repo_url, live_url, status, ai_feedback_json, created_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL)`,
    )
    .run(
      uid('prj'),
      demoUser.id,
      goalId,
      'Coursework Deadline & API Sync Companion',
      'Full-stack Express + SQL task API designed to practice parameterized queries, schema validation, and automated Vitest tests.',
      'intermediate',
      JSON.stringify(['Node.js & Express', 'SQL & Data Modeling', 'Automated Testing']),
      JSON.stringify([
        { title: 'Create normalized assignments SQL table', done: true },
        { title: 'Implement Zod-validated REST endpoints', done: false },
        { title: 'Add supertest integration tests for invalid payloads', done: false },
      ]),
      JSON.stringify(['Node.js & Express', 'SQL & Data Modeling', 'Automated Testing']),
      '',
      '',
      'in_progress',
      now,
    );

  // Saved opportunity with checklist
  db.sqlite
    .prepare(
      'INSERT INTO saved_opportunities (id, user_id, opportunity_id, application_status, prep_plan_json, checklist_json, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      uid('sop'),
      demoUser.id,
      'opp_sample_civic_hack',
      'preparing',
      JSON.stringify([
        'Review WCAG AA keyboard navigation and semantic form rules.',
        'Prepare a 2-minute prototype architecture pitch.',
        'Reuse your TypeScript state patterns from Campus Study Room Tracker.',
      ]),
      JSON.stringify([
        { label: 'Confirm eligibility and team formation', done: true },
        { label: 'Draft problem statement & data schema', done: true },
        { label: 'Complete Express REST API milestone before hackathon weekend', done: false },
      ]),
      now,
    );

  // Grounded Resume
  const resumeSections = {
    education: {
      institution: 'Pacific State University (Demo)',
      degree: 'B.S. in Computer Science',
      graduationYear: '2029',
      relevantCoursework: ['Intro to Computer Science', 'Discrete Structures', 'Web Systems Lab'],
    },
    experienceAndProjects: [
      {
        title: 'Campus Study Room Availability Tracker',
        context: 'Independent Academic Project',
        bullets: [
          'Built a TypeScript and React room-availability dashboard with keyboard-accessible status filters.',
          'Structured clean client state models and documented repository setup for student contributors.',
        ],
        groundedProjectId: completedProjId,
      },
    ],
    skillsByEvidence: {
      demonstrated: ['TypeScript', 'React'],
      assessed: ['SQL & Data Modeling'],
      selfReported: ['Node.js & Express', 'Automated Testing'],
    },
  };
  db.sqlite
    .prepare(
      'INSERT INTO resumes (id, user_id, title, target_role, summary_bio, ats_audit_json, sections_json, suggestions_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      uid('rsm'),
      demoUser.id,
      'Maya Lin — Software Engineering Intern (1st-Year)',
      'Full Stack Software Engineering Intern',
      'First-year Computer Science student building accessible TypeScript and React web applications while expanding backend Express, SQL, and automated testing evidence.',
      '{}',
      JSON.stringify(resumeSections),
      JSON.stringify([
        'Complete your Coursework Deadline & API Sync Companion project to promote Node.js & Express and Automated Testing into Project-Demonstrated Evidence.',
        'Include concrete testing metrics once your Vitest integration suite passes.',
      ]),
      now,
    );

  // Sample job application analysis
  const sampleReqSkills = ['TypeScript', 'React', 'Node.js', 'SQL', 'Testing', 'Git'];
  const demoSkillsRows = db.sqlite
    .prepare('SELECT * FROM skills WHERE user_id = ?')
    .all(demoUser.id) as Record<string, unknown>[];
  const mappedSkills = demoSkillsRows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    name: String(r.name),
    category: String(r.category),
    targetLevel: Number(r.target_level),
    currentLevel: Number(r.current_level),
    evidenceType: r.evidence_type as 'self_reported' | 'assessment_verified' | 'project_demonstrated',
    verifiedCount: Number(r.verified_count),
    updatedAt: String(r.updated_at),
  }));
  const sampleMatch = matchJobRequirements(sampleReqSkills, mappedSkills);
  db.sqlite
    .prepare(
      'INSERT INTO job_applications (id, user_id, role_title, company, location, listing_type, job_description, required_skills_json, match_analysis_json, status, prep_schedule_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      uid('job'),
      demoUser.id,
      'Software Engineering Intern — Early Talent (Sample Role)',
      'Northstar Civic Systems (Sample)',
      'Hybrid · Summer Track',
      'curated_sample',
      'Sample early-career internship description for preparation practice. Responsibilities include building accessible React + TypeScript interfaces, writing Node.js REST endpoints backed by SQL, and contributing automated tests via Git pull requests.',
      JSON.stringify(sampleReqSkills),
      JSON.stringify(sampleMatch),
      'preparing',
      JSON.stringify([
        { week: 'Week 1', focus: 'Node.js & Express APIs', action: 'Finish REST endpoints in Coursework Deadline Companion' },
        { week: 'Week 2', focus: 'Automated Testing', action: 'Add unit & integration tests and run a technical mock interview' },
      ]),
      now,
    );

  // Achievements & initial Career Agent message
  db.addAchievement(
    demoUser.id,
    'First Verified Project Evidence',
    'Build & Showcase',
    'Shipped Campus Study Room Availability Tracker and verified TypeScript + React.',
  );
  db.addAchievement(
    demoUser.id,
    'SQL Foundations Verified',
    'Learn & Upskill',
    'Passed the SQL & Data Modeling knowledge assessment.',
  );

  db.sqlite
    .prepare(
      'INSERT INTO ai_conversations (id, user_id, role, content, reasoning_json, proposed_action_json, action_status, ai_source, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)',
    )
    .run(
      uid('msg'),
      demoUser.id,
      'assistant',
      'Welcome back, Maya. You already have project-demonstrated evidence in TypeScript and React. Your highest-leverage next move is completing the Express + SQL endpoints in "Coursework Deadline & API Sync Companion" before the Civic Tech Hackathon deadline.',
      JSON.stringify([
        'TypeScript and React are already verified at 1.0x via your completed room tracker project.',
        'Node.js & Express and Automated Testing are still self-reported and appear in your target internship analysis.',
        'The Civic Tech Hackathon deadline is 11 days away.',
      ]),
      'none',
      'deterministic_fallback',
      now,
    );

  db.addNotification(
    demoUser.id,
    'Hackathon deadline in 11 days',
    'Civic Tech & Campus Accessibility Hackathon has 1 remaining checklist item.',
    'deadline',
    'opportunities',
  );

  return demoUser.id;
}
