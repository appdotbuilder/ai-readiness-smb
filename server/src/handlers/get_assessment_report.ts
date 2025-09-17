import { db } from '../db';
import { assessmentSessionsTable, categoryScoresTable, recommendationsTable } from '../db/schema';
import { type GetAssessmentReportInput, type AssessmentReport } from '../schema';
import { eq, and, gte, lte } from 'drizzle-orm';

export async function getAssessmentReport(input: GetAssessmentReportInput): Promise<AssessmentReport> {
  try {
    // 1. Get session details
    const sessions = await db.select()
      .from(assessmentSessionsTable)
      .where(eq(assessmentSessionsTable.id, input.session_id))
      .execute();

    if (sessions.length === 0) {
      throw new Error(`Assessment session with id ${input.session_id} not found`);
    }

    const session = sessions[0];

    // Ensure session is completed
    if (!session.completed_at || !session.overall_score) {
      throw new Error(`Assessment session ${input.session_id} is not completed`);
    }

    // Convert numeric fields back to numbers
    const sessionData = {
      ...session,
      overall_score: parseFloat(session.overall_score)
    };

    // 2. Get category scores
    const categoryScores = await db.select()
      .from(categoryScoresTable)
      .where(eq(categoryScoresTable.session_id, input.session_id))
      .execute();

    const categoryScoresData = categoryScores.map(score => ({
      ...score,
      score: parseFloat(score.score),
      max_possible_score: parseFloat(score.max_possible_score),
      percentage: parseFloat(score.percentage)
    }));

    // 3. Get recommendations based on category scores
    const recommendations = [];
    for (const categoryScore of categoryScoresData) {
      const categoryRecommendations = await db.select()
        .from(recommendationsTable)
        .where(
          and(
            eq(recommendationsTable.category, categoryScore.category),
            lte(recommendationsTable.score_range_min, categoryScore.percentage.toString()),
            gte(recommendationsTable.score_range_max, categoryScore.percentage.toString())
          )
        )
        .execute();

      recommendations.push(...categoryRecommendations.map(rec => ({
        ...rec,
        score_range_min: parseFloat(rec.score_range_min),
        score_range_max: parseFloat(rec.score_range_max)
      })));
    }

    // 4. Determine overall readiness level based on overall score
    let overallReadinessLevel: 'beginner' | 'developing' | 'advanced' | 'expert';
    if (sessionData.overall_score < 30) {
      overallReadinessLevel = 'beginner';
    } else if (sessionData.overall_score < 60) {
      overallReadinessLevel = 'developing';
    } else if (sessionData.overall_score < 85) {
      overallReadinessLevel = 'advanced';
    } else {
      overallReadinessLevel = 'expert';
    }

    // 5. Generate prioritized next steps based on recommendations and readiness level
    const nextSteps = [];

    // Sort recommendations by priority (high -> medium -> low) and score percentage (lowest first)
    const prioritySortedRecommendations = recommendations.sort((a, b) => {
      const priorityOrder = { 'high': 0, 'medium': 1, 'low': 2 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      // If same priority, sort by category score (lowest percentage first for highest impact)
      const aCategoryScore = categoryScoresData.find(cs => cs.category === a.category);
      const bCategoryScore = categoryScoresData.find(cs => cs.category === b.category);
      return (aCategoryScore?.percentage || 100) - (bCategoryScore?.percentage || 100);
    });

    // Generate next steps based on readiness level
    if (overallReadinessLevel === 'beginner') {
      nextSteps.push(
        'Start with foundational data infrastructure assessment',
        'Identify key team members for AI skill development',
        'Define initial AI use cases and business objectives'
      );
    } else if (overallReadinessLevel === 'developing') {
      nextSteps.push(
        'Strengthen areas with lowest category scores',
        'Develop comprehensive AI strategy document',
        'Begin pilot AI projects in low-risk areas'
      );
    } else if (overallReadinessLevel === 'advanced') {
      nextSteps.push(
        'Scale successful AI initiatives across departments',
        'Implement advanced AI governance frameworks',
        'Invest in cutting-edge AI technologies and talent'
      );
    } else {
      nextSteps.push(
        'Lead industry AI innovation and best practices',
        'Mentor other organizations in AI adoption',
        'Explore emerging AI technologies and research partnerships'
      );
    }

    // Add top 3 high-priority recommendations as next steps
    const highPrioritySteps = prioritySortedRecommendations
      .filter(rec => rec.priority === 'high')
      .slice(0, 3)
      .map(rec => rec.title);
    
    nextSteps.push(...highPrioritySteps);

    return {
      session: sessionData,
      category_scores: categoryScoresData,
      recommendations,
      overall_readiness_level: overallReadinessLevel,
      next_steps: nextSteps
    };
  } catch (error) {
    console.error('Assessment report generation failed:', error);
    throw error;
  }
}