import { Sha256 } from '@aws-crypto/sha256-js';
import { defaultProvider } from '@aws-sdk/credential-provider-node';
import { HttpRequest } from '@smithy/protocol-http';
import { SignatureV4 } from '@smithy/signature-v4';

const LAMBDA_FUNCTION_URL_HOST_PATTERN =
  /^[a-z0-9-]+\.lambda-url\.([a-z0-9-]+)\.on\.aws$/;
const LAMBDA_MANAGED_HEADER_NAMES = new Set([
  'connection',
  'content-length',
  'forwarded',
  'host',
  'user-agent',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
]);

function headersToRecord(
  headers: HeadersInit | undefined,
): Record<string, string> {
  if (!headers) {
    return {};
  }
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return { ...headers };
}

function lambdaFunctionUrlRegion(url: URL): string | null {
  const match = url.hostname.match(LAMBDA_FUNCTION_URL_HOST_PATTERN);
  return match?.[1] ?? null;
}

function lambdaRequestHeaders(
  headers: HeadersInit | undefined,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headersToRecord(headers)).filter(
      ([name]) => !LAMBDA_MANAGED_HEADER_NAMES.has(name.toLowerCase()),
    ),
  );
}

export async function backendFetch(
  upstreamUrl: string,
  init: RequestInit = {},
): Promise<Response> {
  const url = new URL(upstreamUrl);
  const region = lambdaFunctionUrlRegion(url);

  if (region === null) {
    return fetch(upstreamUrl, init);
  }

  const signer = new SignatureV4({
    credentials: defaultProvider(),
    region,
    service: 'lambda',
    sha256: Sha256,
  });
  const signedRequest = await signer.sign(
    new HttpRequest({
      protocol: url.protocol,
      hostname: url.hostname,
      method: init.method ?? 'GET',
      path: `${url.pathname}${url.search}`,
      headers: { host: url.hostname, ...lambdaRequestHeaders(init.headers) },
      body: init.body,
    }),
  );

  return fetch(upstreamUrl, {
    ...init,
    headers: signedRequest.headers,
  });
}
