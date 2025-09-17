import { serial, text, pgTable, timestamp, numeric, integer, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const assessmentCategoryEnum = pgEnum('assessment_category', [
  'data_infrastructure',
  'team_skills',
  'ai_strategy',
  'ethical_guidelines',
  'budget_allocation'
]);

export const questionTypeEnum = pgEnum('question_type', [
  'multiple_choice',
  'scale',
  'boolean',
  'text'
]);

export const priorityEnum = pgEnum('priority', ['low', 'medium', 'high']);

// Questions table
export const questionsTable = pgTable('questions', {
  id: serial('id').primaryKey(),
  category: assessmentCategoryEnum('category').notNull(),
  question_text: text('question_text').notNull(),
  question_type: questionTypeEnum('question_type').notNull(),
  options: text('options').array(), // Array of options for multiple choice questions
  weight: numeric('weight', { precision: 5, scale: 2 }).notNull(), // Weight for scoring
  order_index: integer('order_index').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Assessment sessions table
export const assessmentSessionsTable = pgTable('assessment_sessions', {
  id: serial('id').primaryKey(),
  company_name: text('company_name').notNull(),
  company_size: text('company_size').notNull(),
  industry: text('industry').notNull(),
  contact_email: text('contact_email').notNull(),
  started_at: timestamp('started_at').defaultNow().notNull(),
  completed_at: timestamp('completed_at'),
  overall_score: numeric('overall_score', { precision: 5, scale: 2 }),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Answers table
export const answersTable = pgTable('answers', {
  id: serial('id').primaryKey(),
  session_id: integer('session_id').notNull(),
  question_id: integer('question_id').notNull(),
  answer_value: text('answer_value').notNull(),
  score: numeric('score', { precision: 5, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Category scores table
export const categoryScoresTable = pgTable('category_scores', {
  id: serial('id').primaryKey(),
  session_id: integer('session_id').notNull(),
  category: assessmentCategoryEnum('category').notNull(),
  score: numeric('score', { precision: 5, scale: 2 }).notNull(),
  max_possible_score: numeric('max_possible_score', { precision: 5, scale: 2 }).notNull(),
  percentage: numeric('percentage', { precision: 5, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Recommendations table
export const recommendationsTable = pgTable('recommendations', {
  id: serial('id').primaryKey(),
  category: assessmentCategoryEnum('category').notNull(),
  score_range_min: numeric('score_range_min', { precision: 5, scale: 2 }).notNull(),
  score_range_max: numeric('score_range_max', { precision: 5, scale: 2 }).notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  priority: priorityEnum('priority').notNull(),
  estimated_effort: text('estimated_effort').notNull(),
  resources_needed: text('resources_needed').array().notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const questionsRelations = relations(questionsTable, ({ many }) => ({
  answers: many(answersTable),
}));

export const assessmentSessionsRelations = relations(assessmentSessionsTable, ({ many }) => ({
  answers: many(answersTable),
  categoryScores: many(categoryScoresTable),
}));

export const answersRelations = relations(answersTable, ({ one }) => ({
  session: one(assessmentSessionsTable, {
    fields: [answersTable.session_id],
    references: [assessmentSessionsTable.id],
  }),
  question: one(questionsTable, {
    fields: [answersTable.question_id],
    references: [questionsTable.id],
  }),
}));

export const categoryScoresRelations = relations(categoryScoresTable, ({ one }) => ({
  session: one(assessmentSessionsTable, {
    fields: [categoryScoresTable.session_id],
    references: [assessmentSessionsTable.id],
  }),
}));

// TypeScript types for the table schemas
export type Question = typeof questionsTable.$inferSelect;
export type NewQuestion = typeof questionsTable.$inferInsert;

export type AssessmentSession = typeof assessmentSessionsTable.$inferSelect;
export type NewAssessmentSession = typeof assessmentSessionsTable.$inferInsert;

export type Answer = typeof answersTable.$inferSelect;
export type NewAnswer = typeof answersTable.$inferInsert;

export type CategoryScore = typeof categoryScoresTable.$inferSelect;
export type NewCategoryScore = typeof categoryScoresTable.$inferInsert;

export type Recommendation = typeof recommendationsTable.$inferSelect;
export type NewRecommendation = typeof recommendationsTable.$inferInsert;

// Export all tables for proper query building
export const tables = {
  questions: questionsTable,
  assessmentSessions: assessmentSessionsTable,
  answers: answersTable,
  categoryScores: categoryScoresTable,
  recommendations: recommendationsTable,
};