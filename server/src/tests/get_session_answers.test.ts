import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { answersTable, assessmentSessionsTable, questionsTable } from '../db/schema';
import { getSessionAnswers } from '../handlers/get_session_answers';

describe('getSessionAnswers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array for session with no answers', async () => {
    // Create a session but no answers
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com'
      })
      .returning()
      .execute();

    const result = await getSessionAnswers(sessionResult[0].id);

    expect(result).toEqual([]);
  });

  it('should return answers for a specific session', async () => {
    // Create prerequisite data
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com'
      })
      .returning()
      .execute();

    const questionResult = await db.insert(questionsTable)
      .values({
        category: 'data_infrastructure',
        question_text: 'Test Question',
        question_type: 'multiple_choice',
        weight: '1.0',
        order_index: 1
      })
      .returning()
      .execute();

    // Create test answers
    const answerData = [
      {
        session_id: sessionResult[0].id,
        question_id: questionResult[0].id,
        answer_value: 'Option A',
        score: '3.5'
      },
      {
        session_id: sessionResult[0].id,
        question_id: questionResult[0].id,
        answer_value: 'Option B',
        score: '4.2'
      }
    ];

    const answersResult = await db.insert(answersTable)
      .values(answerData)
      .returning()
      .execute();

    const result = await getSessionAnswers(sessionResult[0].id);

    // Should return 2 answers
    expect(result).toHaveLength(2);

    // Check first answer
    expect(result[0].id).toEqual(answersResult[0].id);
    expect(result[0].session_id).toEqual(sessionResult[0].id);
    expect(result[0].question_id).toEqual(questionResult[0].id);
    expect(result[0].answer_value).toEqual('Option A');
    expect(result[0].score).toEqual(3.5);
    expect(typeof result[0].score).toBe('number'); // Ensure numeric conversion
    expect(result[0].created_at).toBeInstanceOf(Date);

    // Check second answer
    expect(result[1].id).toEqual(answersResult[1].id);
    expect(result[1].session_id).toEqual(sessionResult[0].id);
    expect(result[1].question_id).toEqual(questionResult[0].id);
    expect(result[1].answer_value).toEqual('Option B');
    expect(result[1].score).toEqual(4.2);
    expect(typeof result[1].score).toBe('number'); // Ensure numeric conversion
    expect(result[1].created_at).toBeInstanceOf(Date);
  });

  it('should only return answers for the specified session', async () => {
    // Create two different sessions
    const session1Result = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Company 1',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test1@example.com'
      })
      .returning()
      .execute();

    const session2Result = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Company 2',
        company_size: '51-200',
        industry: 'Healthcare',
        contact_email: 'test2@example.com'
      })
      .returning()
      .execute();

    const questionResult = await db.insert(questionsTable)
      .values({
        category: 'ai_strategy',
        question_text: 'Test Question',
        question_type: 'scale',
        weight: '2.0',
        order_index: 1
      })
      .returning()
      .execute();

    // Create answers for both sessions
    await db.insert(answersTable)
      .values([
        {
          session_id: session1Result[0].id,
          question_id: questionResult[0].id,
          answer_value: 'Answer for session 1',
          score: '2.5'
        },
        {
          session_id: session2Result[0].id,
          question_id: questionResult[0].id,
          answer_value: 'Answer for session 2',
          score: '3.7'
        }
      ])
      .execute();

    // Query answers for session 1 only
    const result = await getSessionAnswers(session1Result[0].id);

    // Should only return 1 answer
    expect(result).toHaveLength(1);
    expect(result[0].session_id).toEqual(session1Result[0].id);
    expect(result[0].answer_value).toEqual('Answer for session 1');
    expect(result[0].score).toEqual(2.5);
    expect(typeof result[0].score).toBe('number');
  });

  it('should handle multiple answers with different question types', async () => {
    // Create prerequisite data
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Multi-Question Company',
        company_size: '201-500',
        industry: 'Finance',
        contact_email: 'multi@example.com'
      })
      .returning()
      .execute();

    // Create multiple questions of different types
    const questionsResult = await db.insert(questionsTable)
      .values([
        {
          category: 'data_infrastructure',
          question_text: 'Multiple Choice Question',
          question_type: 'multiple_choice',
          weight: '1.5',
          order_index: 1
        },
        {
          category: 'team_skills',
          question_text: 'Scale Question',
          question_type: 'scale',
          weight: '2.0',
          order_index: 2
        },
        {
          category: 'ethical_guidelines',
          question_text: 'Boolean Question',
          question_type: 'boolean',
          weight: '1.0',
          order_index: 3
        }
      ])
      .returning()
      .execute();

    // Create answers for all questions
    await db.insert(answersTable)
      .values([
        {
          session_id: sessionResult[0].id,
          question_id: questionsResult[0].id,
          answer_value: 'Option C',
          score: '4.0'
        },
        {
          session_id: sessionResult[0].id,
          question_id: questionsResult[1].id,
          answer_value: '8',
          score: '3.2'
        },
        {
          session_id: sessionResult[0].id,
          question_id: questionsResult[2].id,
          answer_value: 'true',
          score: '5.0'
        }
      ])
      .execute();

    const result = await getSessionAnswers(sessionResult[0].id);

    // Should return all 3 answers
    expect(result).toHaveLength(3);

    // Check that all answers belong to the correct session
    result.forEach(answer => {
      expect(answer.session_id).toEqual(sessionResult[0].id);
      expect(typeof answer.score).toBe('number');
      expect(answer.created_at).toBeInstanceOf(Date);
    });

    // Check specific answer values
    const answerValues = result.map(a => a.answer_value).sort();
    expect(answerValues).toEqual(['8', 'Option C', 'true']);

    // Check score conversions
    const scores = result.map(a => a.score).sort();
    expect(scores).toEqual([3.2, 4.0, 5.0]);
  });

  it('should return empty array for non-existent session', async () => {
    // Try to get answers for a session ID that doesn't exist
    const result = await getSessionAnswers(99999);

    expect(result).toEqual([]);
  });
});