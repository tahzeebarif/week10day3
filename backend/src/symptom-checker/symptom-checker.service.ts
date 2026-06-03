import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ChatGroq } from '@langchain/groq';
import { StateGraph, END, START, Annotation } from '@langchain/langgraph';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { SymptomQuery, SymptomQueryDocument } from './schemas/symptom-query.schema';

// ── Symptom → category mapping for fast local matching ───────────────────────
const SYMPTOM_MAP: Record<string, string[]> = {
  tired: ['Vitamin B Complex', 'Iron Supplements', 'Multivitamin'],
  fatigue: ['Vitamin B Complex', 'Iron Supplements', 'Multivitamin'],
  'low energy': ['Vitamin B Complex', 'Iron Supplements', 'Ashwagandha'],
  'hair fall': ['Biotin', 'Zinc', 'Multivitamin'],
  'hair loss': ['Biotin', 'Zinc', 'Multivitamin'],
  'weak bones': ['Calcium', 'Vitamin D'],
  'bone pain': ['Calcium', 'Vitamin D'],
  stress: ['Magnesium', 'Ashwagandha'],
  anxiety: ['Magnesium', 'Ashwagandha'],
  sleep: ['Magnesium'],
  insomnia: ['Magnesium'],
  immunity: ['Vitamin C', 'Zinc'],
  cold: ['Vitamin C', 'Zinc'],
  digestion: ['Probiotic'],
  bloating: ['Probiotic'],
  'gut health': ['Probiotic'],
  skin: ['Collagen', 'Biotin', 'Vitamin C'],
  wrinkles: ['Collagen'],
  joints: ['Collagen', 'Omega-3'],
  heart: ['Omega-3'],
  brain: ['Omega-3'],
  anemia: ['Iron', 'Folic Acid'],
  mood: ['Vitamin D', 'Ashwagandha'],
  depression: ['Vitamin D', 'Omega-3'],
};

// ── LangGraph state ───────────────────────────────────────────────────────────
const SymptomState = Annotation.Root({
  symptomText: Annotation<string>({ reducer: (_, y) => y, default: () => '' }),
  detectedSymptoms: Annotation<string[]>({ reducer: (_, y) => y, default: () => [] }),
  suggestedCategories: Annotation<string[]>({ reducer: (_, y) => y, default: () => [] }),
  reasoning: Annotation<string>({ reducer: (_, y) => y, default: () => '' }),
  confidenceScore: Annotation<number>({ reducer: (_, y) => y, default: () => 0 }),
  followUpQuestion: Annotation<string>({ reducer: (_, y) => y, default: () => '' }),
  productContext: Annotation<string>({ reducer: (_, y) => y, default: () => '' }),
});

@Injectable()
export class SymptomCheckerService {
  private llm: ChatGroq;
  private graph: ReturnType<typeof this.buildGraph>;

  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(SymptomQuery.name) private symptomQueryModel: Model<SymptomQueryDocument>,
  ) {
    this.llm = new ChatGroq({
      apiKey: process.env.GROQ_API_KEY,
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      maxTokens: 600,
    });
    this.graph = this.buildGraph();
  }

  // ── Node 1: load available product categories from DB ────────────────────
  private async nodeLoadProducts(_state: typeof SymptomState.State) {
    const products = await this.productModel.find().lean();
    const productContext = products
      .map((p) => `- ${p.name} (${p.category}): ${p.tags?.join(', ')}`)
      .join('\n');
    return { productContext };
  }

  // ── Node 2: AI analyzes symptoms and maps to products ────────────────────
  private async nodeAnalyzeSymptoms(state: typeof SymptomState.State) {
    const systemPrompt = `You are a knowledgeable and empathetic healthcare AI assistant helping users find the right health supplements based on their symptoms.

Available products in our store:
${state.productContext}

Return ONLY a raw JSON object with this exact structure (no markdown, no extra text):
{"detectedSymptoms":[],"suggestedCategories":[],"reasoning":"","confidenceScore":0.0,"followUpQuestion":""}

STRICT RULES:

1. VAGUE INPUT — If the user says something general like "not feeling well", "I feel bad", "I'm sick", "something is wrong", "I don't feel good", or any message without specific symptoms:
   - Set suggestedCategories to [] (empty — do NOT suggest any products)
   - Set confidenceScore below 0.4
   - Set a warm, specific followUpQuestion to understand what they are experiencing
   - reasoning should acknowledge their message and explain you need more info

2. CLEAR SYMPTOMS — Only suggest products when the user describes specific symptoms (e.g. fatigue, hair loss, joint pain, poor sleep):
   - suggestedCategories must be exact product names from the list above (max 3)
   - reasoning must clearly explain how each product addresses the specific symptom (2-3 sentences, not generic)
   - Set confidenceScore between 0.7 and 1.0
   - followUpQuestion should be "" (empty string)

3. PARTIALLY CLEAR — If some symptoms are clear but more info would help:
   - Suggest products for the clear symptoms only
   - Set confidenceScore between 0.5 and 0.7
   - Add a followUpQuestion to clarify the rest

4. Never guess or suggest products when you are not confident about the symptoms.`;

    const response = await this.llm.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(state.symptomText),
    ]);

    try {
      const raw = typeof response.content === 'string' ? response.content : '{}';
      const cleaned = raw.replace(/```json\n?|\n?```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      return {
        detectedSymptoms: parsed.detectedSymptoms || [],
        suggestedCategories: parsed.suggestedCategories || [],
        reasoning: parsed.reasoning || '',
        confidenceScore: parsed.confidenceScore ?? 0.5,
        followUpQuestion: parsed.followUpQuestion || '',
      };
    } catch {
      // Fallback: local keyword matching — only if specific keywords found
      const lower = state.symptomText.toLowerCase();
      const matched = new Set<string>();
      for (const [keyword, products] of Object.entries(SYMPTOM_MAP)) {
        if (lower.includes(keyword)) products.forEach((p) => matched.add(p));
      }
      const hasMatches = matched.size > 0;
      return {
        detectedSymptoms: [],
        suggestedCategories: hasMatches ? Array.from(matched).slice(0, 3) : [],
        reasoning: hasMatches
          ? 'Based on your symptoms, these supplements may help.'
          : 'I need a bit more detail to suggest the right supplements for you.',
        confidenceScore: hasMatches ? 0.5 : 0.3,
        followUpQuestion: hasMatches
          ? ''
          : 'Could you describe what you are experiencing in more detail? For example, are you feeling tired, having trouble sleeping, or noticing any physical discomfort?',
      };
    }
  }

  // ── Build graph ───────────────────────────────────────────────────────────
  private buildGraph() {
    const workflow = new StateGraph(SymptomState)
      .addNode('loadProducts', this.nodeLoadProducts.bind(this))
      .addNode('analyzeSymptoms', this.nodeAnalyzeSymptoms.bind(this))
      .addEdge(START, 'loadProducts')
      .addEdge('loadProducts', 'analyzeSymptoms')
      .addEdge('analyzeSymptoms', END);
    return workflow.compile();
  }

  // ── Public API ────────────────────────────────────────────────────────────
  async checkSymptoms(
    symptomText: string,
    userId?: string,
    inputType: 'text' | 'voice' = 'text',
  ) {
    try {
      const result = await this.graph.invoke({ symptomText });

      // Fetch matched products from DB only when we have clear suggestions
      const products =
        result.suggestedCategories.length > 0
          ? await this.productModel
              .find({
                $or: result.suggestedCategories.flatMap((name: string) => [
                  { name: { $regex: name, $options: 'i' } },
                  { tags: { $regex: name, $options: 'i' } },
                  { category: { $regex: name, $options: 'i' } },
                ]),
              })
              .limit(6)
              .lean()
          : [];

      // Persist for analytics
      await this.symptomQueryModel.create({
        symptomText,
        detectedSymptoms: result.detectedSymptoms,
        suggestedCategories: result.suggestedCategories,
        userId,
        inputType,
        confidenceScore: result.confidenceScore,
      });

      return {
        detectedSymptoms: result.detectedSymptoms,
        reasoning: result.reasoning,
        confidenceScore: result.confidenceScore,
        followUpQuestion: result.followUpQuestion,
        products,
      };
    } catch (error) {
      console.error('Symptom checker error:', error?.message || error);
      return {
        detectedSymptoms: [],
        reasoning: 'Unable to analyze symptoms at this time.',
        confidenceScore: 0,
        followUpQuestion: '',
        products: [],
      };
    }
  }
}
