'use client';

import { faro } from '@grafana/faro-web-sdk';
import posthog from 'posthog-js';
import { readOptionalBooleanEnv, requireOptionalEnvGroup } from './requiredEnv';

type AnalyticsValue = string | number | boolean | null | undefined;
type AnalyticsProperties = Record<string, AnalyticsValue>;
type AnalyticsIdentity = {
  id: string;
  fullName?: string | null;
  userLevel?: string | null;
};

const telemetryEnabled = readOptionalBooleanEnv(
  'NEXT_PUBLIC_ENABLE_TELEMETRY',
  process.env.NEXT_PUBLIC_ENABLE_TELEMETRY,
);

const posthogEnv = telemetryEnabled
  ? requireOptionalEnvGroup({
      NEXT_PUBLIC_POSTHOG_TOKEN: process.env.NEXT_PUBLIC_POSTHOG_TOKEN,
      NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    })
  : null;

const grafanaFaroEnv = telemetryEnabled
  ? requireOptionalEnvGroup({
      NEXT_PUBLIC_GRAFANA_FARO_URL: process.env.NEXT_PUBLIC_GRAFANA_FARO_URL,
      NEXT_PUBLIC_GRAFANA_FARO_APP_NAME:
        process.env.NEXT_PUBLIC_GRAFANA_FARO_APP_NAME,
    })
  : null;

function sanitiseProperties(
  properties: AnalyticsProperties,
): Record<string, string | number | boolean | null> {
  return Object.entries(properties).reduce<
    Record<string, string | number | boolean | null>
  >((acc, [key, value]) => {
    if (value !== undefined) {
      acc[key] = value;
    }
    return acc;
  }, {});
}

function toExceptionContext(
  properties: AnalyticsProperties,
): Record<string, string> {
  return Object.entries(properties).reduce<Record<string, string>>(
    (acc, [key, value]) => {
      if (value !== undefined && value !== null) {
        acc[key] = String(value);
      }
      return acc;
    },
    {},
  );
}

function toFaroEventAttributes(
  properties: AnalyticsProperties,
): Record<string, string> {
  return Object.entries(properties).reduce<Record<string, string>>(
    (acc, [key, value]) => {
      if (value !== undefined && value !== null) {
        acc[key] = String(value);
      }
      return acc;
    },
    {},
  );
}

export function captureAnalyticsEvent(
  name: string,
  properties: AnalyticsProperties = {},
): void {
  const payload = sanitiseProperties(properties);
  const faroPayload = toFaroEventAttributes(properties);

  if (posthogEnv) {
    posthog.capture(name, payload);
  }

  if (grafanaFaroEnv) {
    faro.api.pushEvent(name, faroPayload, 'product');
  }
}

export function captureAnalyticsError(
  name: string,
  error: unknown,
  properties: AnalyticsProperties = {},
): void {
  const errorObject =
    error instanceof Error
      ? error
      : new Error(typeof error === 'string' ? error : name);
  const payload = sanitiseProperties({
    ...properties,
    message: errorObject.message,
  });

  if (posthogEnv) {
    posthog.capture(name, payload);
  }

  if (grafanaFaroEnv) {
    faro.api.pushError(errorObject, {
      context: {
        event_name: name,
        ...toExceptionContext(properties),
      },
    });
  }
}

export function identifyAnalyticsUser({
  id,
  fullName,
  userLevel,
}: AnalyticsIdentity): void {
  if (posthogEnv) {
    posthog.identify(
      id,
      sanitiseProperties({
        full_name: fullName ?? undefined,
        user_level: userLevel ?? undefined,
      }),
    );
  }

  if (grafanaFaroEnv) {
    faro.api.setUser({
      id,
      fullName: fullName ?? undefined,
      roles: userLevel ?? undefined,
      attributes: userLevel ? { user_level: userLevel } : undefined,
    });
  }
}

export function resetAnalyticsUser(): void {
  if (posthogEnv) {
    posthog.reset();
  }

  if (grafanaFaroEnv) {
    faro.api.resetUser();
  }
}
