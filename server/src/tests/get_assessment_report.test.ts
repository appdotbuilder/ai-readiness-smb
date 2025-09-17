import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  assessmentSessionsTable, 
  categoryScoresTable, 
  recommendationsTable 
} from '../db/schema';
import { type GetAssessmentReportInput } from '../schema';
import { getAssessmentReport } from '../handlers/get_assessment_report';
import { eq } from 'drizzle-orm';

describe('getAssessmentReport', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  const createTestSession = async (overallScore: number = 75.5) => {
    const sessions = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com',
        completed_at: new Date(),
        overall_score: overallScore.toString()
      })
      .returning()
      .execute();
    
    return sessions[0];
  };

  const createTestCategoryScores = async (sessionId: number) => {
    await db.insert(categoryScoresTable)
      .values([
        {
          session_id: sessionId,
          category: 'data_infrastructure',
          score: '45.5'.toString(),
          max_possible_score: '100.0'.toString(),
          percentage: '45.5'.toString()
        },
        {
          session_id: sessionId,
          category: 'team_skills',
          score: '78.0'.toString(),
          max_possible_score: '100.0'.toString(),
          percentage: '78.0'.toString()
        },
        {
          session_id: sessionId,
          category: 'ai_strategy',
          score: '60.0'.toString(),
          max_possible_score: '100.0'.toString(),
          percentage: '60.0'.toString()
        }
      ])
      .execute();
  };

  const createTestRecommendations = async () => {
    await db.insert(recommendationsTable)
      .values([
        {
          category: 'data_infrastructure',
          score_range_min: '0.0'.toString(),
          score_range_max: '50.0'.toString(),
          title: 'Improve Data Infrastructure',
          description: 'Focus on building robust data pipelines',
          priority: 'high',
          estimated_effort: '3-6 months',
          resources_needed: ['Data Engineer', 'Cloud Infrastructure']
        },
        {
          category: 'team_skills',
          score_range_min: '70.0'.toString(),
          score_range_max: '85.0'.toString(),
          title: 'Advanced Team Training',
          description: 'Provide specialized AI training for team',
          priority: 'medium',
          estimated_effort: '2-3 months',
          resources_needed: ['Training Budget', 'Expert Consultants']
        },
        {
          category: 'ai_strategy',
          score_range_min: '50.0'.toString(),
          score_range_max: '70.0'.toString(),
          title: 'Refine AI Strategy',
          description: 'Develop comprehensive AI roadmap',
          priority: 'high',
          estimated_effort: '1-2 months',
          resources_needed: ['Strategy Team', 'Executive Sponsorship']
        }
      ])
      .execute();
  };

  it('should generate complete assessment report', async () => {
    // Setup test data
    const session = await createTestSession();
    await createTestCategoryScores(session.id);
    await createTestRecommendations();

    const input: GetAssessmentReportInput = { session_id: session.id };
    const result = await getAssessmentReport(input);

    // Verify session data
    expect(result.session.id).toBe(session.id);
    expect(result.session.company_name).toBe('Test Company');
    expect(result.session.overall_score).toBe(75.5);
    expect(typeof result.session.overall_score).toBe('number');

    // Verify category scores
    expect(result.category_scores).toHaveLength(3);
    const dataInfraScore = result.category_scores.find(cs => cs.category === 'data_infrastructure');
    expect(dataInfraScore?.percentage).toBe(45.5);
    expect(typeof dataInfraScore?.score).toBe('number');
    expect(typeof dataInfraScore?.max_possible_score).toBe('number');

    // Verify recommendations
    expect(result.recommendations.length).toBeGreaterThan(0);
    const highPriorityRecs = result.recommendations.filter(r => r.priority === 'high');
    expect(highPriorityRecs.length).toBeGreaterThan(0);

    // Verify readiness level
    expect(['beginner', 'developing', 'advanced', 'expert']).toContain(result.overall_readiness_level);
    expect(result.overall_readiness_level).toBe('advanced'); // 75.5 score

    // Verify next steps
    expect(result.next_steps.length).toBeGreaterThan(0);
    expect(Array.isArray(result.next_steps)).toBe(true);
  });

  it('should determine correct readiness levels', async () => {
    const testCases: Array<{ score: number; expectedLevel: 'beginner' | 'developing' | 'advanced' | 'expert' }> = [
      { score: 25, expectedLevel: 'beginner' },
      { score: 45, expectedLevel: 'developing' },
      { score: 75, expectedLevel: 'advanced' },
      { score: 90, expectedLevel: 'expert' }
    ];

    for (const testCase of testCases) {
      const session = await createTestSession(testCase.score);
      await createTestCategoryScores(session.id);
      await createTestRecommendations();

      const result = await getAssessmentReport({ session_id: session.id });
      expect(result.overall_readiness_level).toBe(testCase.expectedLevel);

      // Cleanup for next iteration
      await db.delete(assessmentSessionsTable)
        .where(eq(assessmentSessionsTable.id, session.id))
        .execute();
    }
  });

  it('should include appropriate recommendations based on category scores', async () => {
    const session = await createTestSession();
    await createTestCategoryScores(session.id);
    await createTestRecommendations();

    const result = await getAssessmentReport({ session_id: session.id });

    // Should include recommendation for data_infrastructure (45.5% in range 0-50)
    const dataInfraRec = result.recommendations.find(r => 
      r.category === 'data_infrastructure' && r.title === 'Improve Data Infrastructure'
    );
    expect(dataInfraRec).toBeDefined();

    // Should include recommendation for team_skills (78.0% in range 70-85)
    const teamSkillsRec = result.recommendations.find(r => 
      r.category === 'team_skills' && r.title === 'Advanced Team Training'
    );
    expect(teamSkillsRec).toBeDefined();

    // Verify numeric conversion
    expect(typeof dataInfraRec?.score_range_min).toBe('number');
    expect(typeof dataInfraRec?.score_range_max).toBe('number');
  });

  it('should generate contextual next steps based on readiness level', async () => {
    // Test beginner level
    const beginnerSession = await createTestSession(25);
    await createTestCategoryScores(beginnerSession.id);
    await createTestRecommendations();

    const beginnerResult = await getAssessmentReport({ session_id: beginnerSession.id });
    expect(beginnerResult.next_steps.some(step => 
      step.includes('foundational data infrastructure')
    )).toBe(true);

    // Test expert level
    const expertSession = await createTestSession(90);
    await createTestCategoryScores(expertSession.id);
    
    const expertResult = await getAssessmentReport({ session_id: expertSession.id });
    expect(expertResult.next_steps.some(step => 
      step.includes('Lead industry AI innovation')
    )).toBe(true);
  });

  it('should throw error for non-existent session', async () => {
    const input: GetAssessmentReportInput = { session_id: 99999 };
    
    await expect(getAssessmentReport(input)).rejects.toThrow(/not found/i);
  });

  it('should throw error for incomplete session', async () => {
    // Create incomplete session (no completed_at or overall_score)
    const incompleteSessions = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Incomplete Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'incomplete@example.com',
        // No completed_at or overall_score
      })
      .returning()
      .execute();

    const input: GetAssessmentReportInput = { session_id: incompleteSessions[0].id };
    
    await expect(getAssessmentReport(input)).rejects.toThrow(/not completed/i);
  });

  it('should sort recommendations by priority correctly', async () => {
    const session = await createTestSession();
    await createTestCategoryScores(session.id);
    
    // Create recommendations with different priorities
    await db.insert(recommendationsTable)
      .values([
        {
          category: 'data_infrastructure',
          score_range_min: '40.0'.toString(),
          score_range_max: '50.0'.toString(),
          title: 'Low Priority Task',
          description: 'Low priority recommendation',
          priority: 'low',
          estimated_effort: '1 week',
          resources_needed: ['Basic Resources']
        },
        {
          category: 'data_infrastructure',
          score_range_min: '40.0'.toString(),
          score_range_max: '50.0'.toString(),
          title: 'High Priority Task',
          description: 'High priority recommendation',
          priority: 'high',
          estimated_effort: '2 weeks',
          resources_needed: ['Critical Resources']
        }
      ])
      .execute();

    const result = await getAssessmentReport({ session_id: session.id });
    
    // Find high priority recommendations in next steps
    const hasHighPriorityInNextSteps = result.next_steps.some(step => 
      step.includes('High Priority Task')
    );
    expect(hasHighPriorityInNextSteps).toBe(true);
  });
});