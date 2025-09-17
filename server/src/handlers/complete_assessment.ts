import { db } from '../db';
import { 
  assessmentSessionsTable, 
  answersTable, 
  questionsTable, 
  categoryScoresTable 
} from '../db/schema';
import { type CompleteAssessmentInput, type AssessmentSession } from '../schema';
import { eq, and, sum } from 'drizzle-orm';

export const completeAssessment = async (input: CompleteAssessmentInput): Promise<AssessmentSession> => {
  try {
    // First, verify the session exists and isn't already completed
    const sessions = await db.select()
      .from(assessmentSessionsTable)
      .where(eq(assessmentSessionsTable.id, input.session_id))
      .execute();

    if (sessions.length === 0) {
      throw new Error(`Assessment session ${input.session_id} not found`);
    }

    const session = sessions[0];
    if (session.completed_at !== null) {
      throw new Error(`Assessment session ${input.session_id} is already completed`);
    }

    // Get all answers for this session with their questions
    const answersWithQuestions = await db.select()
      .from(answersTable)
      .innerJoin(questionsTable, eq(answersTable.question_id, questionsTable.id))
      .where(eq(answersTable.session_id, input.session_id))
      .execute();

    if (answersWithQuestions.length === 0) {
      throw new Error(`No answers found for assessment session ${input.session_id}`);
    }

    // Group answers by category and calculate category scores
    const categoryData = new Map();
    
    for (const result of answersWithQuestions) {
      const answer = result.answers;
      const question = result.questions;
      
      const category = question.category;
      
      if (!categoryData.has(category)) {
        categoryData.set(category, {
          totalScore: 0,
          maxPossibleScore: 0
        });
      }
      
      const data = categoryData.get(category);
      data.totalScore += parseFloat(answer.score);
      data.maxPossibleScore += parseFloat(question.weight);
    }

    // Calculate overall score
    let overallTotalScore = 0;
    let overallMaxScore = 0;
    
    for (const [category, data] of categoryData) {
      overallTotalScore += data.totalScore;
      overallMaxScore += data.maxPossibleScore;
    }
    
    const overallScore = overallMaxScore > 0 ? (overallTotalScore / overallMaxScore) * 100 : 0;

    // Insert category scores
    const categoryScoreInserts = Array.from(categoryData.entries()).map(([category, data]) => {
      const percentage = data.maxPossibleScore > 0 ? (data.totalScore / data.maxPossibleScore) * 100 : 0;
      
      return {
        session_id: input.session_id,
        category,
        score: data.totalScore.toString(),
        max_possible_score: data.maxPossibleScore.toString(),
        percentage: percentage.toString()
      };
    });

    if (categoryScoreInserts.length > 0) {
      await db.insert(categoryScoresTable)
        .values(categoryScoreInserts)
        .execute();
    }

    // Update the assessment session as completed
    const completedSessions = await db.update(assessmentSessionsTable)
      .set({
        completed_at: new Date(),
        overall_score: overallScore.toString()
      })
      .where(eq(assessmentSessionsTable.id, input.session_id))
      .returning()
      .execute();

    const completedSession = completedSessions[0];
    
    // Convert numeric fields back to numbers
    return {
      ...completedSession,
      overall_score: completedSession.overall_score ? parseFloat(completedSession.overall_score) : null
    };

  } catch (error) {
    console.error('Assessment completion failed:', error);
    throw error;
  }
};