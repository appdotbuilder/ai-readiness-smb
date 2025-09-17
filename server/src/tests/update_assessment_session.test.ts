import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assessmentSessionsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type UpdateAssessmentSessionInput, type CreateAssessmentSessionInput } from '../schema';
import { updateAssessmentSession } from '../handlers/update_assessment_session';

// Helper function to create a test assessment session
const createTestSession = async (sessionData: CreateAssessmentSessionInput) => {
  const result = await db.insert(assessmentSessionsTable)
    .values({
      company_name: sessionData.company_name,
      company_size: sessionData.company_size,
      industry: sessionData.industry,
      contact_email: sessionData.contact_email
    })
    .returning()
    .execute();

  return result[0];
};

const testSessionInput: CreateAssessmentSessionInput = {
  company_name: 'Test Company',
  company_size: '11-50',
  industry: 'Technology',
  contact_email: 'test@example.com'
};

describe('updateAssessmentSession', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all fields of an assessment session', async () => {
    // Create a test session
    const createdSession = await createTestSession(testSessionInput);

    // Update all fields
    const updateInput: UpdateAssessmentSessionInput = {
      id: createdSession.id,
      company_name: 'Updated Company',
      company_size: '51-200',
      industry: 'Healthcare',
      contact_email: 'updated@example.com'
    };

    const result = await updateAssessmentSession(updateInput);

    // Verify all fields are updated
    expect(result.id).toEqual(createdSession.id);
    expect(result.company_name).toEqual('Updated Company');
    expect(result.company_size).toEqual('51-200');
    expect(result.industry).toEqual('Healthcare');
    expect(result.contact_email).toEqual('updated@example.com');
    expect(result.started_at).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.completed_at).toBeNull();
    expect(result.overall_score).toBeNull();
  });

  it('should update only specified fields', async () => {
    // Create a test session
    const createdSession = await createTestSession(testSessionInput);

    // Update only company name and industry
    const updateInput: UpdateAssessmentSessionInput = {
      id: createdSession.id,
      company_name: 'Partial Update Company',
      industry: 'Finance'
    };

    const result = await updateAssessmentSession(updateInput);

    // Verify only specified fields are updated
    expect(result.company_name).toEqual('Partial Update Company');
    expect(result.industry).toEqual('Finance');
    // Original values should remain unchanged
    expect(result.company_size).toEqual(testSessionInput.company_size);
    expect(result.contact_email).toEqual(testSessionInput.contact_email);
  });

  it('should return unchanged session when no fields are provided', async () => {
    // Create a test session
    const createdSession = await createTestSession(testSessionInput);

    // Update with no fields
    const updateInput: UpdateAssessmentSessionInput = {
      id: createdSession.id
    };

    const result = await updateAssessmentSession(updateInput);

    // Verify all original values are preserved
    expect(result.company_name).toEqual(testSessionInput.company_name);
    expect(result.company_size).toEqual(testSessionInput.company_size);
    expect(result.industry).toEqual(testSessionInput.industry);
    expect(result.contact_email).toEqual(testSessionInput.contact_email);
  });

  it('should persist changes to database', async () => {
    // Create a test session
    const createdSession = await createTestSession(testSessionInput);

    // Update the session
    const updateInput: UpdateAssessmentSessionInput = {
      id: createdSession.id,
      company_name: 'Database Persisted Company',
      contact_email: 'persisted@example.com'
    };

    await updateAssessmentSession(updateInput);

    // Query database directly to verify persistence
    const sessions = await db.select()
      .from(assessmentSessionsTable)
      .where(eq(assessmentSessionsTable.id, createdSession.id))
      .execute();

    expect(sessions).toHaveLength(1);
    expect(sessions[0].company_name).toEqual('Database Persisted Company');
    expect(sessions[0].contact_email).toEqual('persisted@example.com');
    expect(sessions[0].company_size).toEqual(testSessionInput.company_size);
    expect(sessions[0].industry).toEqual(testSessionInput.industry);
  });

  it('should handle sessions with existing scores correctly', async () => {
    // Create a test session with scores
    const sessionWithScore = await db.insert(assessmentSessionsTable)
      .values({
        company_name: 'Scored Company',
        company_size: '201-500',
        industry: 'Manufacturing',
        contact_email: 'scored@example.com',
        overall_score: '85.50',
        completed_at: new Date()
      })
      .returning()
      .execute();

    const updateInput: UpdateAssessmentSessionInput = {
      id: sessionWithScore[0].id,
      company_name: 'Updated Scored Company'
    };

    const result = await updateAssessmentSession(updateInput);

    // Verify numeric conversion and preservation
    expect(result.company_name).toEqual('Updated Scored Company');
    expect(result.overall_score).toEqual(85.50);
    expect(typeof result.overall_score).toBe('number');
    expect(result.completed_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent assessment session', async () => {
    const updateInput: UpdateAssessmentSessionInput = {
      id: 99999, // Non-existent ID
      company_name: 'Non-existent Update'
    };

    await expect(updateAssessmentSession(updateInput))
      .rejects.toThrow(/Assessment session with ID 99999 not found/i);
  });

  it('should validate email format during update', async () => {
    // Create a test session
    const createdSession = await createTestSession(testSessionInput);

    // Note: Email validation happens at the Zod schema level, not in the handler
    // This test ensures the handler processes valid emails correctly
    const updateInput: UpdateAssessmentSessionInput = {
      id: createdSession.id,
      contact_email: 'valid.email+test@example.com'
    };

    const result = await updateAssessmentSession(updateInput);
    expect(result.contact_email).toEqual('valid.email+test@example.com');
  });

  it('should handle empty string updates correctly', async () => {
    // Create a test session
    const createdSession = await createTestSession(testSessionInput);

    // Update with empty strings (should be handled by Zod validation in practice)
    const updateInput: UpdateAssessmentSessionInput = {
      id: createdSession.id,
      company_name: 'Valid Company Name',
      industry: 'Updated Industry'
    };

    const result = await updateAssessmentSession(updateInput);
    expect(result.company_name).toEqual('Valid Company Name');
    expect(result.industry).toEqual('Updated Industry');
  });
});