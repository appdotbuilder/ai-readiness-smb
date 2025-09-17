import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Schema imports
import { 
  createAssessmentSessionInputSchema,
  submitAnswerInputSchema,
  completeAssessmentInputSchema,
  getAssessmentReportInputSchema,
  updateAssessmentSessionInputSchema,
  assessmentCategorySchema
} from './schema';

// Handler imports
import { createAssessmentSession } from './handlers/create_assessment_session';
import { getQuestions } from './handlers/get_questions';
import { submitAnswer } from './handlers/submit_answer';
import { completeAssessment } from './handlers/complete_assessment';
import { getAssessmentReport } from './handlers/get_assessment_report';
import { getAssessmentSession } from './handlers/get_assessment_session';
import { getSessionAnswers } from './handlers/get_session_answers';
import { getRecommendations } from './handlers/get_recommendations';
import { updateAssessmentSession } from './handlers/update_assessment_session';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check endpoint
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Create a new assessment session for an SMB
  createAssessmentSession: publicProcedure
    .input(createAssessmentSessionInputSchema)
    .mutation(({ input }) => createAssessmentSession(input)),

  // Get assessment questions (all or by category)
  getQuestions: publicProcedure
    .input(z.object({ category: assessmentCategorySchema.optional() }))
    .query(({ input }) => getQuestions(input.category)),

  // Submit an answer to a question
  submitAnswer: publicProcedure
    .input(submitAnswerInputSchema)
    .mutation(({ input }) => submitAnswer(input)),

  // Complete an assessment and calculate final scores
  completeAssessment: publicProcedure
    .input(completeAssessmentInputSchema)
    .mutation(({ input }) => completeAssessment(input)),

  // Get comprehensive assessment report with recommendations
  getAssessmentReport: publicProcedure
    .input(getAssessmentReportInputSchema)
    .query(({ input }) => getAssessmentReport(input)),

  // Get a specific assessment session by ID
  getAssessmentSession: publicProcedure
    .input(z.object({ sessionId: z.number() }))
    .query(({ input }) => getAssessmentSession(input.sessionId)),

  // Get all answers for a specific session
  getSessionAnswers: publicProcedure
    .input(z.object({ sessionId: z.number() }))
    .query(({ input }) => getSessionAnswers(input.sessionId)),

  // Get recommendations for a category and score
  getRecommendations: publicProcedure
    .input(z.object({ 
      category: assessmentCategorySchema, 
      scorePercentage: z.number().min(0).max(100) 
    }))
    .query(({ input }) => getRecommendations(input.category, input.scorePercentage)),

  // Update assessment session information
  updateAssessmentSession: publicProcedure
    .input(updateAssessmentSessionInputSchema)
    .mutation(({ input }) => updateAssessmentSession(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC AI Readiness Assessment server listening at port: ${port}`);
}

start();