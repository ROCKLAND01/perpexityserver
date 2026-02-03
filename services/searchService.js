import { getJson } from 'serpapi';
import { tavily } from '@tavily/core';
import dotenv from 'dotenv';

dotenv.config();

// Helper for SerpAPI
const searchSerpApi = async (query) => {
  if (!process.env.SERPAPI_API_KEY) throw new Error("SERPAPI_API_KEY is missing");
  
  try {
    const json = await getJson({
      engine: "google",
      api_key: process.env.SERPAPI_API_KEY,
      q: query,
      num: 10
    });
    
    // Transform to standard format
    return json.organic_results.map(result => ({
      title: result.title,
      url: result.link,
      content: result.snippet || result.title,
    }));
  } catch (error) {
    console.error("SerpAPI Error:", error);
    return [];
  }
};

// Helper for Tavily
const searchTavily = async (query) => {
  if (!process.env.TAVILY_API_KEY) throw new Error("TAVILY_API_KEY is missing");
  
  try {
    const response = await tavily.search(query, {
      search_depth: "basic",
      max_results: 10,
    });
    return response.results.map(result => ({
      title: result.title,
      url: result.url,
      content: result.content,
    }));
  } catch (error) {
    console.error("Tavily Error:", error);
    return [];
  }
};

// Unified Search Function
export const searchWeb = async (query) => {
  // Prefer Tavily if available (better for RAG), fall back to SerpAPI
  if (process.env.TAVILY_API_KEY) {
    return await searchTavily(query);
  } else if (process.env.SERPAPI_API_KEY) {
    return await searchSerpApi(query);
  } else {
    throw new Error("No valid search API key found (Tavily or SerpAPI).");
  }
};
