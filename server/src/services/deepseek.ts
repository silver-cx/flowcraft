const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface DeepSeekOptions {
  model?: string;
  temperature?: number;
  max_tokens?: number;
}

export async function streamChat(
  apiKey: string,
  messages: ChatMessage[],
  onChunk: (content: string) => void,
  onDone: (fullContent: string) => void,
  onError: (error: Error) => void,
  options: DeepSeekOptions = {}
) {

  const body = {
    model: options.model || 'deepseek-chat',
    messages,
    stream: true,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.max_tokens ?? 4096,
  };

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      onError(new Error(`DeepSeek API error ${response.status}: ${errorText}`));
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      onError(new Error('No response body'));
      return;
    }

    const decoder = new TextDecoder();
    let fullContent = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            fullContent += content;
            onChunk(content);
          }
        } catch {
          // skip malformed chunks
        }
      }
    }

    onDone(fullContent);
  } catch (err) {
    onError(err instanceof Error ? err : new Error(String(err)));
  }
}

export async function chatCompletion(
  apiKey: string,
  messages: ChatMessage[],
  options: DeepSeekOptions = {}
): Promise<string> {

  const body = {
    model: options.model || 'deepseek-chat',
    messages,
    stream: false,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.max_tokens ?? 4096,
  };

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`DeepSeek API error ${response.status}: ${errorText}`);
  }

  const data: any = await response.json();
  return data.choices?.[0]?.message?.content || '';
}
