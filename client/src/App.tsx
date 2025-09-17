import { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import { CompanyInfoForm } from '@/components/CompanyInfoForm';
import { AssessmentQuestions } from '@/components/AssessmentQuestions';
import { AssessmentReport } from '@/components/AssessmentReport';
import { Brain, Target, Users, Shield, DollarSign, Database, Clock } from 'lucide-react';
import type { AssessmentSession, Question, AssessmentReport as ReportType } from '../../server/src/schema';

interface AssessmentState {
  currentSession: AssessmentSession | null;
  questions: Question[];
  currentQuestionIndex: number;
  answers: Record<number, string>;
  isComplete: boolean;
  report: ReportType | null;
}

const CATEGORY_ICONS = {
  data_infrastructure: Database,
  team_skills: Users,
  ai_strategy: Target,
  ethical_guidelines: Shield,
  budget_allocation: DollarSign
};

const CATEGORY_LABELS = {
  data_infrastructure: 'Data Infrastructure',
  team_skills: 'Team Skills',
  ai_strategy: 'AI Strategy',
  ethical_guidelines: 'Ethical Guidelines',
  budget_allocation: 'Budget Allocation'
};

function App() {
  const [assessmentState, setAssessmentState] = useState<AssessmentState>({
    currentSession: null,
    questions: [],
    currentQuestionIndex: 0,
    answers: {},
    isComplete: false,
    report: null
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load questions when starting assessment
  const loadQuestions = useCallback(async () => {
    try {
      setIsLoading(true);
      const questions = await trpc.getQuestions.query({});
      setAssessmentState(prev => ({ ...prev, questions }));
    } catch (err) {
      setError('Failed to load assessment questions. Please try again.');
      console.error('Failed to load questions:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Start new assessment with company info
  const handleStartAssessment = async (companyInfo: {
    company_name: string;
    company_size: string;
    industry: string;
    contact_email: string;
  }) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const session = await trpc.createAssessmentSession.mutate(companyInfo);
      await loadQuestions();
      
      setAssessmentState(prev => ({
        ...prev,
        currentSession: session,
        currentQuestionIndex: 0,
        answers: {},
        isComplete: false,
        report: null
      }));
    } catch (err) {
      setError('Failed to start assessment. Please check your information and try again.');
      console.error('Failed to start assessment:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Submit answer and move to next question
  const handleAnswerSubmit = async (questionId: number, answerValue: string) => {
    if (!assessmentState.currentSession) return;

    try {
      setIsLoading(true);
      setError(null);

      await trpc.submitAnswer.mutate({
        session_id: assessmentState.currentSession.id,
        question_id: questionId,
        answer_value: answerValue
      });

      const newAnswers = { ...assessmentState.answers, [questionId]: answerValue };
      const isLastQuestion = assessmentState.currentQuestionIndex === assessmentState.questions.length - 1;

      if (isLastQuestion) {
        // Complete the assessment
        await trpc.completeAssessment.mutate({
          session_id: assessmentState.currentSession.id
        });

        // Get the report
        const report = await trpc.getAssessmentReport.query({
          session_id: assessmentState.currentSession.id
        });

        setAssessmentState(prev => ({
          ...prev,
          answers: newAnswers,
          isComplete: true,
          report
        }));
      } else {
        // Move to next question
        setAssessmentState(prev => ({
          ...prev,
          answers: newAnswers,
          currentQuestionIndex: prev.currentQuestionIndex + 1
        }));
      }
    } catch (err) {
      setError('Failed to submit answer. Please try again.');
      console.error('Failed to submit answer:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Navigate between questions
  const handleNavigateQuestion = (direction: 'prev' | 'next') => {
    setAssessmentState(prev => ({
      ...prev,
      currentQuestionIndex: direction === 'next' 
        ? Math.min(prev.currentQuestionIndex + 1, prev.questions.length - 1)
        : Math.max(prev.currentQuestionIndex - 1, 0)
    }));
  };

  // Start over
  const handleStartOver = () => {
    setAssessmentState({
      currentSession: null,
      questions: [],
      currentQuestionIndex: 0,
      answers: {},
      isComplete: false,
      report: null
    });
    setError(null);
  };

  const progress = assessmentState.questions.length > 0 
    ? (Object.keys(assessmentState.answers).length / assessmentState.questions.length) * 100
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Brain className="h-10 w-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900">AI Readiness Assessment</h1>
          </div>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Discover your organization's AI readiness across key areas and get personalized recommendations 
            to accelerate your AI adoption journey 🚀
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content */}
        <div className="max-w-4xl mx-auto">
          {!assessmentState.currentSession ? (
            /* Welcome Screen & Company Info */
            <Card className="shadow-lg">
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-2xl mb-4">Let's Get Started!</CardTitle>
                <CardDescription className="text-lg">
                  Tell us a bit about your company to personalize your assessment experience
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
                    const Icon = CATEGORY_ICONS[key as keyof typeof CATEGORY_ICONS];
                    return (
                      <div key={key} className="text-center">
                        <div className="bg-blue-100 rounded-full p-3 w-16 h-16 mx-auto mb-2 flex items-center justify-center">
                          <Icon className="h-8 w-8 text-blue-600" />
                        </div>
                        <p className="text-sm font-medium text-gray-700">{label}</p>
                      </div>
                    );
                  })}
                </div>
                <Separator className="mb-8" />
                <CompanyInfoForm 
                  onSubmit={handleStartAssessment} 
                  isLoading={isLoading} 
                />
              </CardContent>
            </Card>
          ) : assessmentState.isComplete && assessmentState.report ? (
            /* Assessment Report */
            <AssessmentReport 
              report={assessmentState.report} 
              onStartOver={handleStartOver}
            />
          ) : (
            /* Assessment Questions */
            <div className="space-y-6">
              {/* Progress Header */}
              <Card className="shadow-lg">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        Assessment for {assessmentState.currentSession.company_name}
                      </h2>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary">
                          {assessmentState.currentSession.company_size} employees
                        </Badge>
                        <Badge variant="outline">
                          {assessmentState.currentSession.industry}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                        <Clock className="h-4 w-4" />
                        Question {assessmentState.currentQuestionIndex + 1} of {assessmentState.questions.length}
                      </div>
                      <div className="text-lg font-semibold text-blue-600">
                        {Math.round(progress)}% Complete
                      </div>
                    </div>
                  </div>
                  <Progress value={progress} className="h-2" />
                </CardContent>
              </Card>

              {/* Question Content */}
              <AssessmentQuestions
                questions={assessmentState.questions}
                currentIndex={assessmentState.currentQuestionIndex}
                answers={assessmentState.answers}
                onAnswerSubmit={handleAnswerSubmit}
                onNavigate={handleNavigateQuestion}
                isLoading={isLoading}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-gray-500">
          <p>© 2024 AI Readiness Assessment Tool. Empowering SMBs on their AI journey.</p>
        </div>
      </div>
    </div>
  );
}

export default App;