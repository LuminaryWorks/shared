import type {
  AiConnectionPublic,
  AiProviderModelList,
  AiProviderSettingsInput,
  ListPlatformProvidersQuery,
} from "./types";

export interface PlatformProvidersClientOptions {
  baseUrl: string;
  apiKey: string;
  signal?: AbortSignal;
}

function headers(apiKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-service-key": apiKey,
    Authorization: `Bearer ${apiKey}`,
  };
}

function root(baseUrl: string): string {
  return baseUrl.replace(/\/$/, "");
}

async function readJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let body: unknown = {};
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = { message: text };
    }
  }
  if (!res.ok) {
    const err = body as { error?: { code?: string; message?: string }; message?: string };
    const code = err.error?.code ?? `HTTP_${res.status}`;
    const message = err.error?.message ?? err.message ?? `AI platform ${res.status}`;
    throw new Error(`${code}: ${message}`);
  }
  return body as T;
}

export async function listPlatformProviders(
  options: PlatformProvidersClientOptions,
  query: ListPlatformProvidersQuery,
): Promise<{ items: AiConnectionPublic[]; types: string[] }> {
  const params = new URLSearchParams({
    ownerKind: query.ownerKind,
    ownerUid: query.ownerUid,
  });
  if (query.productCode) params.set("productCode", query.productCode);
  const res = await fetch(`${root(options.baseUrl)}/v1/providers?${params}`, {
    method: "GET",
    headers: headers(options.apiKey),
    signal: options.signal,
  });
  return readJson(res);
}

export async function upsertPlatformProvider(
  options: PlatformProvidersClientOptions,
  input: AiProviderSettingsInput & {
    ownerKind: NonNullable<AiProviderSettingsInput["ownerKind"]>;
    ownerUid: string;
  },
): Promise<AiConnectionPublic> {
  const res = await fetch(`${root(options.baseUrl)}/v1/providers`, {
    method: "POST",
    headers: headers(options.apiKey),
    signal: options.signal,
    body: JSON.stringify(input),
  });
  return readJson(res);
}

export async function patchPlatformProvider(
  options: PlatformProvidersClientOptions,
  uid: string,
  input: Partial<AiProviderSettingsInput>,
): Promise<AiConnectionPublic> {
  const res = await fetch(`${root(options.baseUrl)}/v1/providers/${encodeURIComponent(uid)}`, {
    method: "PATCH",
    headers: headers(options.apiKey),
    signal: options.signal,
    body: JSON.stringify(input),
  });
  return readJson(res);
}

export async function deletePlatformProvider(
  options: PlatformProvidersClientOptions,
  uid: string,
): Promise<{ deleted: true; uid: string }> {
  const res = await fetch(`${root(options.baseUrl)}/v1/providers/${encodeURIComponent(uid)}`, {
    method: "DELETE",
    headers: headers(options.apiKey),
    signal: options.signal,
  });
  return readJson(res);
}

export async function testPlatformProvider(
  options: PlatformProvidersClientOptions,
  body: {
    connectionUid?: string;
    ephemeral?: {
      providerType: string;
      baseUrl?: string;
      model: string;
      secret: string;
    };
  },
): Promise<{
  ok: boolean;
  model?: string;
  latencyMs: number;
  hasSecret: boolean;
  secretFingerprint?: string;
  error?: { code: string; message: string };
}> {
  const res = await fetch(`${root(options.baseUrl)}/v1/providers/test`, {
    method: "POST",
    headers: headers(options.apiKey),
    signal: options.signal,
    body: JSON.stringify(body),
  });
  return readJson(res);
}

export async function listPlatformProviderModels(
  options: PlatformProvidersClientOptions,
  body: {
    connectionUid?: string;
    ephemeral?: {
      providerType: string;
      baseUrl?: string;
      model?: string;
      secret: string;
    };
    purpose?: string;
  },
): Promise<AiProviderModelList> {
  const res = await fetch(`${root(options.baseUrl)}/v1/providers/models`, {
    method: "POST",
    headers: headers(options.apiKey),
    signal: options.signal,
    body: JSON.stringify(body),
  });
  return readJson(res);
}
