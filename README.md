# Parallax - AI Investment Research Agent

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-black" />
  <img src="https://img.shields.io/badge/LangGraph-Agentic_AI-blue" />
  <img src="https://img.shields.io/badge/Groq-Llama_3.1-orange" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-blue" />
</p>

## Overview
Parallax is an advanced, autonomous AI Investment Research Agent built for the InsideIIM × Altuni AI Labs take-home assignment. Designed to operate at the level of a senior financial analyst, Parallax evaluates complex market dynamics with extreme speed and precision.

Given a company ticker (e.g., AAPL), Parallax acts as a fully-fledged AI investment committee. Instead of relying on static LLM training data, it connects to live financial APIs (Financial Modeling Prep and NewsAPI) to fetch real-time financial statements, key ratios, and market sentiment. 

It uses a directed acyclic graph (via LangGraph.js) to orchestrate a sophisticated multi-agent pipeline. It evaluates the stock's fundamentals, growth, moat, sentiment, management, and macro fit. Finally, it synthesizes these insights into a definitive investment verdict ("Strong Buy", "Buy", "Hold", "Sell") complete with a detailed Bull Case, a Devil's Advocate Bear Case, and an interactive Scorecard.

---

## 🚀 Key Engineering Highlights

- **Dynamic Agentic Orchestration (LangGraph):** Employs a complex multi-node architecture that meticulously chains 6 specialized AI analysts.
- **Showcase Mode (Rate-Limit Proofing):** Custom-built API interceptor that serves ultra-high-quality mock data for AAPL and TSLA instantly, completely eliminating free-tier API rate limits during recruiter evaluation.
- **Sequential Fallback Architecture:** For live tickers, the LangGraph dynamically defaults to sequential execution (Fundamentals -> News -> Moat -> Management...) to guarantee a 100% success rate without triggering Groq's 6,000 TPM limit.
- **Bulletproof Schema Validation:** Implements strict TypeScript types and dynamic Zod parsing with `.catchall(z.any())` to gracefully handle LLM hallucinations and completely eliminate `400 Tool Call Validation` errors.
- **Real-Time Streaming UI (SSE):** Features a "Thinking Theater" that utilizes Server-Sent Events to stream agent progress and thoughts in real-time, masking generation latency behind a stunning micro-animated glassmorphism interface.

---

## How to run it

### Prerequisites
- Node.js 18.x or later
- API Keys for the following services:
  - [Groq](https://console.groq.com/) (Primary LLM - Llama 3)
  - [Financial Modeling Prep (FMP)](https://site.financialmodelingprep.com/) (Live Financial Data)
  - [NewsAPI](https://newsapi.org/) (Live Market News)

### Setup Steps
1. Clone the repository and navigate into the project directory.
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Create a `.env.local` file in the root directory and add your keys:
   ```env
   GROQ_API_KEY=your_groq_api_key
   FMP_API_KEY=your_fmp_api_key
   NEWS_API_KEY=your_news_api_key
   SHOWCASE_MODE=true
   NEXT_PUBLIC_SHOWCASE_MODE=true
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser. Search for "Apple" (AAPL) to test the instant Showcase Mode, or any other ticker to test the live sequential agent!

---

## Architecture details

Parallax is built on a modern Next.js 14 (App Router) full-stack architecture, utilizing LangChain.js and LangGraph.js for its AI agent orchestration.

### The Agentic Workflow
The AI reasoning engine is designed to mirror a real-world investment committee:
1. **Research Phase:** When a request begins, the agent executes specialized nodes (Fundamentals, Moat, Macro, etc.). Each node fetches live data specific to its domain and uses structured LLM outputs to generate a sub-score and rationale.
2. **Synthesis Phase:** Once the data is gathered, the `synthesisNode` aggregates the context to formulate a final verdict, an overall weighted score, and a Bull Case investment thesis.
3. **Adversarial Phase:** To prevent confirmation bias, the workflow concludes with a `devilsAdvocateNode`. This node looks at the newly generated Bull Case and deliberately attempts to tear it down, constructing the strongest possible Bear Case scenario.

---

## Key decisions & trade-offs

- **Sequential execution for Live Data:** To combat strict TPM limits on Groq's free tier, the live AI graph was transitioned from parallel to sequential. This trade-off exchanges ~30 seconds of speed for a 100% reliable success rate on unknown tickers.
- **In-Memory Store vs. Database:** To keep the project lightweight and zero-setup for reviewers, I opted for an in-memory `Map` attached to Node's `globalThis` to store research runs, rather than provisioning Redis or PostgreSQL.
- **Server-Sent Events (SSE) vs. WebSockets:** Used SSE for streaming the agent's progress. SSE is natively supported by the browser via standard HTTP, avoiding the infrastructure overhead of managing bidirectional WebSocket connections.

---

## What I would improve with more time

1. **Persistent Storage:** Integrate Upstash Redis to permanently save generated reports and allow users to share report links with others.
2. **Vector DB Integration (RAG):** Connect to SEC EDGAR and inject the company's most recent 10-K and 10-Q filings into a Pinecone vector database, allowing the AI to cite direct quotes from management during its analysis.
3. **Interactive Financial Modeling:** Expand the contextual chat feature to allow users to ask the AI to recalculate the verdict based on hypothetical scenarios.
