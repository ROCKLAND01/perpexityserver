import Groq from 'groq-sdk';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();



let groqClient = null;
let openaiClient = null;

const getGroqClient = () => {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
};

const getOpenAIClient = () => {
  if (!openaiClient && process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
};


export const getLLMResponseStream = async (messages, model = 'llama-3.3-70b-versatile') => {
  const gClient = getGroqClient();
  const oClient = getOpenAIClient();

  if (gClient) {
    try {
      return await gClient.chat.completions.create({
        messages,
        model: model, 
        stream: true,
      });
    } catch (e) {
      console.error("Groq error detail:", e);
      console.warn("Groq failed, trying OpenAI...");
    }
  }

  if (oClient) {
    try {
      return await oClient.chat.completions.create({
        messages,
        model: 'gpt-4o-mini',
        stream: true,
      });
    } catch (e) {
      console.error("OpenAI error detail:", e);
    }
  }

  throw new Error(`No LLM client configured (Groq or OpenAI). GROQ_API_KEY: ${!!process.env.GROQ_API_KEY}, OPENAI_API_KEY: ${!!process.env.OPENAI_API_KEY}`);
};

