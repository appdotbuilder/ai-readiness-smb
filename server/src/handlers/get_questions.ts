import { db } from '../db';
import { questionsTable } from '../db/schema';
import { type Question, type AssessmentCategory } from '../schema';
import { eq, asc } from 'drizzle-orm';

export async function getQuestions(category?: AssessmentCategory): Promise<Question[]> {
  try {
    // Build query with proper type handling
    const baseQuery = db.select().from(questionsTable);
    
    let results;
    if (category) {
      results = await baseQuery
        .where(eq(questionsTable.category, category))
        .orderBy(asc(questionsTable.order_index))
        .execute();
    } else {
      results = await baseQuery
        .orderBy(asc(questionsTable.order_index))
        .execute();
    }

    // Convert numeric fields to numbers as they come back as strings from PostgreSQL
    return results.map(question => ({
      ...question,
      weight: parseFloat(question.weight) // Convert numeric field to number
    }));
  } catch (error) {
    console.error('Failed to fetch questions:', error);
    throw error;
  }
}