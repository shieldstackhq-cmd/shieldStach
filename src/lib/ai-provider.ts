// AI provider integration for ShieldX report summaries.
// Primary: OpenRouter free tier. Fallback: Pollinations (no key required).
// Do NOT use Freebuff (ToS prohibits programmatic/third-party use).

export type AIMessage = { role: "system" | "user" | "assistant"; content: string };

export type AIResult = { text: string; model: string; provider: string };

export function selectProvider(env: any): "openrouter" | "pollinations" {
  if (env && env.OPENROUTER_API_KEY) return "openrouter";
  return "pollinations";
}

// Resolve an OpenRouter model id: prefer the default if available, else first :free chat model.
async function resolveOpenRouterModel(apiKey: string): Promise<string> {
  const DEFAULT = "nvidia/nemotron-3-ultra-550b-a55b:free";
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (res.ok) {
      const data = await res.json();
      const models: any[] = Array.isArray(data?.data) ? data.data : [];
      const defaultExists = models.some((m) => m?.id === DEFAULT);
      if (defaultExists) return DEFAULT;
      const freeChat = models.find(
        (m) => typeof m?.id === "string" && m.id.endsWith(":free")
      );
      if (freeChat?.id) return freeChat.id;
    }
  } catch (e) {
    // ignore; fall back to default
  }
  return DEFAULT;
}

export async function callOpenRouter(env: any, messages: AIMessage[]): Promise<AIResult> {
  const apiKey = env?.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("openrouter_no_key");
  const model = await resolveOpenRouterModel(apiKey);
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://shieldex.dev",
      "X-Title": "ShieldX",
    },
    body: JSON.stringify({ model, messages, max_tokens: 800, temperature: 0.2 }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`openrouter_${res.status}: ${detail}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  return { text, model: data?.model || model, provider: "openrouter" };
}

export async function callPollinations(messages: AIMessage[]): Promise<AIResult> {
  const url = "https://text.pollinations.ai/openai";
  const body = JSON.stringify({ model: "openai", messages, max_tokens: 800, temperature: 0.2 });

  const doFetch = async () => {
    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://shieldex.dev",
      },
      body,
    });
  };

  let res = await doFetch();
  if (res.status === 402) {
    // FREE_LIMIT: parse retry_after, wait, retry once
    let retryAfter = 30;
    try {
      const data = await res.json();
      const ra = data?.retry_after ?? data?.retryAfter ?? data?.retryAfterSeconds;
      if (typeof ra === "number" && ra > 0) retryAfter = ra;
    } catch { // fail-open: ignore non-critical failure
      // ignore parse errors
    }
    await new Promise((r) => setTimeout(r, retryAfter * 1000));
    res = await doFetch();
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const err = new Error(`pollinations_${res.status}: ${detail}`);
    (err as any).status = res.status;
    (err as any).detail = detail;
    throw err;
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? (typeof data === "string" ? data : "");
  return { text, model: data?.model || "openai", provider: "pollinations" };
}

// Unified entry point: tries OpenRouter first, falls back to Pollinations on 402/429.
export async function generateAI(env: any, messages: AIMessage[]): Promise<AIResult> {
  const provider = selectProvider(env);
  if (provider === "openrouter") {
    try {
      return await callOpenRouter(env, messages);
    } catch (e: any) {
      const msg = String(e?.message || e);
      if (msg.includes("_429") || msg.includes("_402") || msg.includes("429") || msg.includes("402")) {
        // fallback to pollinations
        return await callPollinations(messages);
      }
      throw e;
    }
  }
  // OpenRouter key not set → Pollinations fallback
  return await callPollinations(messages);
}
