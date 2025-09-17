import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { questionsTable } from '../db/schema';
import { type AssessmentCategory } from '../schema';
import { getQuestions } from '../handlers/get_questions';

describe('getQuestions', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no questions exist', async () => {
    const result = await getQuestions();
    expect(result).toEqual([]);
  });

  it('should return all questions ordered by order_index', async () => {
    // Create test questions with different order_index values
    await db.insert(questionsTable).values([
      {
        category: 'data_infrastructure',
        question_text: 'Second question',
        question_type: 'scale',
        options: null,
        weight: '2.5',
        order_index: 2
      },
      {
        category: 'team_skills',
        question_text: 'First question',
        question_type: 'boolean',
        options: null,
        weight: '1.0',
        order_index: 1
      },
      {
        category: 'ai_strategy',
        question_text: 'Third question',
        question_type: 'multiple_choice',
        options: ['Option A', 'Option B', 'Option C'],
        weight: '3.0',
        order_index: 3
      }
    ]).execute();

    const result = await getQuestions();

    expect(result).toHaveLength(3);
    // Verify questions are returned in order_index order
    expect(result[0].question_text).toBe('First question');
    expect(result[0].order_index).toBe(1);
    expect(result[1].question_text).toBe('Second question');
    expect(result[1].order_index).toBe(2);
    expect(result[2].question_text).toBe('Third question');
    expect(result[2].order_index).toBe(3);

    // Verify all fields are properly returned
    expect(result[0].category).toBe('team_skills');
    expect(result[0].question_type).toBe('boolean');
    expect(result[0].options).toBeNull();
    expect(result[0].weight).toBe(1.0);
    expect(typeof result[0].weight).toBe('number');
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);

    // Verify multiple choice question has options
    expect(result[2].options).toEqual(['Option A', 'Option B', 'Option C']);
    expect(result[2].weight).toBe(3.0);
    expect(typeof result[2].weight).toBe('number');
  });

  it('should filter questions by category', async () => {
    // Create questions in different categories
    await db.insert(questionsTable).values([
      {
        category: 'data_infrastructure',
        question_text: 'Data question 1',
        question_type: 'scale',
        options: null,
        weight: '2.0',
        order_index: 1
      },
      {
        category: 'data_infrastructure',
        question_text: 'Data question 2',
        question_type: 'boolean',
        options: null,
        weight: '1.5',
        order_index: 2
      },
      {
        category: 'team_skills',
        question_text: 'Team question',
        question_type: 'scale',
        options: null,
        weight: '2.5',
        order_index: 1
      },
      {
        category: 'ai_strategy',
        question_text: 'AI question',
        question_type: 'multiple_choice',
        options: ['Yes', 'No', 'Maybe'],
        weight: '3.0',
        order_index: 1
      }
    ]).execute();

    const dataInfraQuestions = await getQuestions('data_infrastructure');

    expect(dataInfraQuestions).toHaveLength(2);
    expect(dataInfraQuestions[0].category).toBe('data_infrastructure');
    expect(dataInfraQuestions[1].category).toBe('data_infrastructure');
    expect(dataInfraQuestions[0].question_text).toBe('Data question 1');
    expect(dataInfraQuestions[1].question_text).toBe('Data question 2');

    // Verify ordering within category
    expect(dataInfraQuestions[0].order_index).toBe(1);
    expect(dataInfraQuestions[1].order_index).toBe(2);

    // Verify numeric conversion
    expect(dataInfraQuestions[0].weight).toBe(2.0);
    expect(dataInfraQuestions[1].weight).toBe(1.5);
    expect(typeof dataInfraQuestions[0].weight).toBe('number');
    expect(typeof dataInfraQuestions[1].weight).toBe('number');
  });

  it('should return empty array for category with no questions', async () => {
    // Create questions in one category
    await db.insert(questionsTable).values([
      {
        category: 'data_infrastructure',
        question_text: 'Data question',
        question_type: 'scale',
        options: null,
        weight: '2.0',
        order_index: 1
      }
    ]).execute();

    const budgetQuestions = await getQuestions('budget_allocation');
    expect(budgetQuestions).toEqual([]);
  });

  it('should handle all question types correctly', async () => {
    await db.insert(questionsTable).values([
      {
        category: 'team_skills',
        question_text: 'Multiple choice question',
        question_type: 'multiple_choice',
        options: ['Excellent', 'Good', 'Fair', 'Poor'],
        weight: '2.0',
        order_index: 1
      },
      {
        category: 'team_skills',
        question_text: 'Scale question',
        question_type: 'scale',
        options: null,
        weight: '1.5',
        order_index: 2
      },
      {
        category: 'team_skills',
        question_text: 'Boolean question',
        question_type: 'boolean',
        options: null,
        weight: '1.0',
        order_index: 3
      },
      {
        category: 'team_skills',
        question_text: 'Text question',
        question_type: 'text',
        options: null,
        weight: '3.0',
        order_index: 4
      }
    ]).execute();

    const result = await getQuestions('team_skills');

    expect(result).toHaveLength(4);
    
    // Verify multiple choice question
    expect(result[0].question_type).toBe('multiple_choice');
    expect(result[0].options).toEqual(['Excellent', 'Good', 'Fair', 'Poor']);
    
    // Verify scale question
    expect(result[1].question_type).toBe('scale');
    expect(result[1].options).toBeNull();
    
    // Verify boolean question
    expect(result[2].question_type).toBe('boolean');
    expect(result[2].options).toBeNull();
    
    // Verify text question
    expect(result[3].question_type).toBe('text');
    expect(result[3].options).toBeNull();

    // All should have proper numeric conversion
    result.forEach(question => {
      expect(typeof question.weight).toBe('number');
    });
  });

  it('should handle questions with decimal weights correctly', async () => {
    await db.insert(questionsTable).values([
      {
        category: 'ethical_guidelines',
        question_text: 'Ethics question with decimal weight',
        question_type: 'scale',
        options: null,
        weight: '2.75',
        order_index: 1
      }
    ]).execute();

    const result = await getQuestions('ethical_guidelines');

    expect(result).toHaveLength(1);
    expect(result[0].weight).toBe(2.75);
    expect(typeof result[0].weight).toBe('number');
  });
});