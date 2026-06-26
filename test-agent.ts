import 'dotenv/config';
import { researchAgent } from './lib/agent/graph';

async function main() {
  const initialState = {
    companyName: 'Apple Inc.',
    ticker: 'AAPL',
    sector: 'Technology',
    fundamentals: null,
    newsSentiment: null,
    moatAnalysis: null,
    managementQuality: null,
    macroFit: null,
    peerBenchmark: null,
    scorecard: null,
    verdict: null,
    thesis: null,
    bearCase: null,
    errors: [],
    streamEvents: [],
  };

  const result = await researchAgent.invoke(initialState);
  console.log("FINAL ERRORS:");
  console.log(result.errors);
}
main().catch(console.error);
