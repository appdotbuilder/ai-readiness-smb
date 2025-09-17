import { db } from '../db';
import { assessmentSessionsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type AssessmentSession } from '../schema';

export const getAssessmentSession = async (sessionId: number): Promise<AssessmentSession | null> => {
  try {
    // Query the database for the session
    const result = await db.select()
      .from(assessmentSessionsTable)
      .where(eq(assessmentSessionsTable.id, sessionId))
      .limit(1)
      .execute();

    // Return null if session not found
    if (result.length === 0) {
      return null;
    }

    const session = result[0];

    // Convert numeric fields back to numbers for the response
    return {
      ...session,
      overall_score: session.overall_score ? parseFloat(session.overall_score) : null
    };
  } catch (error) {
    console.error('Get assessment session failed:', error);
    throw error;
  }
};