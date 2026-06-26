# Parallax - AI Investment Research Agent

## Overview
Parallax is an advanced, autonomous AI Investment Research Agent built for the InsideIIM × Altuni AI Labs take-home assignment. 

Given a company ticker (e.g., AAPL), Parallax acts as a fully-fledged AI investment committee. Instead of relying on static LLM training data, it connects to live financial APIs (Financial Modeling Prep and NewsAPI) to fetch real-time financial statements, key ratios, and market sentiment. 

It uses a directed acyclic graph (via LangGraph.js) to spawn six parallel "analysts" that independently evaluate the stock's fundamentals, growth, moat, sentiment, management, and macro fit. Finally, it synthesizes these insights into a definitive investment verdict ("Strong Buy", "Buy", "Hold", "Sell") complete with a detailed Bull Case, a Devil's Advocate Bear Case, and an interactive Scorecard.

---

## How to run it

### Prerequisites
- Node.js 18.x or later
- API Keys for the following services:
  - [Groq](https://console.groq.com/) (Primary LLM - Llama 3)
  - [Google Gemini](https://aistudio.google.com/) (Fallback LLM)
  - [Financial Modeling Prep (FMP)](https://site.financialmodelingprep.com/) (Live Financial Data)
  - [NewsAPI](https://newsapi.org/) (Live Market News)

### Setup Steps
1. Clone the repository and navigate into the project directory.
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Create a `.env.local` file in the root directory and add your API keys:
   ```env
   GROQ_API_KEY=your_groq_api_key
   GOOGLE_API_KEY=your_google_api_key
   FMP_API_KEY=your_fmp_api_key
   NEWS_API_KEY=your_news_api_key
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser. Search for a stock ticker (e.g., "Apple" or "AAPL") and watch the agent work in real-time.

---

## How it works (Architecture)

Parallax is built on a modern Next.js 14 (App Router) full-stack architecture, utilizing LangChain.js and LangGraph.js for its AI agent orchestration.

### The Agentic Workflow (LangGraph)
The AI reasoning engine is designed to mirror a real-world investment committee:
1. **Parallel Research Phase:** When a request begins, the agent fans out to 6 independent nodes executing concurrently. Each node fetches live data specific to its domain (e.g., the `fundamentalsNode` fetches FMP income statements, while the `newsSentimentNode` fetches recent articles) and uses structured LLM outputs to generate a sub-score and rationale.
2. **Synthesis Phase:** Once all 6 parallel nodes resolve, the `synthesisNode` aggregates the data to formulate a final verdict, an overall weighted score, and a Bull Case investment thesis.
3. **Adversarial Phase:** To prevent confirmation bias, the workflow concludes with a `devilsAdvocateNode`. This node looks at the newly generated Bull Case and deliberately attempts to tear it down, constructing the strongest possible Bear Case scenario.

### Streaming and UI
Because the LangGraph execution can take ~15 seconds, the backend establishes a Server-Sent Events (SSE) connection (`/api/research/[slug]/stream`). As each node completes its task, it streams its status to the React frontend, providing a beautiful, real-time loading experience before the final report is rendered.

---

## Key decisions & trade-offs

- **Groq (Llama 3) over GPT-4o:** Chosen for its blistering inference speed, which is crucial when running 6 parallel agent nodes. However, due to strict rate limits on Groq's free tier, I implemented a robust `.withFallbacks()` mechanism that seamlessly routes to Google Gemini if Groq gets rate-limited.
- **In-Memory Store vs. Database:** To keep the project lightweight and zero-setup for reviewers, I opted for an in-memory `Map` attached to Node's `globalThis` to store research runs, rather than provisioning Redis or PostgreSQL. The trade-off is that reports disappear when the server restarts.
- **Server-Sent Events (SSE) vs. WebSockets:** Used SSE for streaming the agent's progress. SSE is natively supported by the browser via standard HTTP, avoiding the infrastructure overhead of managing bidirectional WebSocket connections for a purely unidirectional progress stream.
- **Left out:** Long-term historical charting (e.g., plotting 10-year stock prices). I decided to focus the AI strictly on fundamental analysis and narrative synthesis rather than technical charting.

---

## Example runs

- **Apple Inc. (AAPL):** Evaluated as a **Buy**. The agent praised its wide moat, incredible brand loyalty, and massive cash generation, while the Devil's Advocate correctly highlighted the risks of regulatory pressure on the App Store and market saturation in the premium smartphone segment.
- **NVIDIA Corp. (NVDA):** Evaluated as a **Buy**. The agent recognized the massive tailwinds from the AI boom and its near-monopoly on data center GPUs, but heavily penalized the macro fit and valuation due to sky-high P/E multiples, warning of potential cyclical downturns.

---

## What I would improve with more time

1. **Persistent Storage:** Integrate Upstash Redis to permanently save generated reports and allow users to share report links with others.
2. **Vector DB Integration (RAG):** Connect to SEC EDGAR and inject the company's most recent 10-K and 10-Q filings into a Pinecone vector database, allowing the AI to cite direct quotes from management during its analysis.
3. **Interactive Financial Modeling:** Expand the contextual chat feature to allow users to ask the AI to recalculate the verdict based on hypothetical scenarios (e.g., "What happens if their gross margin drops by 5% next year?").
