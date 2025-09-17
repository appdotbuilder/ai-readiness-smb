import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { recommendationsTable } from '../db/schema';
import { getRecommendations } from '../handlers/get_recommendations';
import { type AssessmentCategory } from '../schema';

// Test recommendations data
const testRecommendations = [
  {
    category: 'data_infrastructure' as AssessmentCategory,
    score_range_min: '0',
    score_range_max: '30',
    title: 'Start with Basic Data Infrastructure',
    description: 'Begin building fundamental data collection and storage systems',
    priority: 'high' as const,
    estimated_effort: '3-6 months',
    resources_needed: ['Data Engineer', 'Cloud Platform']
  },
  {
    category: 'data_infrastructure' as AssessmentCategory,
    score_range_min: '31',
    score_range_max: '70',
    title: 'Enhance Data Pipeline Automation',
    description: 'Implement automated data processing and validation systems',
    priority: 'medium' as const,
    estimated_effort: '2-4 months',
    resources_needed: ['DevOps Engineer', 'Automation Tools']
  },
  {
    category: 'data_infrastructure' as AssessmentCategory,
    score_range_min: '71',
    score_range_max: '100',
    title: 'Optimize Advanced Analytics Platform',
    description: 'Fine-tune existing systems for maximum performance',
    priority: 'low' as const,
    estimated_effort: '1-2 months',
    resources_needed: ['Senior Data Architect']
  },
  {
    category: 'team_skills' as AssessmentCategory,
    score_range_min: '0',
    score_range_max: '50',
    title: 'AI Training Program',
    description: 'Comprehensive training program for team AI skills',
    priority: 'high' as const,
    estimated_effort: '4-6 months',
    resources_needed: ['Training Materials', 'AI Expert Instructor']
  }
];

describe('getRecommendations', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no recommendations exist', async () => {
    const result = await getRecommendations('data_infrastructure', 50);

    expect(result).toEqual([]);
  });

  it('should return recommendations for matching category and score range', async () => {
    // Insert test recommendations
    await db.insert(recommendationsTable)
      .values(testRecommendations)
      .execute();

    const result = await getRecommendations('data_infrastructure', 25);

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Start with Basic Data Infrastructure');
    expect(result[0].category).toEqual('data_infrastructure');
    expect(result[0].priority).toEqual('high');
    expect(typeof result[0].score_range_min).toBe('number');
    expect(typeof result[0].score_range_max).toBe('number');
    expect(result[0].score_range_min).toEqual(0);
    expect(result[0].score_range_max).toEqual(30);
  });

  it('should return multiple recommendations when score falls in multiple ranges', async () => {
    // Add overlapping recommendation
    const overlappingRecommendation = {
      category: 'data_infrastructure' as AssessmentCategory,
      score_range_min: '20',
      score_range_max: '60',
      title: 'Data Quality Framework',
      description: 'Implement data quality monitoring and validation',
      priority: 'medium' as const,
      estimated_effort: '2-3 months',
      resources_needed: ['Data Quality Tools', 'Data Analyst']
    };

    await db.insert(recommendationsTable)
      .values([...testRecommendations, overlappingRecommendation])
      .execute();

    const result = await getRecommendations('data_infrastructure', 25);

    expect(result).toHaveLength(2);
    const titles = result.map(r => r.title);
    expect(titles).toContain('Start with Basic Data Infrastructure');
    expect(titles).toContain('Data Quality Framework');
  });

  it('should order recommendations by priority (high first)', async () => {
    await db.insert(recommendationsTable)
      .values(testRecommendations)
      .execute();

    const result = await getRecommendations('data_infrastructure', 50);

    expect(result).toHaveLength(1);
    expect(result[0].priority).toEqual('medium');
    expect(result[0].title).toEqual('Enhance Data Pipeline Automation');
  });

  it('should only return recommendations for the specified category', async () => {
    await db.insert(recommendationsTable)
      .values(testRecommendations)
      .execute();

    const result = await getRecommendations('team_skills', 25);

    expect(result).toHaveLength(1);
    expect(result[0].category).toEqual('team_skills');
    expect(result[0].title).toEqual('AI Training Program');
  });

  it('should handle edge cases for score ranges', async () => {
    await db.insert(recommendationsTable)
      .values(testRecommendations)
      .execute();

    // Test exact boundary values
    let result = await getRecommendations('data_infrastructure', 30);
    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Start with Basic Data Infrastructure');

    result = await getRecommendations('data_infrastructure', 31);
    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Enhance Data Pipeline Automation');

    result = await getRecommendations('data_infrastructure', 71);
    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Optimize Advanced Analytics Platform');
  });

  it('should return empty array when score is outside all ranges', async () => {
    // Create recommendation with specific range
    const specificRecommendation = {
      category: 'ai_strategy' as AssessmentCategory,
      score_range_min: '40',
      score_range_max: '60',
      title: 'Mid-Level AI Strategy',
      description: 'Develop intermediate AI strategy',
      priority: 'medium' as const,
      estimated_effort: '2-3 months',
      resources_needed: ['AI Consultant']
    };

    await db.insert(recommendationsTable)
      .values([specificRecommendation])
      .execute();

    // Test score below range
    let result = await getRecommendations('ai_strategy', 30);
    expect(result).toEqual([]);

    // Test score above range
    result = await getRecommendations('ai_strategy', 70);
    expect(result).toEqual([]);
  });

  it('should handle all assessment categories', async () => {
    const allCategoryRecommendations = [
      {
        category: 'data_infrastructure' as AssessmentCategory,
        score_range_min: '0',
        score_range_max: '100',
        title: 'Data Infrastructure Recommendation',
        description: 'Test recommendation',
        priority: 'medium' as const,
        estimated_effort: '1 month',
        resources_needed: ['Engineer']
      },
      {
        category: 'team_skills' as AssessmentCategory,
        score_range_min: '0',
        score_range_max: '100',
        title: 'Team Skills Recommendation',
        description: 'Test recommendation',
        priority: 'high' as const,
        estimated_effort: '1 month',
        resources_needed: ['Trainer']
      },
      {
        category: 'ai_strategy' as AssessmentCategory,
        score_range_min: '0',
        score_range_max: '100',
        title: 'AI Strategy Recommendation',
        description: 'Test recommendation',
        priority: 'low' as const,
        estimated_effort: '1 month',
        resources_needed: ['Consultant']
      },
      {
        category: 'ethical_guidelines' as AssessmentCategory,
        score_range_min: '0',
        score_range_max: '100',
        title: 'Ethics Recommendation',
        description: 'Test recommendation',
        priority: 'high' as const,
        estimated_effort: '1 month',
        resources_needed: ['Ethics Expert']
      },
      {
        category: 'budget_allocation' as AssessmentCategory,
        score_range_min: '0',
        score_range_max: '100',
        title: 'Budget Recommendation',
        description: 'Test recommendation',
        priority: 'medium' as const,
        estimated_effort: '1 month',
        resources_needed: ['Financial Analyst']
      }
    ];

    await db.insert(recommendationsTable)
      .values(allCategoryRecommendations)
      .execute();

    // Test each category
    const categories: AssessmentCategory[] = [
      'data_infrastructure',
      'team_skills',
      'ai_strategy',
      'ethical_guidelines',
      'budget_allocation'
    ];

    for (const category of categories) {
      const result = await getRecommendations(category, 50);
      expect(result).toHaveLength(1);
      expect(result[0].category).toEqual(category);
    }
  });
});