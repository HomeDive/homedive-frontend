import { NextResponse } from 'next/server';

import {
  ANONYMOUS_GUEST_ID_HEADER,
  LOGIN_REQUIRED_HEADER,
  SEARCH_LIMIT_HEADER,
  SEARCH_REMAINING_HEADER,
  SEARCH_TIER_HEADER,
  TIER_A_GUEST_COOKIE_NAME,
} from '@/lib/tierA';

const FORWARDED_REQUEST_HEADER_NAMES = [
  'x-forwarded-for',
  'user-agent',
  'accept-language',
];

const FORWARDED_RESPONSE_HEADER_NAMES = [
  SEARCH_TIER_HEADER,
  SEARCH_LIMIT_HEADER,
  SEARCH_REMAINING_HEADER,
  LOGIN_REQUIRED_HEADER,
];

const TIER_A_GUEST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

type TierAUpstreamContext = {
  upstreamHeaders: Record<string, string>;
  issuedGuestId: string | null;
};

function parseCookieHeader(request: Request): Record<string, string> {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) {
    return {};
  }

  return cookieHeader.split(';').reduce<Record<string, string>>((acc, part) => {
    const [rawName, ...rawValueParts] = part.split('=');
    const name = rawName?.trim();
    if (!name) {
      return acc;
    }

    acc[name] = rawValueParts.join('=').trim();
    return acc;
  }, {});
}

function getExistingTierAGuestId(request: Request): string | null {
  const cookies = parseCookieHeader(request);
  const guestId = cookies[TIER_A_GUEST_COOKIE_NAME];
  return guestId?.trim() ? guestId : null;
}

export function buildTierAUpstreamContext(
  request: Request,
  options: { issueGuestCookie?: boolean } = {},
): TierAUpstreamContext {
  const upstreamHeaders: Record<string, string> = {};

  FORWARDED_REQUEST_HEADER_NAMES.forEach((headerName) => {
    const headerValue = request.headers.get(headerName);
    if (headerValue) {
      upstreamHeaders[headerName] = headerValue;
    }
  });

  const existingGuestId = getExistingTierAGuestId(request);
  if (existingGuestId) {
    upstreamHeaders[ANONYMOUS_GUEST_ID_HEADER] = existingGuestId;
    return {
      upstreamHeaders,
      issuedGuestId: null,
    };
  }

  if (options.issueGuestCookie !== true) {
    return {
      upstreamHeaders,
      issuedGuestId: null,
    };
  }

  const issuedGuestId = crypto.randomUUID();
  upstreamHeaders[ANONYMOUS_GUEST_ID_HEADER] = issuedGuestId;
  return {
    upstreamHeaders,
    issuedGuestId,
  };
}

export function buildTierAProxyResponse(
  body: BodyInit | null,
  options: {
    status: number;
    upstreamHeaders: Headers;
    defaultContentType: string;
    issuedGuestId?: string | null;
  },
): NextResponse {
  const responseHeaders = new Headers({
    'content-type':
      options.upstreamHeaders.get('content-type') ?? options.defaultContentType,
  });

  FORWARDED_RESPONSE_HEADER_NAMES.forEach((headerName) => {
    const headerValue = options.upstreamHeaders.get(headerName);
    if (headerValue) {
      responseHeaders.set(headerName, headerValue);
    }
  });

  const response = new NextResponse(body, {
    status: options.status,
    headers: responseHeaders,
  });

  if (options.issuedGuestId) {
    response.cookies.set(TIER_A_GUEST_COOKIE_NAME, options.issuedGuestId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: TIER_A_GUEST_COOKIE_MAX_AGE_SECONDS,
    });
  }

  return response;
}
