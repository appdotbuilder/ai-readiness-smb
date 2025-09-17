import { db } from '../db';
import { answersTable, questionsTable, assessmentSessionsTable } from '../db/schema';
import { type SubmitAnswerInput, type Answer } from '../schema';
import { eq } from 'drizzle-orm';

export const submitAnswer = async (input: SubmitAnswerInput): Promise<Answer> => {
  try {
    // First, verify that the session exists
    const session = await db.select()
      .from(assessmentSessionsTable)
      .where(eq(assessmentSessionsTable.id, input.session_id))
      .execute();

    if (session.length === 0) {
      throw new Error(`Assessment session with id ${input.session_id} not found`);
    }

    // Verify that the question exists and get its details for scoring
    const question = await db.select()
      .from(questionsTable)
      .where(eq(questionsTable.id, input.question_id))
      .execute();

    if (question.length === 0) {
      throw new Error(`Question with id ${input.question_id} not found`);
    }

    const questionData = question[0];
    
    // Calculate score based on question type and answer value
    const score = calculateAnswerScore(questionData, input.answer_value);

    // Insert the answer record
    const result = await db.insert(answersTable)
      .values({
        session_id: input.session_id,
        question_id: input.question_id,
        answer_value: input.answer_value,
        score: score.toString() // Convert number to string for numeric column
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const answer = result[0];
    return {
      ...answer,
      score: parseFloat(answer.score) // Convert string back to number
    };
  } catch (error) {
    console.error('Answer submission failed:', error);
    throw error;
  }
};

// Helper function to calculate answer score based on question type
function calculateAnswerScore(questionData: any, answerValue: string): number {
  const weight = parseFloat(questionData.weight);
  
  switch (questionData.question_type) {
    case 'boolean':
      // For boolean questions, "true" gets full weight, "false" gets 0
      return answerValue.toLowerCase() === 'true' ? weight : 0;
      
    case 'scale':
      // For scale questions, assume 1-5 scale and calculate proportional score
      const scaleValue = parseFloat(answerValue);
      if (isNaN(scaleValue) || scaleValue < 1 || scaleValue > 5) {
        throw new Error('Scale answers must be numbers between 1 and 5');
      }
      return (scaleValue / 5) * weight;
      
    case 'multiple_choice':
      // For multiple choice, assume options are indexed starting from 0
      // Higher index = better score (last option gets full weight)
      const optionIndex = parseInt(answerValue);
      const totalOptions = questionData.options ? questionData.options.length : 1;
      if (isNaN(optionIndex) || optionIndex < 0 || optionIndex >= totalOptions) {
        throw new Error(`Multiple choice answer must be a valid option index (0-${totalOptions - 1})`);
      }
      return ((optionIndex + 1) / totalOptions) * weight;
      
    case 'text':
      // For text questions, give partial credit based on answer length
      // This is a simple heuristic - in practice you might want more sophisticated scoring
      const textLength = answerValue.trim().length;
      if (textLength === 0) return 0;
      if (textLength < 20) return weight * 0.3;
      if (textLength < 100) return weight * 0.7;
      return weight;
      
    default:
      // Default case - give full weight
      return weight;
  }
}