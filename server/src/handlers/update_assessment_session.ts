import { db } from '../db';
import { assessmentSessionsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type UpdateAssessmentSessionInput, type AssessmentSession } from '../schema';

export const updateAssessmentSession = async (input: UpdateAssessmentSessionInput): Promise<AssessmentSession> => {
  try {
    // First, check if the assessment session exists
    const existingSessions = await db.select()
      .from(assessmentSessionsTable)
      .where(eq(assessmentSessionsTable.id, input.id))
      .execute();

    if (existingSessions.length === 0) {
      throw new Error(`Assessment session with ID ${input.id} not found`);
    }

    // Build the update object with only provided fields
    const updateData: Partial<typeof assessmentSessionsTable.$inferInsert> = {};
    
    if (input.company_name !== undefined) {
      updateData.company_name = input.company_name;
    }
    
    if (input.company_size !== undefined) {
      updateData.company_size = input.company_size;
    }
    
    if (input.industry !== undefined) {
      updateData.industry = input.industry;
    }
    
    if (input.contact_email !== undefined) {
      updateData.contact_email = input.contact_email;
    }

    // If no fields to update, return the existing session
    if (Object.keys(updateData).length === 0) {
      const session = existingSessions[0];
      return {
        ...session,
        overall_score: session.overall_score ? parseFloat(session.overall_score) : null
      };
    }

    // Update the assessment session
    const result = await db.update(assessmentSessionsTable)
      .set(updateData)
      .where(eq(assessmentSessionsTable.id, input.id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const session = result[0];
    return {
      ...session,
      overall_score: session.overall_score ? parseFloat(session.overall_score) : null
    };
  } catch (error) {
    console.error('Assessment session update failed:', error);
    throw error;
  }
};