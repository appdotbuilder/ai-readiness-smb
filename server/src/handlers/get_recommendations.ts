import { db } from '../db';
import { recommendationsTable } from '../db/schema';
import { type Recommendation, type AssessmentCategory } from '../schema';
import { eq, and, lte, gte, desc } from 'drizzle-orm';

export async function getRecommendations(category: AssessmentCategory, scorePercentage: number): Promise<Recommendation[]> {
  try {
    // Query recommendations that match the category and score range
    // Convert scorePercentage to string since numeric columns are stored as strings
    const scoreString = scorePercentage.toString();
    
    const results = await db.select()
      .from(recommendationsTable)
      .where(
        and(
          eq(recommendationsTable.category, category),
          lte(recommendationsTable.score_range_min, scoreString),
          gte(recommendationsTable.score_range_max, scoreString)
        )
      )
      .orderBy(
        desc(recommendationsTable.priority) // high, medium, low (descending alphabetically)
      )
      .execute();

    // Convert numeric fields from strings to numbers
    return results.map(recommendation => ({
      ...recommendation,
      score_range_min: parseFloat(recommendation.score_range_min),
      score_range_max: parseFloat(recommendation.score_range_max)
    }));
  } catch (error) {
    console.error('Get recommendations failed:', error);
    throw error;
  }
}