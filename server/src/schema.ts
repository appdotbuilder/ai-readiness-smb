import { z } from 'zod';

// Assessment categories enum
export const assessmentCategorySchema = z.enum([
  'data_infrastructure',
  'team_skills',
  'ai_strategy',
  'ethical_guidelines',
  'budget_allocation'
]);

export type AssessmentCategory = z.infer<typeof assessmentCategorySchema>;

// Assessment question types
export const questionTypeSchema = z.enum([
  'multiple_choice',
  'scale',
  'boolean',
  'text'
]);

export type QuestionType = z.infer<typeof questionTypeSchema>;

// Question schema
export const questionSchema = z.object({
  id: z.number(),
  category: assessmentCategorySchema,
  question_text: z.string(),
  question_type: questionTypeSchema,
  options: z.array(z.string()).nullable(), // For multiple choice questions
  weight: z.number(), // Weight for scoring calculation
  order_index: z.number().int(),
  created_at: z.coerce.date()
});

export type Question = z.infer<typeof questionSchema>;

// Assessment session schema
export const assessmentSessionSchema = z.object({
  id: z.number(),
  company_name: z.string(),
  company_size: z.string(), // e.g., "1-10", "11-50", "51-200"
  industry: z.string(),
  contact_email: z.string().email(),
  started_at: z.coerce.date(),
  completed_at: z.coerce.date().nullable(),
  overall_score: z.number().nullable(),
  created_at: z.coerce.date()
});

export type AssessmentSession = z.infer<typeof assessmentSessionSchema>;

// Answer schema
export const answerSchema = z.object({
  id: z.number(),
  session_id: z.number(),
  question_id: z.number(),
  answer_value: z.string(), // Stored as string, can be parsed based on question type
  score: z.number(), // Individual answer score
  created_at: z.coerce.date()
});

export type Answer = z.infer<typeof answerSchema>;

// Category score schema
export const categoryScoreSchema = z.object({
  id: z.number(),
  session_id: z.number(),
  category: assessmentCategorySchema,
  score: z.number(),
  max_possible_score: z.number(),
  percentage: z.number(),
  created_at: z.coerce.date()
});

export type CategoryScore = z.infer<typeof categoryScoreSchema>;

// Recommendation schema
export const recommendationSchema = z.object({
  id: z.number(),
  category: assessmentCategorySchema,
  score_range_min: z.number(),
  score_range_max: z.number(),
  title: z.string(),
  description: z.string(),
  priority: z.enum(['low', 'medium', 'high']),
  estimated_effort: z.string(), // e.g., "1-2 weeks", "3-6 months"
  resources_needed: z.array(z.string()),
  created_at: z.coerce.date()
});

export type Recommendation = z.infer<typeof recommendationSchema>;

// Input schemas for creating/updating entities

// Create assessment session input
export const createAssessmentSessionInputSchema = z.object({
  company_name: z.string().min(1),
  company_size: z.string().min(1),
  industry: z.string().min(1),
  contact_email: z.string().email()
});

export type CreateAssessmentSessionInput = z.infer<typeof createAssessmentSessionInputSchema>;

// Submit answer input
export const submitAnswerInputSchema = z.object({
  session_id: z.number(),
  question_id: z.number(),
  answer_value: z.string()
});

export type SubmitAnswerInput = z.infer<typeof submitAnswerInputSchema>;

// Complete assessment input
export const completeAssessmentInputSchema = z.object({
  session_id: z.number()
});

export type CompleteAssessmentInput = z.infer<typeof completeAssessmentInputSchema>;

// Assessment report schema (for output)
export const assessmentReportSchema = z.object({
  session: assessmentSessionSchema,
  category_scores: z.array(categoryScoreSchema),
  recommendations: z.array(recommendationSchema),
  overall_readiness_level: z.enum(['beginner', 'developing', 'advanced', 'expert']),
  next_steps: z.array(z.string())
});

export type AssessmentReport = z.infer<typeof assessmentReportSchema>;

// Get assessment report input
export const getAssessmentReportInputSchema = z.object({
  session_id: z.number()
});

export type GetAssessmentReportInput = z.infer<typeof getAssessmentReportInputSchema>;

// Update assessment session input
export const updateAssessmentSessionInputSchema = z.object({
  id: z.number(),
  company_name: z.string().min(1).optional(),
  company_size: z.string().min(1).optional(),
  industry: z.string().min(1).optional(),
  contact_email: z.string().email().optional()
});

export type UpdateAssessmentSessionInput = z.infer<typeof updateAssessmentSessionInputSchema>;