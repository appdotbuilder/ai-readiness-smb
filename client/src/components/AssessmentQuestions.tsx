import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ChevronLeft, ChevronRight, Database, Users, Target, Shield, DollarSign } from 'lucide-react';
import type { Question } from '../../../server/src/schema';

interface AssessmentQuestionsProps {
  questions: Question[];
  currentIndex: number;
  answers: Record<number, string>;
  onAnswerSubmit: (questionId: number, answerValue: string) => Promise<void>;
  onNavigate: (direction: 'prev' | 'next') => void;
  isLoading?: boolean;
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

const CATEGORY_COLORS = {
  data_infrastructure: 'bg-blue-100 text-blue-800',
  team_skills: 'bg-green-100 text-green-800',
  ai_strategy: 'bg-purple-100 text-purple-800',
  ethical_guidelines: 'bg-orange-100 text-orange-800',
  budget_allocation: 'bg-emerald-100 text-emerald-800'
};

export function AssessmentQuestions({
  questions,
  currentIndex,
  answers,
  onAnswerSubmit,
  onNavigate,
  isLoading = false
}: AssessmentQuestionsProps) {
  const [currentAnswer, setCurrentAnswer] = useState<string>('');
  const [scaleValue, setScaleValue] = useState<number[]>([50]);

  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    if (currentQuestion) {
      const existingAnswer = answers[currentQuestion.id];
      if (existingAnswer !== undefined) {
        setCurrentAnswer(existingAnswer);
        if (currentQuestion.question_type === 'scale') {
          setScaleValue([parseInt(existingAnswer) || 50]);
        }
      } else {
        setCurrentAnswer('');
        setScaleValue([50]);
      }
    }
  }, [currentQuestion, answers]);

  const handleAnswerChange = (value: string) => {
    setCurrentAnswer(value);
  };

  const handleScaleChange = (value: number[]) => {
    setScaleValue(value);
    setCurrentAnswer(value[0].toString());
  };

  const handleSubmit = async () => {
    if (!currentQuestion || !currentAnswer) return;
    
    await onAnswerSubmit(currentQuestion.id, currentAnswer);
  };

  const canGoNext = currentAnswer !== '';
  const canGoPrevious = currentIndex > 0;
  const isLastQuestion = currentIndex === questions.length - 1;

  if (!currentQuestion) {
    return (
      <Card className="shadow-lg">
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <p className="text-gray-500">Loading questions...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const Icon = CATEGORY_ICONS[currentQuestion.category];
  const categoryLabel = CATEGORY_LABELS[currentQuestion.category];
  const categoryColor = CATEGORY_COLORS[currentQuestion.category];

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between mb-4">
          <Badge className={categoryColor}>
            <Icon className="h-4 w-4 mr-2" />
            {categoryLabel}
          </Badge>
          <div className="text-sm text-gray-500">
            Weight: {currentQuestion.weight}x
          </div>
        </div>
        <CardTitle className="text-xl leading-relaxed">
          {currentQuestion.question_text}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Question Input Based on Type */}
        {currentQuestion.question_type === 'multiple_choice' && currentQuestion.options && (
          <RadioGroup 
            value={currentAnswer} 
            onValueChange={handleAnswerChange}
            className="space-y-3"
          >
            {currentQuestion.options.map((option: string, index: number) => (
              <div key={index} className="flex items-center space-x-2 p-3 rounded-lg hover:bg-gray-50">
                <RadioGroupItem value={option} id={`option-${index}`} />
                <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
        )}

        {currentQuestion.question_type === 'scale' && (
          <div className="space-y-4">
            <div className="px-3">
              <Slider
                value={scaleValue}
                onValueChange={handleScaleChange}
                max={100}
                min={0}
                step={10}
                className="w-full"
              />
            </div>
            <div className="flex justify-between text-sm text-gray-500 px-3">
              <span>0 (Strongly Disagree)</span>
              <span className="font-medium text-lg text-blue-600">{scaleValue[0]}%</span>
              <span>100 (Strongly Agree)</span>
            </div>
          </div>
        )}

        {currentQuestion.question_type === 'boolean' && (
          <RadioGroup 
            value={currentAnswer} 
            onValueChange={handleAnswerChange}
            className="space-y-3"
          >
            {['Yes', 'No'].map((option: string) => (
              <div key={option} className="flex items-center space-x-2 p-3 rounded-lg hover:bg-gray-50">
                <RadioGroupItem value={option} id={`bool-${option}`} />
                <Label htmlFor={`bool-${option}`} className="flex-1 cursor-pointer">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
        )}

        {currentQuestion.question_type === 'text' && (
          <Textarea
            placeholder="Please provide your detailed response..."
            value={currentAnswer}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => 
              handleAnswerChange(e.target.value)
            }
            rows={4}
            className="resize-none"
          />
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between pt-6 border-t">
          <Button
            variant="outline"
            onClick={() => onNavigate('prev')}
            disabled={!canGoPrevious || isLoading}
            className="flex items-center gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <div className="text-center">
            <p className="text-sm text-gray-500 mb-1">
              Question {currentIndex + 1} of {questions.length}
            </p>
            <Progress 
              value={(currentIndex + 1) / questions.length * 100} 
              className="w-32 h-2"
            />
          </div>

          <Button
            onClick={isLastQuestion ? handleSubmit : () => {
              if (canGoNext && !isLastQuestion) {
                onNavigate('next');
              } else if (canGoNext && isLastQuestion) {
                handleSubmit();
              }
            }}
            disabled={!canGoNext || isLoading}
            className="flex items-center gap-2"
          >
            {isLoading ? (
              'Processing...'
            ) : isLastQuestion ? (
              'Complete Assessment ✨'
            ) : (
              <>
                Next
                <ChevronRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        {/* Answer Status */}
        {currentAnswer && (
          <div className="text-center text-sm text-green-600 bg-green-50 p-2 rounded">
            ✓ Answer recorded: {
              currentQuestion.question_type === 'scale' 
                ? `${currentAnswer}%`
                : currentQuestion.question_type === 'text' && currentAnswer.length > 50
                ? `${currentAnswer.substring(0, 50)}...`
                : currentAnswer
            }
          </div>
        )}
      </CardContent>
    </Card>
  );
}