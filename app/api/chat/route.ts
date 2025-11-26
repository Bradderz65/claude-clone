import { NextRequest } from 'next/server';

export const runtime = 'edge';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export async function POST(req: NextRequest) {
  try {
    const { messages, model } = await req.json();

    // Get API key from request header first, then fall back to environment
    const apiKey = req.headers.get('X-API-Key') || process.env.OPENROUTER_API_KEY || '';

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'API key not configured. Please set your API key using the button in the sidebar.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Build system message with context from previous messages
    const systemMessage: ChatMessage = {
      role: 'system',
      content: `You are Claude, a helpful, harmless, and honest AI assistant created by Anthropic. You are helpful, creative, clever, and very friendly. You provide clear, accurate, and thoughtful responses. When discussing code, you format it properly using markdown code blocks with language specification. You remember context from the entire conversation and refer back to it when relevant.`,
    };

    // Combine system message with user messages
    const allMessages: ChatMessage[] = [systemMessage, ...messages];

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Claude Clone',
      },
      body: JSON.stringify({
        model: model || 'x-ai/grok-4.1-fast:free',
        messages: allMessages,
        stream: true,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenRouter error:', error);
      return new Response(
        JSON.stringify({ error: `API error: ${response.status}` }),
        { status: response.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Return streaming response
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const transformStream = new TransformStream({
      async transform(chunk, controller) {
        const text = decoder.decode(chunk);
        const lines = text.split('\n').filter(line => line.trim() !== '');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              return;
            }
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`));
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      },
    });

    return new Response(response.body?.pipeThrough(transformStream), {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
