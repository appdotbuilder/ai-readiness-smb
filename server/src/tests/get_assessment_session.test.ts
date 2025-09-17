import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assessmentSessionsTable } from '../db/schema';
import { getAssessmentSession } from '../handlers/get_assessment_session';

describe('getAssessmentSession', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should retrieve an assessment session by ID', async () => {
    // Create a test session
    const testSession = {
      company_name: 'Test Company',
      company_size: '11-50',
      industry: 'Technology',
      contact_email: 'test@example.com'
    };

    const insertResult = await db.insert(assessmentSessionsTable)
      .values(testSession)
      .returning()
      .execute();

    const sessionId = insertResult[0].id;

    // Get the session using our handler
    const result = await getAssessmentSession(sessionId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(sessionId);
    expect(result!.company_name).toEqual('Test Company');
    expect(result!.company_size).toEqual('11-50');
    expect(result!.industry).toEqual('Technology');
    expect(result!.contact_email).toEqual('test@example.com');
    expect(result!.started_at).toBeInstanceOf(Date);
    expect(result!.completed_at).toBeNull();
    expect(result!.overall_score).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should retrieve session with completed assessment data', async () => {
    // Create a completed test session with overall score
    const completedSession = {
      company_name: 'Completed Company',
      company_size: '51-200',
      industry: 'Healthcare',
      contact_email: 'completed@example.com',
      completed_at: new Date(),
      overall_score: '85.50' // Stored as string in database
    };

    const insertResult = await db.insert(assessmentSessionsTable)
      .values(completedSession)
      .returning()
      .execute();

    const sessionId = insertResult[0].id;

    // Get the session using our handler
    const result = await getAssessmentSession(sessionId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(sessionId);
    expect(result!.company_name).toEqual('Completed Company');
    expect(result!.company_size).toEqual('51-200');
    expect(result!.industry).toEqual('Healthcare');
    expect(result!.contact_email).toEqual('completed@example.com');
    expect(result!.completed_at).toBeInstanceOf(Date);
    expect(result!.overall_score).toEqual(85.50); // Should be converted to number
    expect(typeof result!.overall_score).toEqual('number');
  });

  it('should return null for non-existent session', async () => {
    // Try to get a session that doesn't exist
    const result = await getAssessmentSession(99999);

    expect(result).toBeNull();
  });

  it('should handle sessions with partial data correctly', async () => {
    // Create session with minimal required data
    const minimalSession = {
      company_name: 'Minimal Company',
      company_size: '1-10',
      industry: 'Finance',
      contact_email: 'minimal@example.com'
      // No completed_at or overall_score
    };

    const insertResult = await db.insert(assessmentSessionsTable)
      .values(minimalSession)
      .returning()
      .execute();

    const sessionId = insertResult[0].id;

    // Get the session using our handler
    const result = await getAssessmentSession(sessionId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(sessionId);
    expect(result!.company_name).toEqual('Minimal Company');
    expect(result!.completed_at).toBeNull();
    expect(result!.overall_score).toBeNull();
  });

  it('should retrieve session by exact ID match', async () => {
    // Create multiple sessions to ensure we get the right one
    const sessions = [
      {
        company_name: 'First Company',
        company_size: '1-10',
        industry: 'Technology',
        contact_email: 'first@example.com'
      },
      {
        company_name: 'Second Company',
        company_size: '11-50',
        industry: 'Healthcare',
        contact_email: 'second@example.com'
      },
      {
        company_name: 'Third Company',
        company_size: '51-200',
        industry: 'Finance',
        contact_email: 'third@example.com'
      }
    ];

    // Insert all sessions
    const insertPromises = sessions.map(session =>
      db.insert(assessmentSessionsTable).values(session).returning().execute()
    );
    const results = await Promise.all(insertPromises);

    // Get the middle session
    const middleSessionId = results[1][0].id;
    const retrievedSession = await getAssessmentSession(middleSessionId);

    expect(retrievedSession).not.toBeNull();
    expect(retrievedSession!.id).toEqual(middleSessionId);
    expect(retrievedSession!.company_name).toEqual('Second Company');
    expect(retrievedSession!.industry).toEqual('Healthcare');
  });

  it('should handle zero as session ID correctly', async () => {
    // Test edge case with ID 0
    const result = await getAssessmentSession(0);
    expect(result).toBeNull();
  });

  it('should handle negative session ID correctly', async () => {
    // Test edge case with negative ID
    const result = await getAssessmentSession(-1);
    expect(result).toBeNull();
  });
});