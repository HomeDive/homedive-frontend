const MAX_EXTRACTED_BADGES = 4;
const EXTRACTED_BADGE_STAGGER_MS = 180;
const EXTRACTED_BADGE_FADE_MS = 420;
const LOAD_EXTRACTED_PANEL_DELAY_MS = 1000;
const LOAD_EXTRACTED_BUFFER_MS = 100;
const EXTRACTED_LOCATION_KEYS = new Set([
  'extracted_location_preference',
  'extracted_location_not_preference',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getDisplayFeatureKeys(
  extractedFeatures: Record<string, unknown> | null | undefined,
): string[] {
  if (!extractedFeatures) return [];

  const orderedKeys: string[] = [];
  const seen = new Set<string>();
  const addKey = (key: string) => {
    if (!key || seen.has(key) || EXTRACTED_LOCATION_KEYS.has(key)) return;
    seen.add(key);
    orderedKeys.push(key);
  };

  const extracted = extractedFeatures.extracted_features;
  if (Array.isArray(extracted)) {
    extracted.forEach((key) => {
      if (typeof key === 'string') addKey(key);
    });
  }

  const scaled = extractedFeatures.extracted_scaled_features;
  if (isRecord(scaled)) {
    Object.keys(scaled).forEach(addKey);
  }

  const raw = extractedFeatures.extracted_raw_features;
  if (isRecord(raw)) {
    Object.keys(raw).forEach(addKey);
  }

  if (orderedKeys.length === 0) {
    Object.keys(extractedFeatures).forEach((key) => {
      if (key.startsWith('extracted_')) return;
      addKey(key);
    });
  }

  return orderedKeys.slice(0, MAX_EXTRACTED_BADGES);
}

export function getRequiredLoadingTimelineMs(
  extractedFeatures: Record<string, unknown>,
): number {
  const badgeCount = Math.max(
    1,
    getDisplayFeatureKeys(extractedFeatures).length,
  );
  return (
    LOAD_EXTRACTED_PANEL_DELAY_MS +
    badgeCount * EXTRACTED_BADGE_STAGGER_MS +
    EXTRACTED_BADGE_FADE_MS +
    LOAD_EXTRACTED_BUFFER_MS
  );
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
