import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { AIPriority, AIProviderType } from '@prisma/client';

export const AIAnalysisResultSchema = z.object({
  summary: z.string().min(1),
  suggestedLabel: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  reasoning: z.string().optional(),
});

export type AIAnalysisResult = z.infer<typeof AIAnalysisResultSchema>;

export interface AIProvider {
  analyzeEvent(eventType: string, title: string, body: string): Promise<AIAnalysisResult>;
}

class GeminiProvider implements AIProvider {
  private genAI: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async analyzeEvent(eventType: string, title: string, body: string): Promise<AIAnalysisResult> {
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const prompt = `You are a GitHub issue & pull request triaging assistant.
Analyze the following ${eventType} event and provide a structured JSON response.

Event Type: ${eventType}
Title: ${title}
Body: ${body || 'No description provided.'}

Respond ONLY with valid JSON matching this schema:
{
  "summary": "1-2 sentence concise summary",
  "suggestedLabel": "suggested single label e.g. bug, enhancement, documentation, triage",
  "priority": "LOW" | "MEDIUM" | "HIGH",
  "reasoning": "brief explanation for priority and label"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const cleanJson = text.replace(/```json\n?|\n?```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    return AIAnalysisResultSchema.parse(parsed);
  }
}

class GroqProvider implements AIProvider {
  private groq: Groq;

  constructor(apiKey: string) {
    this.groq = new Groq({ apiKey });
  }

  async analyzeEvent(eventType: string, title: string, body: string): Promise<AIAnalysisResult> {
    const prompt = `Analyze the following ${eventType} event and provide a structured JSON response.

Event Type: ${eventType}
Title: ${title}
Body: ${body || 'No description provided.'}

Respond ONLY with valid JSON:
{
  "summary": "1-2 sentence concise summary",
  "suggestedLabel": "suggested single label",
  "priority": "LOW" | "MEDIUM" | "HIGH",
  "reasoning": "brief explanation"
}`;

    const completion = await this.groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      response_format: { type: 'json_object' },
    });

    const text = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(text);
    return AIAnalysisResultSchema.parse(parsed);
  }
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly configService: ConfigService) {}

  async analyze(eventType: string, title: string, body: string): Promise<{
    provider: AIProviderType;
    result: AIAnalysisResult;
  }> {
    const providerName = (
      this.configService.get<string>('AI_PROVIDER') || 'GEMINI'
    ).toUpperCase();

    const geminiApiKey = this.configService.get<string>('GEMINI_API_KEY');
    const groqApiKey = this.configService.get<string>('GROQ_API_KEY');

    let providerInstance: AIProvider;
    let selectedType: AIProviderType = AIProviderType.GEMINI;

    if (providerName === 'GROQ' && groqApiKey) {
      selectedType = AIProviderType.GROQ;
      providerInstance = new GroqProvider(groqApiKey);
    } else if (geminiApiKey) {
      selectedType = AIProviderType.GEMINI;
      providerInstance = new GeminiProvider(geminiApiKey);
    } else if (groqApiKey) {
      selectedType = AIProviderType.GROQ;
      providerInstance = new GroqProvider(groqApiKey);
    } else {
      this.logger.warn('No AI API key found (GEMINI_API_KEY / GROQ_API_KEY). Using fallback AI triage.');
      return {
        provider: AIProviderType.GEMINI,
        result: {
          summary: `Auto-summary for ${eventType}: ${title}`,
          suggestedLabel: title.toLowerCase().includes('bug') ? 'bug' : 'triage',
          priority: title.toLowerCase().includes('urgent') ? AIPriority.HIGH : AIPriority.MEDIUM,
          reasoning: 'Fallback triage generated (AI key placeholder active).',
        },
      };
    }

    try {
      const result = await providerInstance.analyzeEvent(eventType, title, body);
      return { provider: selectedType, result };
    } catch (err: any) {
      this.logger.error(`AI analysis failed with provider ${selectedType}: ${err.message}`, err.stack);
      // Graceful fallback to avoid losing original event
      return {
        provider: selectedType,
        result: {
          summary: `Summary for ${eventType}: ${title}`,
          suggestedLabel: 'triage',
          priority: AIPriority.MEDIUM,
          reasoning: `AI provider error gracefully handled: ${err.message || 'unknown error'}`,
        },
      };
    }
  }
}
