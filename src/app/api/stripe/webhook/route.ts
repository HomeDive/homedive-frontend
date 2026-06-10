import { backendFetch } from '@/lib/backendProxy';
import { logger } from '@/lib/logger';

const STRIPE_WEBHOOK_BACKEND_PATH = '/stripe/webhook';

export async function POST(req: Request) {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('Stripe webhook API route missing API_BASE_URL');
    return new Response(JSON.stringify({ error: 'API_BASE_URL is not set' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  try {
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}${STRIPE_WEBHOOK_BACKEND_PATH}`;
    const body = await req.text();
    const stripeSignature = req.headers.get('stripe-signature');

    const response = await backendFetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'content-type': req.headers.get('content-type') ?? 'application/json',
        ...(stripeSignature ? { 'stripe-signature': stripeSignature } : {}),
      },
      body,
      cache: 'no-store',
    });

    const text = await response.text();
    return new Response(text, {
      status: response.status,
      headers: {
        'content-type':
          response.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (error) {
    logger.error('Stripe webhook API proxy failed', error);
    return new Response(
      JSON.stringify({ error: 'Stripe webhook proxy failed' }),
      {
        status: 500,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
}
