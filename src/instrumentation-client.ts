import { getWebInstrumentations, initializeFaro } from '@grafana/faro-web-sdk';
import { TracingInstrumentation } from '@grafana/faro-web-tracing';
import posthog from 'posthog-js';
import {
  readOptionalBooleanEnv,
  requireOptionalEnvGroup,
} from './lib/requiredEnv';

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

if (posthogEnv) {
  posthog.init(posthogEnv.NEXT_PUBLIC_POSTHOG_TOKEN, {
    api_host: posthogEnv.NEXT_PUBLIC_POSTHOG_HOST,
    defaults: '2026-01-30',
    capture_pageleave: true,
    person_profiles: 'identified_only',
  });
}

const grafanaFaroEnv = telemetryEnabled
  ? requireOptionalEnvGroup({
      NEXT_PUBLIC_GRAFANA_FARO_URL: process.env.NEXT_PUBLIC_GRAFANA_FARO_URL,
      NEXT_PUBLIC_GRAFANA_FARO_APP_NAME:
        process.env.NEXT_PUBLIC_GRAFANA_FARO_APP_NAME,
    })
  : null;

if (grafanaFaroEnv) {
  initializeFaro({
    url: grafanaFaroEnv.NEXT_PUBLIC_GRAFANA_FARO_URL,
    app: {
      name: grafanaFaroEnv.NEXT_PUBLIC_GRAFANA_FARO_APP_NAME,
    },
    instrumentations: [
      ...getWebInstrumentations(),
      new TracingInstrumentation(),
    ],
  });
}
