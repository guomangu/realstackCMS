import { API_BASE_URL } from '@/lib/config';
import { requestJson } from '@/lib/api';

/** Helpers HTTP CMS au-dessus de requestJson (timeout 8 s, AbortController). */
export function cmsGet<T>(path: string, signal?: AbortSignal, init?: RequestInit): Promise<T> {
  return requestJson<T>(path, { ...init, signal, headers: { accept: 'application/json', ...init?.headers } });
}

export function cmsSend<T>(method: string, path: string, body?: unknown, signal?: AbortSignal, headers?: Record<string, string>): Promise<T> {
  return requestJson<T>(path, {
    method,
    signal,
    headers: { 'content-type': 'application/json', accept: 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export { API_BASE_URL };
