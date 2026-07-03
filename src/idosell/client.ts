import { env } from "../config/env";
import { sleep } from "../lib/sleep";

export class IdoSellApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(message);
  }
}

type RequestOptions = {
  method: "GET" | "POST";
  path: string;
  query?: Record<string, string | number>;
  body?: unknown;
};

const BASE_URL = `https://${env.idosellDomain}/api/admin/v8`;
const MAX_RETRIES = 3;
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

function parseResponseBody(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new IdoSellApiError("IdoSell returned invalid JSON", 502, text);
  }
}

async function idosellRequestOnce<T>(opts: RequestOptions): Promise<T> {
  const url = new URL(`${BASE_URL}${opts.path}`);

  if (opts.query) {
    for (const [key, value] of Object.entries(opts.query)) {
      url.searchParams.append(key, String(value));
    }
  }

  const response = await fetch(url, {
    method: opts.method,
    headers: {
      "X-API-KEY": env.idosellApiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  const text = await response.text();
  const data = parseResponseBody(text);

  if (!response.ok) {
    throw new IdoSellApiError(
      `IdoSell ${opts.method} ${opts.path} failed`,
      response.status,
      data,
    );
  }

  return data as T;
}

export async function idosellRequest<T>(opts: RequestOptions): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await idosellRequestOnce<T>(opts);
    } catch (error) {
      lastError = error;

      const isRetryable =
        error instanceof IdoSellApiError &&
        RETRYABLE_STATUSES.has(error.status) &&
        attempt < MAX_RETRIES;

      if (!isRetryable) throw error;

      const delayMs = 1000 * 2 ** attempt;
      console.warn(
        `IdoSell ${opts.method} ${opts.path} returned ${error.status}, retrying in ${delayMs}ms (attempt ${attempt + 1}/${MAX_RETRIES})`,
      );
      await sleep(delayMs);
    }
  }

  throw lastError;
}
