/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: [
      "@langchain/langgraph",
      "@langchain/core",
      "@langchain/anthropic",
      "@langchain/openai",
    ],
  },
};

export default nextConfig;
