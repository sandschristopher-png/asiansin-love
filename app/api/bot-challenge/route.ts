import { NextResponse } from 'next/server';
import { clientIp, issueBotChallenge } from '@/lib/turnstile';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const challenge = issueBotChallenge(clientIp(req.headers));
  return NextResponse.json(challenge, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
