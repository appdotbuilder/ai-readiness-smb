import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  assessmentSessionsTable, 
  answersTable, 
  questionsTable, 
  categoryScoresTable 
} from '../db/schema';
import { type CompleteAssessmentInput } from '../schema';
import { completeAssessment } from '../handlers/complete_assessment';
import { eq } from 'drizzle-orm';

// Test input
const testInput: CompleteAssessmentInput = {
  session_id: 1
};

describe('completeAssessment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should complete an assessment session successfully', async () => {
    // Create test session
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com'
      })
      .returning()
      .execute();

    const sessionId = sessionResult[0].id;

    // Create test questions
    const questionsResult = await db.insert(questionsTable)
      .values([
        {
          category: 'data_infrastructure',
          question_text: 'Question 1',
          question_type: 'scale',
          weight: '10.00',
          order_index: 1
        },
        {
          category: 'team_skills', 
          question_text: 'Question 2',
          question_type: 'scale',
          weight: '15.00',
          order_index: 2
        }
      ])
      .returning()
      .execute();

    // Create test answers
    await db.insert(answersTable)
      .values([
        {
          session_id: sessionId,
          question_id: questionsResult[0].id,
          answer_value: '8',
          score: '8.00'
        },
        {
          session_id: sessionId,
          question_id: questionsResult[1].id,
          answer_value: '12',
          score: '12.00'
        }
      ])
      .execute();

    // Complete the assessment
    const result = await completeAssessment({ session_id: sessionId });

    // Verify session completion
    expect(result.id).toEqual(sessionId);
    expect(result.completed_at).toBeInstanceOf(Date);
    expect(typeof result.overall_score).toBe('number');
    expect(result.overall_score).toEqual(80); // (8 + 12) / (10 + 15) * 100 = 80

    // Verify category scores were created
    const categoryScores = await db.select()
      .from(categoryScoresTable)
      .where(eq(categoryScoresTable.session_id, sessionId))
      .execute();

    expect(categoryScores).toHaveLength(2);
    
    const dataInfraScore = categoryScores.find(cs => cs.category === 'data_infrastructure');
    const teamSkillsScore = categoryScores.find(cs => cs.category === 'team_skills');
    
    expect(dataInfraScore).toBeDefined();
    expect(parseFloat(dataInfraScore!.score)).toEqual(8);
    expect(parseFloat(dataInfraScore!.percentage)).toEqual(80); // 8/10 * 100
    
    expect(teamSkillsScore).toBeDefined();
    expect(parseFloat(teamSkillsScore!.score)).toEqual(12);
    expect(parseFloat(teamSkillsScore!.percentage)).toEqual(80); // 12/15 * 100
  });

  it('should throw error for non-existent session', async () => {
    expect(async () => {
      await completeAssessment({ session_id: 999 });
    }).toThrow(/Assessment session 999 not found/);
  });

  it('should throw error for already completed session', async () => {
    // Create and complete a session
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com',
        completed_at: new Date()
      })
      .returning()
      .execute();

    expect(async () => {
      await completeAssessment({ session_id: sessionResult[0].id });
    }).toThrow(/is already completed/);
  });

  it('should throw error for session with no answers', async () => {
    // Create session without answers
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com'
      })
      .returning()
      .execute();

    expect(async () => {
      await completeAssessment({ session_id: sessionResult[0].id });
    }).toThrow(/No answers found for assessment session/);
  });

  it('should handle single category assessment', async () => {
    // Create test session
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com'
      })
      .returning()
      .execute();

    const sessionId = sessionResult[0].id;

    // Create single question
    const questionsResult = await db.insert(questionsTable)
      .values({
        category: 'ai_strategy',
        question_text: 'Single question',
        question_type: 'scale',
        weight: '20.00',
        order_index: 1
      })
      .returning()
      .execute();

    // Create answer
    await db.insert(answersTable)
      .values({
        session_id: sessionId,
        question_id: questionsResult[0].id,
        answer_value: '15',
        score: '15.00'
      })
      .execute();

    // Complete assessment
    const result = await completeAssessment({ session_id: sessionId });

    expect(result.overall_score).toEqual(75); // 15/20 * 100
    
    // Verify single category score
    const categoryScores = await db.select()
      .from(categoryScoresTable)
      .where(eq(categoryScoresTable.session_id, sessionId))
      .execute();

    expect(categoryScores).toHaveLength(1);
    expect(categoryScores[0].category).toEqual('ai_strategy');
    expect(parseFloat(categoryScores[0].percentage)).toEqual(75);
  });

  it('should handle zero scores correctly', async () => {
    // Create test session
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com'
      })
      .returning()
      .execute();

    const sessionId = sessionResult[0].id;

    // Create question
    const questionsResult = await db.insert(questionsTable)
      .values({
        category: 'ethical_guidelines',
        question_text: 'Ethics question',
        question_type: 'scale',
        weight: '10.00',
        order_index: 1
      })
      .returning()
      .execute();

    // Create zero score answer
    await db.insert(answersTable)
      .values({
        session_id: sessionId,
        question_id: questionsResult[0].id,
        answer_value: '0',
        score: '0.00'
      })
      .execute();

    // Complete assessment
    const result = await completeAssessment({ session_id: sessionId });

    expect(result.overall_score).toEqual(0);
    
    const categoryScores = await db.select()
      .from(categoryScoresTable)
      .where(eq(categoryScoresTable.session_id, sessionId))
      .execute();

    expect(categoryScores).toHaveLength(1);
    expect(parseFloat(categoryScores[0].percentage)).toEqual(0);
  });
});