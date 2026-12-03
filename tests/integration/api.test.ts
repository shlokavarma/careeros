import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createNextwardApp } from '../../src/server/app.ts';
import { NextwardDatabase } from '../../src/server/db.ts';
import type { CareerIntelligenceGraphPayload } from '../../src/shared/types.ts';

describe('NEXTWARD End-to-End API Integration & Security Suite', () => {
  let db: NextwardDatabase;
  let app: ReturnType<typeof createNextwardApp>;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = '';
    db = new NextwardDatabase(':memory:');
    app = createNextwardApp(db);
  });

  it('serves health endpoint and rejects unauthenticated requests to protected routes', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const unauthGraph = await request(app).get('/api/graph');
    expect(unauthGraph.status).toBe(401);

    const unauthAgent = await request(app)
      .post('/api/agent/chat')
      .send({ message: 'hello' });
    expect(unauthAgent.status).toBe(401);
  });

  it('completes the full interconnected student journey from signup to agent confirmation and persistence', async () => {
    // 1. Signup & Duplicate / Invalid checks
    const badSignup = await request(app).post('/api/auth/signup').send({
      email: 'bad',
      password: 'short',
      fullName: 'X',
    });
    expect(badSignup.status).toBe(400);

    const signup = await request(app).post('/api/auth/signup').send({
      email: 'alex.student@uni.edu',
      password: 'StrongPassword!2026',
      fullName: 'Alex Student',
    });
    expect(signup.status).toBe(201);
    const token = signup.body.token as string;
    expect(token).toBeTruthy();

    const dupSignup = await request(app).post('/api/auth/signup').send({
      email: 'alex.student@uni.edu',
      password: 'StrongPassword!2026',
      fullName: 'Alex Student',
    });
    expect(dupSignup.status).toBe(409);

    const wrongLogin = await request(app).post('/api/auth/login').send({
      email: 'alex.student@uni.edu',
      password: 'WrongPassword',
    });
    expect(wrongLogin.status).toBe(401);

    // 2. Discovery Assessment & Career Goal
    const disc = await request(app)
      .post('/api/discover/assessment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        interests: ['web apps', 'databases', 'product design'],
        aptitudePreference: 'product',
        currentSkills: [{ name: 'TypeScript', level: 2 }],
        weeklyHours: 14,
        academicYear: '1st Year Undergraduate',
      });
    expect(disc.status).toBe(200);
    expect(disc.body.recommendations[0].slug).toBe('fullstack');

    const setGoal = await request(app)
      .post('/api/discover/goal')
      .set('Authorization', `Bearer ${token}`)
      .send({ slug: 'fullstack', weeklyHours: 14 });
    expect(setGoal.status).toBe(200);
    expect(setGoal.body.primaryGoal.slug).toBe('fullstack');

    // 3. Generate Roadmap & Complete Milestone
    const roadmapRes = await request(app)
      .post('/api/roadmap/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ goalSlug: 'fullstack', weeklyHours: 14 });
    expect(roadmapRes.status).toBe(200);
    expect(roadmapRes.body.aiSource).toBe('deterministic_fallback');
    const firstMsId = roadmapRes.body.graph.milestones[0].id as string;

    const msDone = await request(app)
      .patch(`/api/roadmap/milestones/${firstMsId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' });
    expect(msDone.status).toBe(200);
    expect(msDone.body.milestones[0].status).toBe('completed');

    // 4. Pass Skill Verification Quiz -> Assessment-Verified Evidence
    const quizSubmit = await request(app)
      .post('/api/learn/quiz/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        skillName: 'SQL & Data Modeling',
        correctCount: 3,
        totalQuestions: 3,
      });
    expect(quizSubmit.status).toBe(200);
    expect(quizSubmit.body.passed).toBe(true);
    const sqlSkill = (quizSubmit.body.graph as CareerIntelligenceGraphPayload).skills.find(
      (s) => s.name === 'SQL & Data Modeling',
    );
    expect(sqlSkill?.evidenceType).toBe('assessment_verified');

    // 5. Reject unsafe repo URL & Complete Project -> Project-Demonstrated Evidence
    const badProj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Unsafe Project',
        summary: 'Attempt with javascript scheme URL',
        difficulty: 'beginner',
        techStack: ['React'],
        skillMappings: ['React'],
        milestones: ['Build'],
        repoUrl: 'javascript:alert(1)',
      });
    expect(badProj.status).toBe(400);

    const createProj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Study Group Organizer',
        summary: 'Full-stack TypeScript & React organizer with validated endpoints.',
        difficulty: 'beginner',
        techStack: ['TypeScript', 'React'],
        skillMappings: ['TypeScript', 'React'],
        milestones: ['Design schema', 'Build UI', 'Write tests'],
        repoUrl: 'https://github.com/alex/study-organizer',
      });
    expect(createProj.status).toBe(201);
    const projectId = createProj.body.projectId as string;

    const completeProj = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'completed',
        submissionNotes: 'Implemented accessible filters and unit tests.',
      });
    expect(completeProj.status).toBe(200);
    const updatedGraph = completeProj.body.graph as CareerIntelligenceGraphPayload;
    const reactSkill = updatedGraph.skills.find((s) => s.name === 'React');
    expect(reactSkill?.evidenceType).toBe('project_demonstrated');
    expect(updatedGraph.projectEvidence.length).toBeGreaterThanOrEqual(2);

    // 6. Save Opportunity & Toggle Checklist
    const oppId = updatedGraph.opportunities[0].id;
    const saveOpp = await request(app)
      .post('/api/opportunities/save')
      .set('Authorization', `Bearer ${token}`)
      .send({ opportunityId: oppId });
    expect(saveOpp.status).toBe(200);
    const checklist = saveOpp.body.graph.opportunities.find(
      (o: { id: string }) => o.id === oppId,
    ).saved.checklist;
    checklist[0].done = true;

    const patchOpp = await request(app)
      .patch(`/api/opportunities/${oppId}/checklist`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checklist, applicationStatus: 'applied' });
    expect(patchOpp.status).toBe(200);

    // 7. Generate Grounded ATS Resume
    const genRes = await request(app)
      .post('/api/identity/generate-resume')
      .set('Authorization', `Bearer ${token}`)
      .send({ targetRole: 'Full Stack Software Engineering Intern' });
    expect(genRes.status).toBe(200);
    expect(genRes.body.resume.atsAudit.groundingWarnings).toHaveLength(0);
    expect(genRes.body.resume.sections.experienceAndProjects[0].title).toBe(
      'Study Group Organizer',
    );

    // 8. Analyze Job & Complete Mock Interview
    const jobRes = await request(app)
      .post('/api/jobs/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roleTitle: 'Frontend Engineer Intern',
        company: 'Civic Labs',
        location: 'Remote',
        jobDescription: 'Build React and TypeScript interfaces backed by SQL and Git.',
      });
    expect(jobRes.status).toBe(201);
    const jobId = jobRes.body.jobId as string;

    const intStart = await request(app)
      .post('/api/interviews/start')
      .set('Authorization', `Bearer ${token}`)
      .send({ jobId, roleTitle: 'Frontend Engineer Intern', mode: 'mixed' });
    expect(intStart.status).toBe(201);
    const sessionId = intStart.body.sessionId as string;
    const questions = intStart.body.graph.interviews[0].questions;

    for (const q of questions) {
      const ans = await request(app)
        .post(`/api/interviews/${sessionId}/answer`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          questionId: q.id,
          answer:
            'In Study Group Organizer, I defined strict Zod schemas, verified state transitions with Vitest, and ensured accessible keyboard navigation.',
        });
      expect(ans.status).toBe(200);
    }

    // 9. AI Career Agent Proposal & Explicit Human Approval
    const agentChat = await request(app)
      .post('/api/agent/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Add a roadmap milestone for automated testing' });
    expect(agentChat.status).toBe(200);
    const messages = agentChat.body.graph.agentMessages;
    const lastMsg = messages[messages.length - 1];
    expect(lastMsg.proposedAction).toBeTruthy();
    expect(lastMsg.actionStatus).toBe('pending_approval');

    const countBeforeConfirm = agentChat.body.graph.milestones.length;
    const confirmRes = await request(app)
      .post('/api/agent/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ messageId: lastMsg.id, decision: 'approve' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.milestones.length).toBe(countBeforeConfirm + 1);

    // 10. Persistence Check after fresh GET /api/graph
    const freshGraph = await request(app)
      .get('/api/graph')
      .set('Authorization', `Bearer ${token}`);
    expect(freshGraph.status).toBe(200);
    expect(freshGraph.body.readiness.overallScore).toBeGreaterThan(40);
    expect(freshGraph.body.interviews[0].status).toBe('completed');

    // 11. Cross-User Authorization Isolation Check
    const otherUser = await request(app).post('/api/auth/signup').send({
      email: 'other.student@uni.edu',
      password: 'OtherPassword!2026',
      fullName: 'Other Student',
    });
    const otherToken = otherUser.body.token as string;

    const hijackProject = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ status: 'completed' });
    expect(hijackProject.status).toBe(404);

    // 12. Data Export & Account Deletion
    const exported = await request(app)
      .get('/api/profile/export')
      .set('Authorization', `Bearer ${token}`);
    expect(exported.status).toBe(200);
    expect(exported.body.user.email).toBe('alex.student@uni.edu');

    const deleted = await request(app)
      .delete('/api/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.deleted).toBe(true);

    const afterDelete = await request(app)
      .get('/api/graph')
      .set('Authorization', `Bearer ${token}`);
    expect(afterDelete.status).toBe(401);
  });

  it('supports isolated Hackathon Demo Mode and prevents permanent deletion of demo user', async () => {
    const demoRes = await request(app).post('/api/auth/demo');
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.user.isDemo).toBe(true);
    const demoToken = demoRes.body.token as string;

    const demoGraph = await request(app)
      .get('/api/graph')
      .set('Authorization', `Bearer ${demoToken}`);
    expect(demoGraph.status).toBe(200);
    expect(demoGraph.body.user.fullName).toBe('Maya Lin');
    expect(demoGraph.body.milestones.length).toBeGreaterThanOrEqual(4);

    const forbidDelete = await request(app)
      .delete('/api/profile')
      .set('Authorization', `Bearer ${demoToken}`);
    expect(forbidDelete.status).toBe(403);

    const reset = await request(app)
      .post('/api/auth/demo/reset')
      .set('Authorization', `Bearer ${demoToken}`);
    expect(reset.status).toBe(200);
    expect(reset.body.graph.user.fullName).toBe('Maya Lin');
  });

  it('covers learning explainers, quiz generation, profile updates, manual resume audit, digital twin, and agent rejection', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      email: 'jordan.cs@uni.edu',
      password: 'Password!2026',
      fullName: 'Jordan Lee',
    });
    const token = signup.body.token as string;

    // Profile update
    const profRes = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        university: 'Tech Institute',
        githubUsername: 'jordan-cs',
        weeklyHours: 16,
        bio: 'Second-year CS student exploring cloud systems.',
      });
    expect(profRes.status).toBe(200);
    expect(profRes.body.profile.university).toBe('Tech Institute');

    // Goal + Learning resource status + Concept explainer + Quiz generation
    const goalRes = await request(app)
      .post('/api/discover/goal')
      .set('Authorization', `Bearer ${token}`)
      .send({ slug: 'cloud_sre', weeklyHours: 16 });
    expect(goalRes.status).toBe(200);
    const resId = goalRes.body.learningResources[0].id as string;

    const lrPatch = await request(app)
      .patch(`/api/learn/resources/${resId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'needs_revision', notes: 'Review Docker layers' });
    expect(lrPatch.status).toBe(200);

    const explain = await request(app)
      .post('/api/learn/explain')
      .set('Authorization', `Bearer ${token}`)
      .send({ concept: 'Container Multi-Stage Builds', difficulty: 'intermediate' });
    expect(explain.status).toBe(200);
    expect(explain.body.data.plainExplanation).toBeTruthy();

    const quizGen = await request(app)
      .post('/api/learn/quiz/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ skillName: 'Git & Cloud Deployment', difficulty: 'beginner' });
    expect(quizGen.status).toBe(200);
    expect(quizGen.body.data.questions.length).toBeGreaterThanOrEqual(3);

    // Digital Twin simulation
    const twin = await request(app)
      .get('/api/discover/digital-twin?targetSlug=product_security')
      .set('Authorization', `Bearer ${token}`);
    expect(twin.status).toBe(200);
    expect(twin.body.targetSlug).toBe('product_security');

    // Manual resume update & grounding warning check
    const resumePut = await request(app)
      .put('/api/identity/resume')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Jordan Lee — SRE Intern',
        targetRole: 'Cloud & Site Reliability Engineering Intern',
        summaryBio: 'CS student building containerized services.',
        sections: {
          education: {
            institution: 'Tech Institute',
            degree: 'B.S. Computer Science',
            graduationYear: '2028',
            relevantCoursework: ['Operating Systems'],
          },
          experienceAndProjects: [],
          skillsByEvidence: {
            demonstrated: ['UnverifiedSkill'],
            assessed: [],
            selfReported: ['Linux & Networking'],
          },
        },
      });
    expect(resumePut.status).toBe(200);
    expect(resumePut.body.resume.atsAudit.groundingWarnings.length).toBeGreaterThan(0);

    // Agent chat + Reject action + Notification read
    const chat = await request(app)
      .post('/api/agent/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Recommend a project for me' });
    expect(chat.status).toBe(200);
    const msgs = chat.body.graph.agentMessages;
    const pendingMsg = msgs[msgs.length - 1];
    expect(pendingMsg.actionStatus).toBe('pending_approval');

    const reject = await request(app)
      .post('/api/agent/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ messageId: pendingMsg.id, decision: 'reject' });
    expect(reject.status).toBe(200);
    const rejectedMsg = reject.body.agentMessages.find(
      (m: { id: string }) => m.id === pendingMsg.id,
    );
    expect(rejectedMsg.actionStatus).toBe('rejected');

    const ntfId = reject.body.notifications[0].id as string;
    const readNtf = await request(app)
      .patch(`/api/notifications/${ntfId}/read`)
      .set('Authorization', `Bearer ${token}`);
    expect(readNtf.status).toBe(200);
    expect(readNtf.body.notifications[0].isRead).toBe(true);
  });
});
