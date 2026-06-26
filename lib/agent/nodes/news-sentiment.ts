import { z } from "zod";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { ResearchState } from "@/lib/agent/state";
import { getLLM } from "@/lib/agent/llm";
import { fetchCompanyNews, formatNewsForLLM } from "@/lib/data/news";
import { buildSentimentPrompt } from "@/lib/agent/prompts/fundamentals.prompt";

/**
 * Structured output schema for sentiment analysis.
 */
const SentimentOutputSchema = z.object({
  score: z
    .number()
    .min(1)
    .max(10)
    .describe("Overall sentiment score from 1-10"),
  rationale: z
    .string()
    .describe("2-3 sentence explanation of the sentiment assessment"),
  overallSentiment: z
    .enum(["positive", "neutral", "negative"])
    .describe("The prevailing sentiment direction"),
  articleSentiments: z
    .array(
      z.object({
        title: z.string(),
        sentiment: z.enum(["positive", "neutral", "negative"]),
        relevanceScore: z
          .number()
          .min(0)
          .max(1)
          .describe("How relevant this article is to the investment thesis"),
      })
    )
    .describe("Per-article sentiment breakdown"),
});

/**
 * News sentiment research node.
 *
 * 1. Fetches recent news articles about the company
 * 2. Sends headlines to LLM for per-headline sentiment scoring
 * 3. Returns structured sentiment analysis with overall and per-article scores
 */
export async function newsSentimentNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  try {
    const articles = await fetchCompanyNews(state.companyName, 10);
    const formattedNews = formatNewsForLLM(articles);

    const llm = getLLM();
    const structuredLLM = llm.withStructuredOutput(SentimentOutputSchema);

    const result = await structuredLLM.invoke([
      new SystemMessage(buildSentimentPrompt(state.companyName)),
      new HumanMessage(
        `Here are the recent news headlines for ${state.companyName}:\n\n${formattedNews}`
      ),
    ]);

    const newsArticles = articles.map((article, idx) => {
      const sentimentEntry = result.articleSentiments[idx];
      return {
        title: article.title,
        url: article.url,
        source: article.source.name,
        publishedAt: article.publishedAt,
        sentiment: sentimentEntry?.sentiment ?? ("neutral" as const),
        relevanceScore: sentimentEntry?.relevanceScore ?? 0.5,
      };
    });

    return {
      newsSentiment: {
        articles: newsArticles,
        overallSentiment: result.overallSentiment,
        score: result.score,
        rationale: result.rationale,
      },
      streamEvents: [
        {
          node: "news_sentiment",
          status: "done",
          finding: result.rationale,
          score: result.score,
          timestamp: Date.now(),
        },
      ],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown sentiment error";
    return {
      errors: [message],
      streamEvents: [
        {
          node: "news_sentiment",
          status: "error",
          finding: `Sentiment analysis failed: ${message}`,
          score: null,
          timestamp: Date.now(),
        },
      ],
    };
  }
}
