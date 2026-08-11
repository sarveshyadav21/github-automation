import { AIAnalysisResultSchema } from '../ai/ai.service';

describe('AI Analysis Result Schema Validation', () => {
  it('should validate valid structured JSON output from AI provider', () => {
    const rawAiOutput = {
      summary: 'Memory leak bug detected in authentication service.',
      suggestedLabel: 'bug',
      priority: 'HIGH',
      reasoning: 'Critical authentication failure impacts security.',
    };

    const parsed = AIAnalysisResultSchema.safeParse(rawAiOutput);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.priority).toBe('HIGH');
      expect(parsed.data.suggestedLabel).toBe('bug');
    }
  });

  it('should reject invalid priority values', () => {
    const rawAiOutput = {
      summary: 'Some issue',
      priority: 'ULTRA_HIGH', // Invalid enum
    };

    const parsed = AIAnalysisResultSchema.safeParse(rawAiOutput);
    expect(parsed.success).toBe(false);
  });

  it('should reject output missing summary field', () => {
    const rawAiOutput = {
      suggestedLabel: 'enhancement',
      priority: 'LOW',
    };

    const parsed = AIAnalysisResultSchema.safeParse(rawAiOutput);
    expect(parsed.success).toBe(false);
  });
});
