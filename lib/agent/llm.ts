import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";

/**
 * Creates the primary LLM instance (Groq Llama 3) with Google Gemini Fallback.
 */
export function createLLM(): BaseChatModel {
  const groqKey = process.env.GROQ_API_KEY;
  const googleKey = process.env.GOOGLE_API_KEY;

  if (groqKey && groqKey !== "placeholder") {
    const primaryModel = new ChatGroq({
      model: "llama-3.1-8b-instant",
      apiKey: groqKey,
      maxTokens: 4096,
      temperature: 0.3,
      maxRetries: 0,
    });

    if (googleKey && googleKey !== "placeholder") {
      const fallbackModel = new ChatGoogleGenerativeAI({
        model: "gemini-2.5-flash",
        apiKey: googleKey,
        maxOutputTokens: 4096,
        temperature: 0.3,
      });

      // Monkey-patch withStructuredOutput so we don't have to rewrite all 8 nodes
      const originalWithStructuredOutput = primaryModel.withStructuredOutput.bind(primaryModel);
      // @ts-expect-error Monkey-patching LangChain internals
      primaryModel.withStructuredOutput = (schema: any, config?: any) => {
        const primaryRunnable = originalWithStructuredOutput(schema, config);
        const fallbackRunnable = fallbackModel.withStructuredOutput(schema, config);
        return primaryRunnable.withFallbacks({ fallbacks: [fallbackRunnable] });
      };
    }

    return primaryModel;
  }

  if (googleKey && googleKey !== "placeholder") {
    return new ChatGoogleGenerativeAI({
      model: "gemini-2.5-flash",
      apiKey: googleKey,
      maxOutputTokens: 4096,
      temperature: 0.3,
    });
  }

  throw new Error(
    "No LLM API key configured. Set GOOGLE_API_KEY or GROQ_API_KEY in .env.local"
  );
}

/**
 * Singleton LLM instance.
 * Lazily initialized on first use to avoid startup errors
 * when env vars aren't needed (e.g., during build).
 */
let llmInstance: BaseChatModel | null = null;

export function getLLM(): BaseChatModel {
  if (!llmInstance) {
    llmInstance = createLLM();
  }
  return llmInstance;
}
