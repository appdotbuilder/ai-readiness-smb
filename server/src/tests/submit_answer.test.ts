import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { questionsTable, assessmentSessionsTable, answersTable } from '../db/schema';
import { type SubmitAnswerInput } from '../schema';
import { submitAnswer } from '../handlers/submit_answer';
import { eq } from 'drizzle-orm';

describe('submitAnswer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test session
  async function createTestSession() {
    const sessionResult = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Test Company',
        company_size: '11-50',
        industry: 'Technology',
        contact_email: 'test@example.com'
      })
      .returning()
      .execute();
    return sessionResult[0];
  }

  // Helper function to create test question
  async function createTestQuestion(questionType: string, weight: number = 10, options?: string[]) {
    const questionResult = await db.insert(questionsTable)
      .values({
        category: 'data_infrastructure',
        question_text: 'Test question',
        question_type: questionType as any,
        weight: weight.toString(),
        order_index: 1,
        options: options
      })
      .returning()
      .execute();
    return questionResult[0];
  }

  it('should submit a boolean answer with correct score', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('boolean', 10);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: 'true'
    };

    const result = await submitAnswer(testInput);

    expect(result.session_id).toEqual(session.id);
    expect(result.question_id).toEqual(question.id);
    expect(result.answer_value).toEqual('true');
    expect(result.score).toEqual(10); // Full weight for true
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should submit a boolean false answer with zero score', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('boolean', 8);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: 'false'
    };

    const result = await submitAnswer(testInput);

    expect(result.score).toEqual(0); // Zero score for false
  });

  it('should submit a scale answer with proportional score', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('scale', 15);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: '3'
    };

    const result = await submitAnswer(testInput);

    expect(result.score).toEqual(9); // (3/5) * 15 = 9
  });

  it('should submit a multiple choice answer with indexed score', async () => {
    const session = await createTestSession();
    const options = ['Option A', 'Option B', 'Option C', 'Option D'];
    const question = await createTestQuestion('multiple_choice', 20, options);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: '2' // Third option (index 2)
    };

    const result = await submitAnswer(testInput);

    expect(result.score).toEqual(15); // (3/4) * 20 = 15
  });

  it('should submit a text answer with length-based score', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('text', 12);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: 'This is a medium length answer that should get a good score based on its length and content quality.'
    };

    const result = await submitAnswer(testInput);

    expect(result.score).toEqual(12); // Full weight for long text
  });

  it('should save answer to database correctly', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('boolean', 5);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: 'true'
    };

    const result = await submitAnswer(testInput);

    // Verify answer was saved to database
    const savedAnswers = await db.select()
      .from(answersTable)
      .where(eq(answersTable.id, result.id))
      .execute();

    expect(savedAnswers).toHaveLength(1);
    expect(savedAnswers[0].session_id).toEqual(session.id);
    expect(savedAnswers[0].question_id).toEqual(question.id);
    expect(savedAnswers[0].answer_value).toEqual('true');
    expect(parseFloat(savedAnswers[0].score)).toEqual(5);
  });

  it('should throw error for non-existent session', async () => {
    const question = await createTestQuestion('boolean');

    const testInput: SubmitAnswerInput = {
      session_id: 9999, // Non-existent session
      question_id: question.id,
      answer_value: 'true'
    };

    await expect(submitAnswer(testInput)).rejects.toThrow(/session.*not found/i);
  });

  it('should throw error for non-existent question', async () => {
    const session = await createTestSession();

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: 9999, // Non-existent question
      answer_value: 'true'
    };

    await expect(submitAnswer(testInput)).rejects.toThrow(/question.*not found/i);
  });

  it('should throw error for invalid scale value', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('scale', 10);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: '6' // Invalid scale value (should be 1-5)
    };

    await expect(submitAnswer(testInput)).rejects.toThrow(/scale answers must be numbers between 1 and 5/i);
  });

  it('should throw error for invalid multiple choice index', async () => {
    const session = await createTestSession();
    const options = ['Option A', 'Option B'];
    const question = await createTestQuestion('multiple_choice', 10, options);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: '3' // Invalid index (only 0 and 1 available)
    };

    await expect(submitAnswer(testInput)).rejects.toThrow(/multiple choice answer must be a valid option index/i);
  });

  it('should handle empty text answer with zero score', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('text', 15);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: '   ' // Empty/whitespace only
    };

    const result = await submitAnswer(testInput);

    expect(result.score).toEqual(0);
  });

  it('should handle short text answer with partial score', async () => {
    const session = await createTestSession();
    const question = await createTestQuestion('text', 10);

    const testInput: SubmitAnswerInput = {
      session_id: session.id,
      question_id: question.id,
      answer_value: 'Short text' // 10 characters
    };

    const result = await submitAnswer(testInput);

    expect(result.score).toEqual(3); // 10 * 0.3 = 3
  });
});