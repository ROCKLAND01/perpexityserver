import { searchWeb } from '../services/searchService.js';
import { getLLMResponseStream } from '../services/llmService.js';
import fs from 'fs';

export const handleChat = async (req, res) => {
  const { query, history = [] } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  // Set headers for streaming
  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Transfer-Encoding', 'chunked');

  try {
    // 1. Search the web
    const searchResults = await searchWeb(query);
    
    // Send search results to client immediately so they can display sources
    // We use a special separator/event format or just JSON line first?
    // For simplicity in this stream, let's send a JSON object line first if possible, 
    // but text/plain streaming usually expects just text. 
    // Better approach: Server-Sent Events (SSE) or just raw text with extensive client parsing.
    // For now, let's stick to the plan: Stream the ANSWER. 
    // We can send sources via a custom header or a specific protocol 
    // BUT common pattern for Vercel AI SDK / simple fetch is:
    // Return sources as a separate data chunk or header.
    
    // Let's send sources as a JSON string line at the START of the stream
    const sourcesJSON = JSON.stringify({ type: 'sources', data: searchResults });
    res.write(sourcesJSON + "\n__JSON_END__\n"); 

    // 2. Format Context
    const context = searchResults.map((result, index) => 
      `Source [${index + 1}]: ${result.title}\n${result.content}\nURL: ${result.url}`
    ).join("\n\n");

    const systemPrompt = `
You are a helpful and accurate research assistant. 
Answer the user's question based strictly on the provided context.

Context:
${context}

Rules:
1. Cite your sources using [1], [2], etc.
2. If the answer isn't in the context, say you don't know.
3. Keep it concise.
4. Format in Markdown.
`;

    // 3. Get LLM Stream
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: query }
    ];

    const stream = await getLLMResponseStream(messages);

    // 4. Stream chunks
    let fullAnswer = "";
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        fullAnswer += content;
        res.write(content);
      }
    }


    // 5. Generate Related Questions (Optional Enrichment)
    try {
      const relatedQuery = `Based on this answer: "${fullAnswer.slice(0, 500)}...", suggest 3 short, curious follow-up questions the user might ask. Return ONLY a JSON array of strings.`;
      const relatedRes = await getLLMResponseStream([{ role: 'user', content: relatedQuery }], 'llama-3.1-8b-instant'); // Use faster model
      
      let relatedJSON = "";
      for await (const chunk of relatedRes) {
        relatedJSON += chunk.choices[0]?.delta?.content || "";
      }
      
      // Send as a special marker at the end
      res.write(`\n__RELATED_QUESTIONS__\n${relatedJSON}`);
    } catch (e) {
      console.error("Related Questions Error:", e);
    }

    res.end();

  } catch (error) {
    console.error("Chat Error:", error);
    fs.writeFileSync('server_error.log', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
    res.write("\n\nError generating response.");
    res.end();
  }
};
