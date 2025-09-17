import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { assessmentSessionsTable } from '../db/schema';
import { type CreateAssessmentSessionInput } from '../schema';
import { createAssessmentSession } from '../handlers/create_assessment_session';
import { eq, and, gte, lt } from 'drizzle-orm';

// Simple test input
const testInput: CreateAssessmentSessionInput = {
  company_name: 'Tech Solutions Inc',
  company_size: '11-50',
  industry: 'Technology',
  contact_email: 'ceo@techsolutions.com'
};

describe('createAssessmentSession', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create an assessment session', async () => {
    const result = await createAssessmentSession(testInput);

    // Basic field validation
    expect(result.company_name).toEqual('Tech Solutions Inc');
    expect(result.company_size).toEqual('11-50');
    expect(result.industry).toEqual('Technology');
    expect(result.contact_email).toEqual('ceo@techsolutions.com');
    expect(result.id).toBeDefined();
    expect(result.started_at).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.completed_at).toBeNull();
    expect(result.overall_score).toBeNull();
  });

  it('should save assessment session to database', async () => {
    const result = await createAssessmentSession(testInput);

    // Query using proper drizzle syntax
    const sessions = await db.select()
      .from(assessmentSessionsTable)
      .where(eq(assessmentSessionsTable.id, result.id))
      .execute();

    expect(sessions).toHaveLength(1);
    expect(sessions[0].company_name).toEqual('Tech Solutions Inc');
    expect(sessions[0].company_size).toEqual('11-50');
    expect(sessions[0].industry).toEqual('Technology');
    expect(sessions[0].contact_email).toEqual('ceo@techsolutions.com');
    expect(sessions[0].started_at).toBeInstanceOf(Date);
    expect(sessions[0].created_at).toBeInstanceOf(Date);
    expect(sessions[0].completed_at).toBeNull();
    expect(sessions[0].overall_score).toBeNull();
  });

  it('should handle different company sizes correctly', async () => {
    const inputs = [
      { ...testInput, company_size: '1-10', company_name: 'Small Business' },
      { ...testInput, company_size: '51-200', company_name: 'Medium Business' },
      { ...testInput, company_size: '200+', company_name: 'Large Business' }
    ];

    const results = await Promise.all(
      inputs.map(input => createAssessmentSession(input))
    );

    expect(results).toHaveLength(3);
    expect(results[0].company_size).toEqual('1-10');
    expect(results[1].company_size).toEqual('51-200');
    expect(results[2].company_size).toEqual('200+');
  });

  it('should query sessions by date range correctly', async () => {
    // Create test sessions
    await createAssessmentSession(testInput);
    await createAssessmentSession({
      ...testInput,
      company_name: 'Another Company',
      contact_email: 'admin@another.com'
    });

    // Test date filtering
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Query sessions created today
    const sessions = await db.select()
      .from(assessmentSessionsTable)
      .where(
        and(
          gte(assessmentSessionsTable.created_at, yesterday),
          lt(assessmentSessionsTable.created_at, tomorrow)
        )
      )
      .execute();

    expect(sessions.length).toBeGreaterThan(0);
    sessions.forEach(session => {
      expect(session.created_at).toBeInstanceOf(Date);
      expect(session.created_at >= yesterday).toBe(true);
      expect(session.created_at < tomorrow).toBe(true);
    });
  });

  it('should handle various industries correctly', async () => {
    const industries = ['Healthcare', 'Finance', 'Manufacturing', 'Retail', 'Education'];
    
    const results = await Promise.all(
      industries.map((industry, index) => 
        createAssessmentSession({
          ...testInput,
          industry,
          company_name: `${industry} Corp ${index}`,
          contact_email: `contact${index}@${industry.toLowerCase()}.com`
        })
      )
    );

    expect(results).toHaveLength(5);
    industries.forEach((industry, index) => {
      expect(results[index].industry).toEqual(industry);
      expect(results[index].company_name).toEqual(`${industry} Corp ${index}`);
    });
  });

  it('should set proper default timestamps', async () => {
    const beforeCreation = new Date();
    const result = await createAssessmentSession(testInput);
    const afterCreation = new Date();

    // Verify started_at is set to current time
    expect(result.started_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.started_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());

    // Verify created_at is set to current time
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());

    // Verify initial state
    expect(result.completed_at).toBeNull();
    expect(result.overall_score).toBeNull();
  });
});