import type {
  AchievementRecord,
  CareerBlueprint,
  CareerGoal,
  CareerReadinessSummary,
  CareerRecommendation,
  CareerTimelineEvent,
  DigitalTwinSimulation,
  EvidenceType,
  InterviewSessionRecord,
  JobApplicationRecord,
  LearningResource,
  NextBestAction,
  OpportunityRecord,
  ProjectEvidenceRecord,
  ProjectRecord,
  ResumeRecord,
  RoadmapMilestone,
  SkillGapItem,
  StudentProfile,
  StudentSkill,
} from './types.ts';

export const CAREER_BLUEPRINTS: CareerBlueprint[] = [
  {
    slug: 'fullstack',
    title: 'Full Stack Software Engineering',
    tagline: 'Design end-to-end web products, APIs, and resilient data models.',
    description:
      'Combines user-facing interface engineering with backend services, relational databases, testing, and cloud deployment.',
    progressionStages: [
      'Year 1: Web Foundations & Git',
      'Year 2: TypeScript, React & REST APIs',
      'Year 3: Databases, Auth & Testing',
      'Internship & Junior SWE Ready',
    ],
    interestTags: [
      'web apps',
      'product design',
      'apis',
      'databases',
      'hackathons',
      'user experience',
    ],
    aptitudeProfile: ['product', 'systems'],
    requiredSkills: [
      {
        name: 'TypeScript',
        category: 'Language',
        targetLevel: 4,
        weight: 1.2,
        description: 'Type-safe frontend and backend application logic.',
      },
      {
        name: 'React',
        category: 'Frontend',
        targetLevel: 4,
        weight: 1.15,
        description: 'Accessible, component-driven web interfaces.',
      },
      {
        name: 'Node.js & Express',
        category: 'Backend',
        targetLevel: 4,
        weight: 1.15,
        description: 'REST APIs, middleware, validation, and authentication.',
      },
      {
        name: 'SQL & Data Modeling',
        category: 'Database',
        targetLevel: 4,
        weight: 1.1,
        description: 'Normalized schemas, indexing, and parameterized queries.',
      },
      {
        name: 'Automated Testing',
        category: 'Quality',
        targetLevel: 3,
        weight: 0.95,
        description: 'Unit, integration, and accessibility verification.',
      },
      {
        name: 'Git & Cloud Deployment',
        category: 'DevOps',
        targetLevel: 3,
        weight: 0.9,
        description: 'Version control workflows, Docker, and CI/CD.',
      },
    ],
    starterProjects: [
      {
        title: 'Campus Study Room Availability Tracker',
        summary:
          'Full-stack booking and occupancy board with normalized SQL tables, conflict checks, and accessible keyboard navigation.',
        difficulty: 'beginner',
        techStack: ['TypeScript', 'React', 'Node.js & Express', 'SQL & Data Modeling'],
        skillMappings: ['TypeScript', 'React', 'SQL & Data Modeling'],
        milestones: [
          'Design normalized rooms and reservations schema',
          'Build validated REST API endpoints with conflict checks',
          'Implement responsive schedule UI with WCAG AA contrast',
          'Write unit and API integration tests',
        ],
      },
      {
        title: 'Open-Source Issue Triage Dashboard',
        summary:
          'Interactive repository triage tool featuring filterable issue queues, label analytics, and automated test coverage.',
        difficulty: 'intermediate',
        techStack: ['TypeScript', 'React', 'Node.js & Express', 'Automated Testing'],
        skillMappings: ['React', 'Node.js & Express', 'Automated Testing'],
        milestones: [
          'Model issue prioritization and label taxonomy',
          'Create server-side filtering and search endpoints',
          'Build accessible keyboard-navigable triage list',
          'Containerize with Docker and verify health endpoints',
        ],
      },
    ],
    curatedResources: [
      {
        title: 'MDN Web Docs: JavaScript & Web APIs Guide',
        provider: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
        difficulty: 'beginner',
        resourceType: 'documentation',
        skillName: 'TypeScript',
        estimatedMinutes: 90,
        rationale: 'Builds core JS runtime mental models before advanced static typing.',
      },
      {
        title: 'The TypeScript Handbook',
        provider: 'TypeScript Official Docs',
        url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
        difficulty: 'intermediate',
        resourceType: 'documentation',
        skillName: 'TypeScript',
        estimatedMinutes: 120,
        rationale: 'Establishes strict typing patterns shared across frontend and backend.',
      },
      {
        title: 'React Official Learn Guide: Describing & Managing State',
        provider: 'React Docs',
        url: 'https://react.dev/learn',
        difficulty: 'beginner',
        resourceType: 'interactive_lab',
        skillName: 'React',
        estimatedMinutes: 110,
        rationale: 'Teaches modern declarative state modeling and component composition.',
      },
      {
        title: 'PostgreSQL Tutorial: Schema Design & Parameterized Queries',
        provider: 'PostgreSQL Documentation',
        url: 'https://www.postgresql.org/docs/current/tutorial.html',
        difficulty: 'intermediate',
        resourceType: 'guide',
        skillName: 'SQL & Data Modeling',
        estimatedMinutes: 95,
        rationale: 'Covers relational keys, joins, and injection-safe query structure.',
      },
      {
        title: 'Express Security & Production Best Practices',
        provider: 'Express.js',
        url: 'https://expressjs.com/en/advanced/best-practice-security.html',
        difficulty: 'intermediate',
        resourceType: 'guide',
        skillName: 'Node.js & Express',
        estimatedMinutes: 60,
        rationale: 'Connects backend routing directly to real-world security controls.',
      },
    ],
  },
  {
    slug: 'applied_ml',
    title: 'Applied Machine Learning Engineering',
    tagline: 'Build, evaluate, and ship reliable ML systems and AI workflows.',
    description:
      'Focuses on Python data pipelines, statistical evaluation, model integration, structured prompting, and production inference.',
    progressionStages: [
      'Year 1: Python, Linear Algebra & Data Literacy',
      'Year 2: Supervised ML & Evaluation Metrics',
      'Year 3: Deep Learning & LLM Systems',
      'ML Engineering Internship Ready',
    ],
    interestTags: [
      'machine learning',
      'ai',
      'math',
      'data science',
      'nlp',
      'research',
    ],
    aptitudeProfile: ['data', 'systems'],
    requiredSkills: [
      {
        name: 'Python',
        category: 'Language',
        targetLevel: 4,
        weight: 1.25,
        description: 'Clean scientific computing and backend ML scripting.',
      },
      {
        name: 'Data Analysis & Pandas',
        category: 'Data',
        targetLevel: 4,
        weight: 1.1,
        description: 'Feature engineering, cleaning, and exploratory analysis.',
      },
      {
        name: 'Model Evaluation & Metrics',
        category: 'ML Core',
        targetLevel: 4,
        weight: 1.2,
        description: 'Precision/recall, cross-validation, and calibration.',
      },
      {
        name: 'LLM & Prompt Engineering',
        category: 'Applied AI',
        targetLevel: 3,
        weight: 1.05,
        description: 'Structured outputs, tool calling, and guardrails.',
      },
      {
        name: 'SQL & Data Modeling',
        category: 'Database',
        targetLevel: 3,
        weight: 0.95,
        description: 'Querying training datasets and experiment logs.',
      },
    ],
    starterProjects: [
      {
        title: 'Course Prerequisite & Syllabus Search Engine',
        summary:
          'Semantic search and structured summarization service comparing university course descriptions with transparent ranking.',
        difficulty: 'intermediate',
        techStack: ['Python', 'Model Evaluation & Metrics', 'LLM & Prompt Engineering'],
        skillMappings: ['Python', 'Model Evaluation & Metrics', 'LLM & Prompt Engineering'],
        milestones: [
          'Curate and clean sample syllabus dataset',
          'Implement evaluation benchmark with precision@k',
          'Add structured output schema and latency logging',
          'Document failure modes and model card',
        ],
      },
    ],
    curatedResources: [
      {
        title: 'Python Official Tutorial',
        provider: 'Python.org',
        url: 'https://docs.python.org/3/tutorial/',
        difficulty: 'beginner',
        resourceType: 'documentation',
        skillName: 'Python',
        estimatedMinutes: 100,
        rationale: 'Establishes idiomatic Python data structures and modules.',
      },
      {
        title: 'Google Machine Learning Crash Course',
        provider: 'Google Developers',
        url: 'https://developers.google.com/machine-learning/crash-course',
        difficulty: 'beginner',
        resourceType: 'course',
        skillName: 'Model Evaluation & Metrics',
        estimatedMinutes: 150,
        rationale: 'Practical grounding in loss functions, validation splits, and bias.',
      },
      {
        title: 'Fast.ai Practical Deep Learning',
        provider: 'fast.ai',
        url: 'https://course.fast.ai/',
        difficulty: 'intermediate',
        resourceType: 'course',
        skillName: 'Data Analysis & Pandas',
        estimatedMinutes: 180,
        rationale: 'Project-first workflow from baseline models to deployment.',
      },
    ],
  },
  {
    slug: 'cloud_sre',
    title: 'Cloud & Site Reliability Engineering',
    tagline: 'Architect automated infrastructure, observability, and reliable services.',
    description:
      'Focuses on Linux systems, container orchestration, CI/CD automation, observability, and resilient distributed infrastructure.',
    progressionStages: [
      'Year 1: Linux, Networking & Scripting',
      'Year 2: Containers, CI/CD & Cloud Basics',
      'Year 3: Observability, IaC & Incident Response',
      'Cloud / SRE Internship Ready',
    ],
    interestTags: [
      'cloud',
      'infrastructure',
      'linux',
      'automation',
      'scalability',
      'networking',
    ],
    aptitudeProfile: ['systems', 'security'],
    requiredSkills: [
      {
        name: 'Linux & Networking',
        category: 'Systems',
        targetLevel: 4,
        weight: 1.2,
        description: 'Processes, DNS, TLS, HTTP, and shell automation.',
      },
      {
        name: 'Git & Cloud Deployment',
        category: 'DevOps',
        targetLevel: 4,
        weight: 1.2,
        description: 'Docker multi-stage builds, Cloud Run, and CI pipelines.',
      },
      {
        name: 'Node.js & Express',
        category: 'Backend',
        targetLevel: 3,
        weight: 1.0,
        description: 'Health checks, graceful shutdown, and telemetry endpoints.',
      },
      {
        name: 'Automated Testing',
        category: 'Quality',
        targetLevel: 3,
        weight: 1.0,
        description: 'Synthetic probes, regression checks, and load validation.',
      },
      {
        name: 'Security Fundamentals',
        category: 'Security',
        targetLevel: 3,
        weight: 1.0,
        description: 'Least-privilege IAM, secret management, and network isolation.',
      },
    ],
    starterProjects: [
      {
        title: 'Zero-Downtime Service Health & SLO Monitor',
        summary:
          'Containerized microservice monitor tracking latency percentiles, error budgets, and automated container builds.',
        difficulty: 'intermediate',
        techStack: ['Linux & Networking', 'Git & Cloud Deployment', 'Automated Testing'],
        skillMappings: ['Linux & Networking', 'Git & Cloud Deployment', 'Automated Testing'],
        milestones: [
          'Build multi-stage production Dockerfile with non-root user',
          'Implement /api/health readiness probes and SLO calculator',
          'Set up CI pipeline running lint, tests, and container build',
        ],
      },
    ],
    curatedResources: [
      {
        title: 'Docker Get Started Guide',
        provider: 'Docker Docs',
        url: 'https://docs.docker.com/get-started/',
        difficulty: 'beginner',
        resourceType: 'guide',
        skillName: 'Git & Cloud Deployment',
        estimatedMinutes: 80,
        rationale: 'Hands-on containerization fundamentals for Cloud Run workflows.',
      },
      {
        title: 'Google SRE Book — Service Level Objectives',
        provider: 'Google SRE',
        url: 'https://sre.google/sre-book/service-level-objectives/',
        difficulty: 'intermediate',
        resourceType: 'guide',
        skillName: 'Linux & Networking',
        estimatedMinutes: 70,
        rationale: 'Introduces measurable reliability engineering principles.',
      },
    ],
  },
  {
    slug: 'product_security',
    title: 'Application & Product Security Engineering',
    tagline: 'Secure web applications, authentication flows, and cloud workloads.',
    description:
      'Combines software engineering with threat modeling, secure authentication, OWASP Top 10 defenses, and automated security testing.',
    progressionStages: [
      'Year 1: Web Mechanics & Threat Modeling',
      'Year 2: Auth, Cryptography & OWASP Defenses',
      'Year 3: AppSec Tooling & Secure Architecture',
      'Security Engineering Internship Ready',
    ],
    interestTags: [
      'cybersecurity',
      'privacy',
      'ctf',
      'authentication',
      'systems',
      'auditing',
    ],
    aptitudeProfile: ['security', 'systems'],
    requiredSkills: [
      {
        name: 'Security Fundamentals',
        category: 'Security',
        targetLevel: 4,
        weight: 1.25,
        description: 'Threat modeling, OWASP Top 10, XSS/SQLi/SSRF mitigation.',
      },
      {
        name: 'TypeScript',
        category: 'Language',
        targetLevel: 3,
        weight: 1.0,
        description: 'Strict validation schemas and safe API contracts.',
      },
      {
        name: 'Node.js & Express',
        category: 'Backend',
        targetLevel: 4,
        weight: 1.15,
        description: 'Session signing, rate limiting, and access control.',
      },
      {
        name: 'Linux & Networking',
        category: 'Systems',
        targetLevel: 3,
        weight: 1.0,
        description: 'TLS, CORS, HTTP headers, and network boundaries.',
      },
      {
        name: 'Automated Testing',
        category: 'Quality',
        targetLevel: 3,
        weight: 0.95,
        description: 'Regression tests for authorization and invalid inputs.',
      },
    ],
    starterProjects: [
      {
        title: 'Auth & Input Validation Security Testbench',
        summary:
          'Reference API demonstrating scrypt hashing, HMAC sessions, Zod validation, and automated negative security tests.',
        difficulty: 'intermediate',
        techStack: ['Node.js & Express', 'Security Fundamentals', 'Automated Testing'],
        skillMappings: ['Security Fundamentals', 'Node.js & Express', 'Automated Testing'],
        milestones: [
          'Document threat model across entry points and trust boundaries',
          'Implement parameterized SQL queries and strict schema checks',
          'Write negative test suite verifying unauthorized access rejection',
        ],
      },
    ],
    curatedResources: [
      {
        title: 'OWASP Top 10 Web Application Security Risks',
        provider: 'OWASP Foundation',
        url: 'https://owasp.org/www-project-top-ten/',
        difficulty: 'beginner',
        resourceType: 'documentation',
        skillName: 'Security Fundamentals',
        estimatedMinutes: 75,
        rationale: 'Industry baseline taxonomy for identifying and preventing web flaws.',
      },
      {
        title: 'OWASP Cheat Sheet Series: Authentication',
        provider: 'OWASP Foundation',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
        difficulty: 'intermediate',
        resourceType: 'guide',
        skillName: 'Security Fundamentals',
        estimatedMinutes: 65,
        rationale: 'Actionable password hashing and session lifecycle standards.',
      },
    ],
  },
  {
    slug: 'data_engineering',
    title: 'Data Systems & Analytics Engineering',
    tagline: 'Transform raw events into trustworthy analytical pipelines and schemas.',
    description:
      'Bridges SQL mastery, Python ETL pipelines, data quality contracts, and clear analytical storytelling.',
    progressionStages: [
      'Year 1: SQL, Python & Relational Modeling',
      'Year 2: ETL Pipelines & Data Quality Tests',
      'Year 3: Warehousing & Streaming Systems',
      'Data Engineering Internship Ready',
    ],
    interestTags: [
      'data',
      'analytics',
      'databases',
      'python',
      'pipelines',
      'visualization',
    ],
    aptitudeProfile: ['data', 'product'],
    requiredSkills: [
      {
        name: 'SQL & Data Modeling',
        category: 'Database',
        targetLevel: 4,
        weight: 1.25,
        description: 'Star schemas, window functions, and query optimization.',
      },
      {
        name: 'Python',
        category: 'Language',
        targetLevel: 4,
        weight: 1.15,
        description: 'Reliable ingestion scripts and data transformations.',
      },
      {
        name: 'Data Analysis & Pandas',
        category: 'Data',
        targetLevel: 4,
        weight: 1.1,
        description: 'Aggregation, deduplication, and anomaly checks.',
      },
      {
        name: 'Automated Testing',
        category: 'Quality',
        targetLevel: 3,
        weight: 1.0,
        description: 'Schema assertions and pipeline idempotency tests.',
      },
    ],
    starterProjects: [
      {
        title: 'Student Campus Transit Reliability Pipeline',
        summary:
          'Reproducible Python + SQL pipeline ingesting schedule snapshots, validating schema contracts, and charting delay patterns.',
        difficulty: 'beginner',
        techStack: ['Python', 'SQL & Data Modeling', 'Data Analysis & Pandas'],
        skillMappings: ['Python', 'SQL & Data Modeling', 'Data Analysis & Pandas'],
        milestones: [
          'Define normalized staging and analytics tables',
          'Build idempotent ingestion transformer with schema checks',
          'Create accessible summary charts and pipeline test suite',
        ],
      },
    ],
    curatedResources: [
      {
        title: 'PostgreSQL Window Functions & Analytical Queries',
        provider: 'PostgreSQL Documentation',
        url: 'https://www.postgresql.org/docs/current/tutorial-window.html',
        difficulty: 'intermediate',
        resourceType: 'documentation',
        skillName: 'SQL & Data Modeling',
        estimatedMinutes: 60,
        rationale: 'Essential analytical SQL capability for data engineering interviews.',
      },
    ],
  },
];

export function getCareerBlueprint(slug: string): CareerBlueprint {
  return (
    CAREER_BLUEPRINTS.find((bp) => bp.slug === slug) ?? CAREER_BLUEPRINTS[0]
  );
}

export function recommendCareers(input: {
  interests: string[];
  aptitudePreference: 'systems' | 'product' | 'data' | 'security';
  currentSkills: { name: string; level: number }[];
  weeklyHours: number;
}): CareerRecommendation[] {
  const normalizedInterests = input.interests.map((i) => i.toLowerCase().trim());
  const skillMap = new Map(
    input.currentSkills.map((s) => [s.name.toLowerCase().trim(), s.level]),
  );

  const scored = CAREER_BLUEPRINTS.map((bp) => {
    const matchedInterests = bp.interestTags.filter((tag) =>
      normalizedInterests.some(
        (interest) => interest.includes(tag) || tag.includes(interest),
      ),
    );
    const aptitudeBonus = bp.aptitudeProfile.includes(input.aptitudePreference)
      ? 28
      : 10;

    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];
    let skillPoints = 0;

    for (const req of bp.requiredSkills) {
      const found = skillMap.get(req.name.toLowerCase());
      if (found && found >= 2) {
        matchedSkills.push(req.name);
        skillPoints += Math.min(found / req.targetLevel, 1) * 12;
      } else {
        missingSkills.push(req.name);
      }
    }

    const interestScore = Math.min(matchedInterests.length * 14, 42);
    const rawAlignment = Math.min(
      Math.round(aptitudeBonus + interestScore + skillPoints),
      96,
    );

    const remainingGapEffortHours = missingSkills.length * 18;
    const pace = Math.max(input.weeklyHours, 4);
    const estimatedWeeksAtCurrentPace = Math.max(
      4,
      Math.ceil(remainingGapEffortHours / pace) + 4,
    );

    const reasoning: string[] = [];
    if (bp.aptitudeProfile.includes(input.aptitudePreference)) {
      reasoning.push(
        `Matches your ${input.aptitudePreference}-oriented problem solving preference.`,
      );
    } else {
      reasoning.push(
        `Offers a secondary bridge from your ${input.aptitudePreference} focus into ${bp.title.toLowerCase()}.`,
      );
    }
    if (matchedInterests.length > 0) {
      reasoning.push(
        `Connects directly to your interests in ${matchedInterests.slice(0, 3).join(', ')}.`,
      );
    }
    if (matchedSkills.length > 0) {
      reasoning.push(
        `Builds on existing foundations in ${matchedSkills.slice(0, 3).join(', ')}.`,
      );
    } else {
      reasoning.push(
        `Requires building core foundations starting with ${missingSkills.slice(0, 2).join(' and ')}.`,
      );
    }

    const fitTier: CareerRecommendation['fitTier'] =
      rawAlignment >= 62
        ? 'Strong Alignment'
        : rawAlignment >= 40
          ? 'Good Alignment'
          : 'Exploratory Fit';

    return {
      slug: bp.slug,
      title: bp.title,
      fitTier,
      alignmentIndex: rawAlignment,
      reasoning,
      matchedSkills,
      missingSkills,
      estimatedWeeksAtCurrentPace,
    };
  });

  return scored.sort((a, b) => b.alignmentIndex - a.alignmentIndex);
}

export function calculateSkillGaps(
  goalSlug: string,
  skills: StudentSkill[],
): SkillGapItem[] {
  const blueprint = getCareerBlueprint(goalSlug);
  const byName = new Map(
    skills.map((s) => [s.name.toLowerCase().trim(), s]),
  );

  return blueprint.requiredSkills
    .map((req) => {
      const existing = byName.get(req.name.toLowerCase().trim());
      const currentLevel = existing ? existing.currentLevel : 0;
      const evidenceType: SkillGapItem['evidenceType'] = existing
        ? existing.evidenceType
        : 'missing';
      const gap = Math.max(0, req.targetLevel - currentLevel);
      const priority: SkillGapItem['priority'] =
        gap >= 2 || evidenceType === 'missing'
          ? 'high'
          : gap === 1 || evidenceType === 'self_reported'
            ? 'medium'
            : 'met';

      return {
        skillName: req.name,
        category: req.category,
        requiredLevel: req.targetLevel,
        currentLevel,
        evidenceType,
        gap,
        priority,
      };
    })
    .sort((a, b) => b.gap - a.gap);
}

const EVIDENCE_MULTIPLIER: Record<EvidenceType, number> = {
  self_reported: 0.6,
  assessment_verified: 0.85,
  project_demonstrated: 1.0,
};

export function calculateCareerReadiness(input: {
  goalSlug: string | null;
  skills: StudentSkill[];
  milestones: RoadmapMilestone[];
  projects: ProjectRecord[];
  projectEvidence: ProjectEvidenceRecord[];
  resume: ResumeRecord | null;
  interviews: InterviewSessionRecord[];
  profile: StudentProfile;
}): CareerReadinessSummary {
  const goalSlug = input.goalSlug ?? 'fullstack';
  const blueprint = getCareerBlueprint(goalSlug);
  const skillByName = new Map(
    input.skills.map((s) => [s.name.toLowerCase().trim(), s]),
  );

  // 1. Required Skills Coverage (35%)
  let weightedSkillSum = 0;
  let totalWeight = 0;
  for (const req of blueprint.requiredSkills) {
    totalWeight += req.weight;
    const found = skillByName.get(req.name.toLowerCase().trim());
    if (found) {
      const levelRatio = Math.min(found.currentLevel / req.targetLevel, 1);
      const evidenceMult = EVIDENCE_MULTIPLIER[found.evidenceType];
      weightedSkillSum += req.weight * levelRatio * evidenceMult;
    }
  }
  const skillsScorePct =
    totalWeight > 0 ? Math.round((weightedSkillSum / totalWeight) * 100) : 0;

  // 2. Demonstrated Project Evidence (25%)
  const completedProjects = input.projects.filter(
    (p) => p.status === 'completed',
  ).length;
  const evidenceCount = input.projectEvidence.length;
  const projectScorePct = Math.min(
    100,
    Math.round(((completedProjects * 2 + evidenceCount) / 8) * 100),
  );

  // 3. Learning Milestone Progress (20%)
  const totalMilestones = input.milestones.length;
  const completedMilestones = input.milestones.filter(
    (m) => m.status === 'completed',
  ).length;
  const milestoneScorePct =
    totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0;

  // 4. Professional Identity Completeness (10%)
  let identityChecks = 0;
  if (input.profile.bio.trim().length >= 20) identityChecks += 1;
  if (input.profile.githubUsername.trim().length > 0) identityChecks += 1;
  if (input.resume && input.resume.summaryBio.trim().length >= 20)
    identityChecks += 1;
  if (
    input.resume &&
    input.resume.sections.experienceAndProjects.length > 0
  ) {
    identityChecks += 1;
  }
  const identityScorePct = Math.round((identityChecks / 4) * 100);

  // 5. Interview & Role Readiness (10%)
  const completedInterviews = input.interviews.filter(
    (i) => i.status === 'completed',
  ).length;
  const answeredQuestions = input.interviews.reduce(
    (acc, sess) =>
      acc + sess.questions.filter((q) => Boolean(q.userAnswer)).length,
    0,
  );
  const interviewScorePct = Math.min(
    100,
    Math.round(((completedInterviews * 3 + answeredQuestions) / 6) * 100),
  );

  const components = [
    {
      id: 'skills',
      label: 'Required Skills & Evidence',
      weightPct: 35,
      scorePct: skillsScorePct,
      weightedContribution: Number(((skillsScorePct * 35) / 100).toFixed(1)),
      formula:
        'sum(skillWeight * min(level/target, 1) * evidenceMultiplier[0.60|0.85|1.0]) / totalWeight',
      explanation:
        'Project-demonstrated skills carry full weight (1.0x), quizzes 0.85x, self-reported 0.60x.',
    },
    {
      id: 'projects',
      label: 'Demonstrated Project Evidence',
      weightPct: 25,
      scorePct: projectScorePct,
      weightedContribution: Number(((projectScorePct * 25) / 100).toFixed(1)),
      formula: 'min(100, ((completedProjects * 2 + verifiedEvidenceLinks) / 8) * 100)',
      explanation: `${completedProjects} completed project(s) and ${evidenceCount} verified skill evidence link(s).`,
    },
    {
      id: 'milestones',
      label: 'Roadmap Milestone Progress',
      weightPct: 20,
      scorePct: milestoneScorePct,
      weightedContribution: Number(((milestoneScorePct * 20) / 100).toFixed(1)),
      formula: 'completedMilestones / totalMilestones * 100',
      explanation:
        totalMilestones > 0
          ? `${completedMilestones} of ${totalMilestones} roadmap milestones completed.`
          : 'No active roadmap milestones created yet.',
    },
    {
      id: 'identity',
      label: 'Professional Identity',
      weightPct: 10,
      scorePct: identityScorePct,
      weightedContribution: Number(((identityScorePct * 10) / 100).toFixed(1)),
      formula: 'completedProfileChecks / 4 * 100',
      explanation: `${identityChecks} of 4 identity pillars completed (bio, GitHub, resume summary, project bullets).`,
    },
    {
      id: 'interview',
      label: 'Interview Preparation',
      weightPct: 10,
      scorePct: interviewScorePct,
      weightedContribution: Number(((interviewScorePct * 10) / 100).toFixed(1)),
      formula: 'min(100, ((completedMockSessions * 3 + answeredPrompts) / 6) * 100)',
      explanation: `${completedInterviews} completed mock interview(s) with ${answeredQuestions} answered prompt(s).`,
    },
  ];

  const overallScore = Math.min(
    100,
    Math.round(
      components.reduce((sum, c) => sum + c.weightedContribution, 0),
    ),
  );

  const readinessBand: CareerReadinessSummary['readinessBand'] =
    overallScore >= 75
      ? 'Internship Competitive'
      : overallScore >= 50
        ? 'Project Ready'
        : overallScore >= 25
          ? 'Building Foundations'
          : 'Early Exploration';

  const evidenceBreakdown = {
    projectDemonstrated: input.skills.filter(
      (s) => s.evidenceType === 'project_demonstrated',
    ).length,
    assessmentVerified: input.skills.filter(
      (s) => s.evidenceType === 'assessment_verified',
    ).length,
    selfReported: input.skills.filter(
      (s) => s.evidenceType === 'self_reported',
    ).length,
  };

  return {
    overallScore,
    readinessBand,
    components,
    evidenceBreakdown,
  };
}

export function computeNextBestAction(input: {
  profile: StudentProfile;
  primaryGoal: CareerGoal | null;
  skillGaps: SkillGapItem[];
  milestones: RoadmapMilestone[];
  projects: ProjectRecord[];
  opportunities: OpportunityRecord[];
  resume: ResumeRecord | null;
}): NextBestAction {
  if (!input.primaryGoal || !input.profile.onboardingCompleted) {
    return {
      title: 'Complete your career discovery assessment',
      reason:
        'Setting a target path anchors your skill-gap map, roadmap milestones, and project recommendations.',
      impact: 'Activates your personalized Career Intelligence Graph',
      estimatedMinutes: 5,
      targetTab: 'discover',
      ctaLabel: 'Open Discover',
    };
  }

  const urgentSavedOpp = input.opportunities.find((opp) => {
    if (!opp.saved || opp.saved.applicationStatus === 'applied') return false;
    const days =
      (new Date(opp.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return days >= 0 && days <= 14;
  });

  if (urgentSavedOpp) {
    return {
      title: `Finalize preparation for ${urgentSavedOpp.title}`,
      reason: `Deadline is approaching (${urgentSavedOpp.deadline}) and checklist items remain.`,
      impact: 'Turns saved opportunity into a submitted application',
      estimatedMinutes: 35,
      targetTab: 'opportunities',
      ctaLabel: 'Open Checklist',
    };
  }

  const activeMilestone =
    input.milestones.find((m) => m.status === 'in_progress') ??
    input.milestones.find((m) => m.status === 'pending');

  if (activeMilestone) {
    return {
      title: `Advance Week ${activeMilestone.weekNumber}: ${activeMilestone.title}`,
      reason: `Closes your ${activeMilestone.skillName} gap and keeps your ${input.profile.weeklyHours} hrs/wk cadence on track.`,
      impact: 'Moves Roadmap Progress and Required Skills forward',
      estimatedMinutes: Math.min(activeMilestone.estimatedHours * 30, 60),
      targetTab: 'roadmap',
      ctaLabel: 'Continue Milestone',
    };
  }

  const activeProject = input.projects.find((p) => p.status !== 'completed');
  if (activeProject) {
    return {
      title: `Ship milestone in "${activeProject.title}"`,
      reason:
        'Completing a project converts self-reported skills into Project-Demonstrated Evidence.',
      impact: 'Upgrades skill evidence to 1.0x and updates Portfolio & Resume',
      estimatedMinutes: 45,
      targetTab: 'build',
      ctaLabel: 'Open Project',
    };
  }

  const topGap = input.skillGaps.find((g) => g.priority === 'high');
  if (topGap) {
    return {
      title: `Close high-priority gap in ${topGap.skillName}`,
      reason: `Required at level ${topGap.requiredLevel} for ${input.primaryGoal.title} (currently level ${topGap.currentLevel}).`,
      impact: 'Raises Required Skills Coverage and unlocks intermediate projects',
      estimatedMinutes: 30,
      targetTab: 'learn',
      ctaLabel: 'Start Learning',
    };
  }

  if (!input.resume) {
    return {
      title: 'Generate your evidence-grounded ATS resume',
      reason:
        'Your completed projects and verified skills are ready to be formatted for internship applications.',
      impact: 'Completes Professional Identity readiness pillar',
      estimatedMinutes: 15,
      targetTab: 'identity',
      ctaLabel: 'Build Resume',
    };
  }

  return {
    title: 'Run a targeted technical or behavioral mock interview',
    reason:
      'Practice articulating your completed project architecture under interview constraints.',
    impact: 'Strengthens Interview Readiness and highlights remaining weak spots',
    estimatedMinutes: 20,
    targetTab: 'jobs',
    ctaLabel: 'Start Mock Interview',
  };
}

export function analyzeResumeGrounding(input: {
  targetRole: string;
  summaryBio: string;
  sections: ResumeRecord['sections'];
  skills: StudentSkill[];
  projects: ProjectRecord[];
}): ResumeRecord['atsAudit'] {
  const goalMatch =
    CAREER_BLUEPRINTS.find((b) =>
      input.targetRole.toLowerCase().includes(b.title.split(' ')[0].toLowerCase()),
    ) ?? CAREER_BLUEPRINTS[0];

  const resumeCorpus = [
    input.summaryBio,
    ...input.sections.education.relevantCoursework,
    ...input.sections.experienceAndProjects.flatMap((e) => [
      e.title,
      e.context,
      ...e.bullets,
    ]),
    ...input.sections.skillsByEvidence.demonstrated,
    ...input.sections.skillsByEvidence.assessed,
    ...input.sections.skillsByEvidence.selfReported,
  ]
    .join(' ')
    .toLowerCase();

  const keywords = goalMatch.requiredSkills.map((r) => r.name);
  const matchedKeywords = keywords.filter((kw) =>
    kw
      .toLowerCase()
      .split(/[&\s]+/)
      .some((part) => part.length > 2 && resumeCorpus.includes(part)),
  );
  const missingKeywords = keywords.filter(
    (kw) => !matchedKeywords.includes(kw),
  );

  const groundingWarnings: string[] = [];
  const verifiedSkillNames = new Set(
    input.skills
      .filter((s) => s.evidenceType !== 'self_reported')
      .map((s) => s.name.toLowerCase()),
  );
  for (const claimed of input.sections.skillsByEvidence.demonstrated) {
    const skillRec = input.skills.find(
      (s) => s.name.toLowerCase() === claimed.toLowerCase(),
    );
    if (!skillRec || skillRec.evidenceType !== 'project_demonstrated') {
      groundingWarnings.push(
        `"${claimed}" is listed under Project-Demonstrated skills but has no completed project evidence yet.`,
      );
    }
  }
  for (const claimed of input.sections.skillsByEvidence.assessed) {
    if (!verifiedSkillNames.has(claimed.toLowerCase())) {
      groundingWarnings.push(
        `"${claimed}" is listed under Assessed skills without a recorded passing assessment.`,
      );
    }
  }
  if (
    input.sections.experienceAndProjects.some(
      (item) =>
        !item.groundedProjectId &&
        input.projects.every(
          (p) => p.title.toLowerCase() !== item.title.toLowerCase(),
        ),
    )
  ) {
    groundingWarnings.push(
      'One or more listed project entries are not linked to a verified project record in Build & Showcase.',
    );
  }

  const keywordCoveragePct =
    keywords.length > 0
      ? Math.round((matchedKeywords.length / keywords.length) * 100)
      : 0;

  return {
    keywordCoveragePct,
    matchedKeywords,
    missingKeywords,
    groundingWarnings,
    formulaNote:
      'ATS Coverage = matched role competency keywords / total role blueprint competencies. Grounding checks verify claims against recorded projects and quizzes.',
  };
}

export function matchOpportunity(
  opportunity: OpportunityRecord,
  skills: StudentSkill[],
): {
  matchedSkills: string[];
  missingSkills: string[];
  relevanceLevel: 'High Match' | 'Moderate Match' | 'Stretch Opportunity';
} {
  const studentSkillSet = new Set(
    skills.filter((s) => s.currentLevel >= 1).map((s) => s.name.toLowerCase()),
  );
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of opportunity.skills) {
    const lower = req.toLowerCase();
    const matched = Array.from(studentSkillSet).some(
      (s) => s.includes(lower) || lower.includes(s),
    );
    if (matched) matchedSkills.push(req);
    else missingSkills.push(req);
  }

  const ratio =
    opportunity.skills.length > 0
      ? matchedSkills.length / opportunity.skills.length
      : 0.5;

  const relevanceLevel =
    ratio >= 0.6
      ? 'High Match'
      : ratio >= 0.3
        ? 'Moderate Match'
        : 'Stretch Opportunity';

  return { matchedSkills, missingSkills, relevanceLevel };
}

export function extractSkillsFromJobDescription(
  jobDescription: string,
): string[] {
  const knownTerms = [
    'TypeScript',
    'JavaScript',
    'React',
    'Node.js',
    'Express',
    'Python',
    'SQL',
    'PostgreSQL',
    'Git',
    'Docker',
    'Linux',
    'Testing',
    'REST API',
    'Machine Learning',
    'Pandas',
    'Security',
    'Cloud',
    'HTML/CSS',
  ];

  const lower = jobDescription.toLowerCase();
  const found = knownTerms.filter((term) => lower.includes(term.toLowerCase()));
  return found.length > 0 ? found : ['Problem Solving', 'Git', 'SQL'];
}

export function matchJobRequirements(
  requiredSkills: string[],
  skills: StudentSkill[],
): JobApplicationRecord['matchAnalysis'] {
  const matchedSkills: string[] = [];
  const partialSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of requiredSkills) {
    const lower = req.toLowerCase();
    const found = skills.find(
      (s) =>
        s.name.toLowerCase().includes(lower) ||
        lower.includes(s.name.toLowerCase()),
    );
    if (!found) {
      missingSkills.push(req);
    } else if (
      found.currentLevel >= 3 &&
      found.evidenceType !== 'self_reported'
    ) {
      matchedSkills.push(req);
    } else {
      partialSkills.push(req);
    }
  }

  return {
    matchedSkills,
    partialSkills,
    missingSkills,
    transparencyNote:
      'Matched = level >= 3 with quiz or project evidence. Partial = self-reported or level < 3. Missing = not yet in your profile. Does not predict hiring decisions.',
  };
}

export function simulateCareerSwitch(input: {
  targetSlug: string;
  skills: StudentSkill[];
  projects: ProjectRecord[];
  weeklyHours: number;
}): DigitalTwinSimulation {
  const bp = getCareerBlueprint(input.targetSlug);
  const gaps = calculateSkillGaps(bp.slug, input.skills);
  const transferableSkills = gaps
    .filter((g) => g.currentLevel >= 2)
    .map((g) => g.skillName);
  const newSkillsNeeded = gaps.filter((g) => g.gap > 0);
  const totalGapPoints = newSkillsNeeded.reduce((sum, g) => sum + g.gap, 0);
  const hoursNeeded = totalGapPoints * 10;
  const estimatedAdditionalWeeks = Math.max(
    2,
    Math.ceil(hoursNeeded / Math.max(input.weeklyHours, 4)),
  );

  const projectedReadiness = Math.min(
    95,
    Math.round(
      (transferableSkills.length / Math.max(bp.requiredSkills.length, 1)) * 55 +
        Math.min(input.projects.filter((p) => p.status === 'completed').length * 10, 25),
    ),
  );

  return {
    targetSlug: bp.slug,
    targetTitle: bp.title,
    transferableSkills,
    newSkillsNeeded,
    projectedReadiness,
    estimatedAdditionalWeeks,
    tradeoffNote: `Transitioning to ${bp.title} carries over ${transferableSkills.length} existing skill(s) and requires ~${hoursNeeded} focused study hours across ${newSkillsNeeded.length} gap area(s).`,
  };
}

export function buildCareerTimeline(input: {
  milestones: RoadmapMilestone[];
  projects: ProjectRecord[];
  achievements: AchievementRecord[];
  opportunities: OpportunityRecord[];
}): CareerTimelineEvent[] {
  const events: CareerTimelineEvent[] = [];

  for (const ach of input.achievements.slice(0, 4)) {
    events.push({
      id: `ach-${ach.id}`,
      date: ach.earnedAt.slice(0, 10),
      title: ach.title,
      kind: 'completed',
      module: 'overview',
      detail: ach.description,
    });
  }

  for (const proj of input.projects) {
    events.push({
      id: `proj-${proj.id}`,
      date: (proj.completedAt ?? proj.createdAt).slice(0, 10),
      title: proj.title,
      kind: proj.status === 'completed' ? 'completed' : 'active',
      module: 'build',
      detail: `${proj.difficulty} project · ${proj.skillMappings.join(', ')}`,
    });
  }

  for (const ms of input.milestones) {
    if (ms.status === 'completed') {
      events.push({
        id: `ms-${ms.id}`,
        date: (ms.completedAt ?? new Date().toISOString()).slice(0, 10),
        title: `Week ${ms.weekNumber}: ${ms.title}`,
        kind: 'completed',
        module: 'roadmap',
        detail: `${ms.skillName} milestone completed`,
      });
    } else if (ms.status === 'in_progress') {
      events.push({
        id: `ms-${ms.id}`,
        date: 'Current Focus',
        title: `Week ${ms.weekNumber}: ${ms.title}`,
        kind: 'active',
        module: 'roadmap',
        detail: `${ms.estimatedHours} hrs · ${ms.skillName}`,
      });
    }
  }

  for (const opp of input.opportunities) {
    if (opp.saved) {
      events.push({
        id: `opp-${opp.id}`,
        date: opp.deadline,
        title: opp.title,
        kind: 'upcoming',
        module: 'opportunities',
        detail: `${opp.category} · ${opp.saved.applicationStatus}`,
      });
    }
  }

  return events.slice(0, 12);
}

export function buildDeterministicRoadmapMilestones(input: {
  goalSlug: string;
  weeklyHours: number;
  skills: StudentSkill[];
}): {
  title: string;
  totalWeeks: number;
  summary: string;
  milestones: {
    weekNumber: number;
    monthLabel: string;
    title: string;
    description: string;
    skillName: string;
    dailyTasks: string[];
    estimatedHours: number;
  }[];
} {
  const bp = getCareerBlueprint(input.goalSlug);
  const gaps = calculateSkillGaps(bp.slug, input.skills);
  const orderedSkills = gaps.length > 0 ? gaps : bp.requiredSkills.map((r) => ({
    skillName: r.name,
    category: r.category,
    requiredLevel: r.targetLevel,
    currentLevel: 0,
    evidenceType: 'missing' as const,
    gap: r.targetLevel,
    priority: 'high' as const,
  }));

  const hoursPerWeek = Math.max(4, Math.min(40, input.weeklyHours));
  const milestones = orderedSkills.slice(0, 6).map((gap, index) => {
    const weekNumber = index * 2 + 1;
    const monthNumber = Math.floor((weekNumber - 1) / 4) + 1;
    const isFoundational = gap.currentLevel < 2;
    return {
      weekNumber,
      monthLabel: `Month ${monthNumber}`,
      title: isFoundational
        ? `${gap.skillName} Core Foundations`
        : `Applied ${gap.skillName} & Integration`,
      description: `Close your ${gap.skillName} gap from level ${gap.currentLevel} toward level ${gap.requiredLevel} through focused practice and verification.`,
      skillName: gap.skillName,
      dailyTasks: [
        `Complete 45m guided reading on ${gap.skillName} core patterns`,
        `Build a small isolated exercise demonstrating ${gap.skillName}`,
        `Pass the ${gap.skillName} knowledge check in Learn & Upskill`,
      ],
      estimatedHours: Math.max(4, Math.round(hoursPerWeek * 1.4)),
    };
  });

  return {
    title: `${bp.title} Action Roadmap`,
    totalWeeks: milestones.length * 2,
    summary: `Structured ${milestones.length * 2}-week plan calibrated to ${hoursPerWeek} study hours/week, prioritizing high-impact gaps before portfolio projects.`,
    milestones,
  };
}
