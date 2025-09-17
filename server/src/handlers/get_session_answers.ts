import { db } from '../db';
import { answersTable } from '../db/schema';
import { type Answer } from '../schema';
import { eq } from 'drizzle-orm';

export const getSessionAnswers = async (sessionId: number): Promise<Answer[]> => {
  try {
    // Query all answers for the given session ID
    const results = await db.select()
      .from(answersTable)
      .where(eq(answersTable.session_id, sessionId))
      .execute();

    // Convert numeric fields back to numbers before returning
    return results.map(answer => ({
      ...answer,
      score: parseFloat(answer.score) // Convert string back to number
    }));
  } catch (error) {
    console.error('Failed to retrieve session answers:', error);
    throw error;
  }
};