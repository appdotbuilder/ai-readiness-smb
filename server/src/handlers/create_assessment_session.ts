import { db } from '../db';
import { assessmentSessionsTable } from '../db/schema';
import { type CreateAssessmentSessionInput, type AssessmentSession } from '../schema';

export const createAssessmentSession = async (input: CreateAssessmentSessionInput): Promise<AssessmentSession> => {
  try {
    // Insert assessment session record
    const result = await db.insert(assessmentSessionsTable)
      .values({
        company_name: input.company_name,
        company_size: input.company_size,
        industry: input.industry,
        contact_email: input.contact_email
        // started_at, completed_at, overall_score, and created_at have defaults
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const session = result[0];
    return {
      ...session,
      overall_score: session.overall_score ? parseFloat(session.overall_score) : null
    };
  } catch (error) {
    console.error('Assessment session creation failed:', error);
    throw error;
  }
};