export async function GET() {
  return Response.json({
    status: 'ok',
    message: 'HomeDive API is running',
    timestamp: new Date().toISOString(),
  });
}
