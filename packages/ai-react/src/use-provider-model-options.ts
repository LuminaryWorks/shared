import { suggestedModelsForPurpose, type AiProviderPreset } from "@luminaryworks/ai-client/catalog";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mergeModelOptions } from "./merge-model-options";
import type { ListProviderModels } from "./types";

function speechPurposeOf(purpose?: string): "chat" | "stt" | "tts" {
  if (purpose?.includes("stt") && !purpose.includes("chat")) return "stt";
  if (purpose?.includes("tts") && !purpose.includes("chat") && !purpose.includes("stt")) {
    return "tts";
  }
  return "chat";
}

export function useProviderModelOptions({
  listModels,
  providerType,
  baseUrl,
  secret,
  connectionUid,
  currentModel,
  preset,
  purpose,
}: {
  listModels: ListProviderModels;
  providerType?: string;
  baseUrl?: string;
  secret?: string;
  connectionUid?: string;
  currentModel?: string;
  preset?: AiProviderPreset;
  purpose?: string;
}): {
  models: string[];
  source: "live" | "catalog";
  loading: boolean;
  refresh: (override?: { secret?: string; baseUrl?: string }) => Promise<string[]>;
} {
  // Collapse purpose hydration (undefined → "chat") so catalog identity stays stable and
  // does not wipe a successful live list after the settings form fills in.
  const speechPurpose = speechPurposeOf(purpose);
  const catalog = useMemo(
    () => suggestedModelsForPurpose(preset, speechPurpose),
    [preset, speechPurpose],
  );
  const catalogKey = `${preset?.type ?? ""}:${speechPurpose}`;
  const [models, setModels] = useState<string[]>(catalog);
  const [source, setSource] = useState<"live" | "catalog">("catalog");
  const [loading, setLoading] = useState(false);
  const requestSeq = useRef(0);
  const secretRef = useRef(secret);
  const baseUrlRef = useRef(baseUrl);
  secretRef.current = secret;
  baseUrlRef.current = baseUrl;

  const refresh = useCallback(
    async (override?: { secret?: string; baseUrl?: string }): Promise<string[]> => {
      const nextSecret = (override?.secret ?? secretRef.current)?.trim();
      const nextBaseUrl = (override?.baseUrl ?? baseUrlRef.current)?.trim() || undefined;
      if (!providerType || (!nextSecret && !connectionUid)) {
        setModels(catalog);
        setSource("catalog");
        return catalog;
      }
      const seq = ++requestSeq.current;
      setLoading(true);
      try {
        const result = await listModels({
          providerType,
          baseUrl: nextBaseUrl,
          ...(nextSecret ? { secret: nextSecret } : {}),
          connectionUid,
          purpose: speechPurpose,
        });
        const next = result.models.length > 0 ? result.models : catalog;
        if (seq !== requestSeq.current) return next;
        setModels(next);
        setSource(result.source);
        return next;
      } catch {
        if (seq !== requestSeq.current) return catalog;
        setModels(catalog);
        setSource("catalog");
        return catalog;
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [listModels, providerType, connectionUid, catalog, speechPurpose],
  );

  useEffect(() => {
    setModels(catalog);
    setSource("catalog");
    const hasCreds = Boolean(secretRef.current?.trim() || connectionUid);
    if (!providerType || !hasCreds) {
      setLoading(false);
      return;
    }
    void refresh();
  }, [catalogKey, catalog, providerType, connectionUid, refresh]);

  const options = useMemo(
    () => mergeModelOptions(models, currentModel),
    [currentModel, models],
  );

  return { models: options, source, loading, refresh };
}
