import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Building2, Mail, Users, Briefcase } from 'lucide-react';
import type { CreateAssessmentSessionInput } from '../../../server/src/schema';

interface CompanyInfoFormProps {
  onSubmit: (data: CreateAssessmentSessionInput) => Promise<void>;
  isLoading?: boolean;
}

const COMPANY_SIZES = [
  { value: '1-10', label: '1-10 employees' },
  { value: '11-50', label: '11-50 employees' },
  { value: '51-200', label: '51-200 employees' },
  { value: '201-500', label: '201-500 employees' },
  { value: '500+', label: '500+ employees' }
];

const INDUSTRIES = [
  'Technology',
  'Healthcare',
  'Finance',
  'Manufacturing',
  'Retail',
  'Education',
  'Real Estate',
  'Professional Services',
  'Construction',
  'Transportation',
  'Hospitality',
  'Media & Entertainment',
  'Non-profit',
  'Government',
  'Other'
];

export function CompanyInfoForm({ onSubmit, isLoading = false }: CompanyInfoFormProps) {
  const [formData, setFormData] = useState<CreateAssessmentSessionInput>({
    company_name: '',
    company_size: '',
    industry: '',
    contact_email: ''
  });

  const [errors, setErrors] = useState<Partial<CreateAssessmentSessionInput>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<CreateAssessmentSessionInput> = {};

    if (!formData.company_name.trim()) {
      newErrors.company_name = 'Company name is required';
    }

    if (!formData.company_size) {
      newErrors.company_size = 'Company size is required';
    }

    if (!formData.industry) {
      newErrors.industry = 'Industry is required';
    }

    if (!formData.contact_email.trim()) {
      newErrors.contact_email = 'Contact email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contact_email)) {
      newErrors.contact_email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      // Error handling is done in parent component
      console.error('Form submission error:', error);
    }
  };

  const handleInputChange = (field: keyof CreateAssessmentSessionInput, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Company Name */}
        <div className="space-y-2">
          <Label htmlFor="company-name" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Company Name
          </Label>
          <Input
            id="company-name"
            placeholder="Enter your company name"
            value={formData.company_name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              handleInputChange('company_name', e.target.value)
            }
            className={errors.company_name ? 'border-red-300' : ''}
          />
          {errors.company_name && (
            <p className="text-sm text-red-600">{errors.company_name}</p>
          )}
        </div>

        {/* Contact Email */}
        <div className="space-y-2">
          <Label htmlFor="contact-email" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Contact Email
          </Label>
          <Input
            id="contact-email"
            type="email"
            placeholder="your.email@company.com"
            value={formData.contact_email}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              handleInputChange('contact_email', e.target.value)
            }
            className={errors.contact_email ? 'border-red-300' : ''}
          />
          {errors.contact_email && (
            <p className="text-sm text-red-600">{errors.contact_email}</p>
          )}
        </div>

        {/* Company Size */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Company Size
          </Label>
          <Select 
            value={formData.company_size || ''} 
            onValueChange={(value: string) => handleInputChange('company_size', value)}
          >
            <SelectTrigger className={errors.company_size ? 'border-red-300' : ''}>
              <SelectValue placeholder="Select company size" />
            </SelectTrigger>
            <SelectContent>
              {COMPANY_SIZES.map((size) => (
                <SelectItem key={size.value} value={size.value}>
                  {size.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.company_size && (
            <p className="text-sm text-red-600">{errors.company_size}</p>
          )}
        </div>

        {/* Industry */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Briefcase className="h-4 w-4" />
            Industry
          </Label>
          <Select 
            value={formData.industry || ''} 
            onValueChange={(value: string) => handleInputChange('industry', value)}
          >
            <SelectTrigger className={errors.industry ? 'border-red-300' : ''}>
              <SelectValue placeholder="Select your industry" />
            </SelectTrigger>
            <SelectContent>
              {INDUSTRIES.map((industry) => (
                <SelectItem key={industry} value={industry}>
                  {industry}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.industry && (
            <p className="text-sm text-red-600">{errors.industry}</p>
          )}
        </div>
      </div>

      <div className="pt-4">
        <Button 
          type="submit" 
          size="lg" 
          className="w-full md:w-auto px-8"
          disabled={isLoading}
        >
          {isLoading ? 'Starting Assessment...' : 'Start AI Readiness Assessment 🚀'}
        </Button>
      </div>

      <div className="text-sm text-gray-600 bg-blue-50 p-4 rounded-lg">
        <p>
          <strong>What to expect:</strong> This assessment will take approximately 10-15 minutes 
          and covers 5 key areas of AI readiness. Your responses will help us generate personalized 
          recommendations for your AI adoption journey.
        </p>
      </div>
    </form>
  );
}