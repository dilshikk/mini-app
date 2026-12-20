import type { NextApiRequest, NextApiResponse } from 'next';

import { verifyInitData } from '@/lib/auth';

type Data = { ok: boolean } | { error: string };

export default function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const token = process.env.BOT_TOKEN;
  if (!token) return res.status(500).json({ error: 'BOT_TOKEN is not configured' });

  const hash = req.body?.hash;
  if (typeof hash !== 'string' || !hash) return res.status(400).json({ error: 'Missing required field hash' });

  return verifyInitData(hash, token)
    ? res.status(200).json({ ok: true })
    : res.status(403).json({ error: 'Invalid hash' });
}
