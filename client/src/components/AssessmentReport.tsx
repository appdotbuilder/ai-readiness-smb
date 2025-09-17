import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trophy, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Target,
  Database,
  Users,
  Shield,
  DollarSign,
  Download,
  Mail,
  RefreshCw
} from 'lucide-react';
import type { AssessmentReport as ReportType } from '../../../server/src/schema';

interface AssessmentReportProps {
  report: ReportType;
  onStartOver: () => void;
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

const READINESS_COLORS = {
  beginner: 'bg-red-100 text-red-800 border-red-200',
  developing: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  advanced: 'bg-blue-100 text-blue-800 border-blue-200',
  expert: 'bg-green-100 text-green-800 border-green-200'
};

const READINESS_ICONS = {
  beginner: AlertTriangle,
  developing: TrendingUp,
  advanced: CheckCircle,
  expert: Trophy
};

const PRIORITY_COLORS = {
  low: 'bg-gray-100 text-gray-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700'
};

export function AssessmentReport({ report, onStartOver }: AssessmentReportProps) {
  const ReadinessIcon = READINESS_ICONS[report.overall_readiness_level];
  const readinessColor = READINESS_COLORS[report.overall_readiness_level];

  const handleDownloadReport = () => {
    // Placeholder for PDF download functionality
    alert('PDF download functionality would be implemented here');
  };

  const handleEmailReport = () => {
    // Placeholder for email functionality
    alert('Email report functionality would be implemented here');
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="shadow-lg bg-gradient-to-r from-blue-50 to-indigo-50">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="h-10 w-10 text-yellow-500" />
            <CardTitle className="text-3xl">Assessment Complete!</CardTitle>
          </div>
          <CardDescription className="text-lg">
            Here's your comprehensive AI readiness report for{' '}
            <strong>{report.session.company_name}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center gap-4">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">
                {report.session.overall_score?.toFixed(1) || 'N/A'}%
              </div>
              <p className="text-gray-600">Overall Score</p>
            </div>
            <div className="h-16 w-px bg-gray-300" />
            <div className="text-center">
              <Badge className={`${readinessColor} text-lg px-4 py-2 mb-2`}>
                <ReadinessIcon className="h-5 w-5 mr-2" />
                {report.overall_readiness_level.charAt(0).toUpperCase() + 
                 report.overall_readiness_level.slice(1)}
              </Badge>
              <p className="text-gray-600">Readiness Level</p>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex justify-center gap-3 mt-6">
            <Button onClick={handleDownloadReport} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
            <Button onClick={handleEmailReport} variant="outline">
              <Mail className="h-4 w-4 mr-2" />
              Email Report
            </Button>
            <Button onClick={onStartOver}>
              <RefreshCw className="h-4 w-4 mr-2" />
              New Assessment
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Report Tabs */}
      <Card className="shadow-lg">
        <Tabs defaultValue="scores" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="scores">Category Scores</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="next-steps">Next Steps</TabsTrigger>
          </TabsList>

          {/* Category Scores Tab */}
          <TabsContent value="scores" className="space-y-4 p-6">
            <div className="grid gap-4">
              {report.category_scores.length > 0 ? (
                report.category_scores.map((categoryScore) => {
                  const Icon = CATEGORY_ICONS[categoryScore.category];
                  const label = CATEGORY_LABELS[categoryScore.category];
                  
                  return (
                    <Card key={categoryScore.category}>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="bg-blue-100 rounded-full p-2">
                              <Icon className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <h3 className="font-semibold">{label}</h3>
                              <p className="text-sm text-gray-600">
                                {categoryScore.score.toFixed(1)} / {categoryScore.max_possible_score}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-blue-600">
                              {categoryScore.percentage.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                        <Progress value={categoryScore.percentage} className="h-3" />
                        <div className="mt-2 text-sm text-gray-600">
                          {categoryScore.percentage >= 80 ? (
                            <span className="text-green-600 flex items-center gap-1">
                              <CheckCircle className="h-4 w-4" />
                              Strong performance in this area
                            </span>
                          ) : categoryScore.percentage >= 60 ? (
                            <span className="text-yellow-600 flex items-center gap-1">
                              <TrendingUp className="h-4 w-4" />
                              Good foundation, room for improvement
                            </span>
                          ) : (
                            <span className="text-red-600 flex items-center gap-1">
                              <AlertTriangle className="h-4 w-4" />
                              Priority area for development
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Alert>
                  <AlertDescription>
                    Category scores are being calculated. This is a demo report with placeholder data.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>

          {/* Recommendations Tab */}
          <TabsContent value="recommendations" className="space-y-4 p-6">
            <div className="space-y-4">
              {report.recommendations.length > 0 ? (
                report.recommendations.map((recommendation) => (
                  <Card key={recommendation.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-2">
                            {recommendation.title}
                          </CardTitle>
                          <div className="flex items-center gap-2 mb-3">
                            <Badge className={PRIORITY_COLORS[recommendation.priority]}>
                              {recommendation.priority.toUpperCase()} Priority
                            </Badge>
                            <Badge variant="outline">
                              {recommendation.estimated_effort}
                            </Badge>
                            <Badge variant="outline">
                              {CATEGORY_LABELS[recommendation.category]}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700 mb-4">
                        {recommendation.description}
                      </p>
                      {recommendation.resources_needed.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">Resources Needed:</h4>
                          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                            {recommendation.resources_needed.map((resource, index) => (
                              <li key={index}>{resource}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Alert>
                  <AlertDescription>
                    Personalized recommendations are being generated. This is a demo report with placeholder data.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>

          {/* Next Steps Tab */}
          <TabsContent value="next-steps" className="space-y-4 p-6">
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Your AI Journey Roadmap
                </h3>
                <p className="text-blue-800 text-sm">
                  Based on your assessment, here are the prioritized steps to accelerate your AI readiness:
                </p>
              </div>
              
              {report.next_steps.length > 0 ? (
                <div className="space-y-3">
                  {report.next_steps.map((step, index) => (
                    <Card key={index}>
                      <CardContent className="pt-4">
                        <div className="flex items-start gap-3">
                          <div className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mt-1">
                            {index + 1}
                          </div>
                          <p className="flex-1 text-gray-700">{step}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Alert>
                  <AlertDescription>
                    Your personalized next steps are being prepared. This is a demo report showing the structure.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </Card>

      {/* Company Details Summary */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-lg">Assessment Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Company</p>
              <p className="font-medium">{report.session.company_name}</p>
            </div>
            <div>
              <p className="text-gray-500">Size</p>
              <p className="font-medium">{report.session.company_size} employees</p>
            </div>
            <div>
              <p className="text-gray-500">Industry</p>
              <p className="font-medium">{report.session.industry}</p>
            </div>
            <div>
              <p className="text-gray-500">Completed</p>
              <p className="font-medium">
                {report.session.completed_at?.toLocaleDateString() || 'N/A'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Call to Action */}
      <Card className="shadow-lg bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
        <CardContent className="pt-6">
          <div className="text-center">
            <h3 className="text-xl font-semibold text-green-900 mb-2">
              Ready to Start Your AI Journey? 🚀
            </h3>
            <p className="text-green-800 mb-4">
              This assessment is just the beginning. Consider partnering with AI experts to implement 
              these recommendations and accelerate your transformation.
            </p>
            <div className="flex justify-center gap-3">
              <Button className="bg-green-600 hover:bg-green-700">
                Schedule Consultation
              </Button>
              <Button variant="outline" onClick={onStartOver}>
                Take Another Assessment
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}