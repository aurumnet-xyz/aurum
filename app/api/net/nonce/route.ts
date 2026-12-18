import { connection } from 'next/server';
import { newNonce } from '@/lib/net-auth';
import { json } from '@/lib/net-http';

export async function GET() {
  await connection();
  return json({ nonce: await newNonce() });
}
