import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb, encrypt, decrypt, hashPassword, verifyPassword } from '../db';
import { getSecret } from '../secrets';

const router = Router();
const JWT_SECRET = getSecret('JWT_SECRET');
const INTERNAL_ENC_PASSWORD = getSecret('ENC_PASSWORD');

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    (req as any).user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

router.get('/status', (_req: Request, res: Response) => {
  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('password_hash') as any;
  res.json({ initialized: !!row });
});

router.post('/setup', (req: Request, res: Response) => {
  const { password, apiKey } = req.body;
  if (!password || !apiKey) return res.status(400).json({ error: 'Password and API key required' });

  const db = getDb();
  const existing = db.prepare('SELECT value FROM settings WHERE key = ?').get('password_hash');
  if (existing) return res.status(400).json({ error: 'Already initialized. Use /api/auth/update-key to change.' });

  const passwordHash = hashPassword(password);
  const encryptedKey = encrypt(apiKey, INTERNAL_ENC_PASSWORD);

  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('password_hash', passwordHash);
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('api_key', encryptedKey);

  const tempToken = jwt.sign({ role: 'pending', purpose: 'set-nickname' }, JWT_SECRET, { expiresIn: '10m' });
  res.json({ needNickname: true, tempToken });
});

router.post('/login', (req: Request, res: Response) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: 'Password required' });

  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('password_hash') as any;
  if (!row) return res.status(400).json({ error: 'Not initialized. Use /api/auth/setup first.' });

  if (!verifyPassword(password, row.value)) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  const tempToken = jwt.sign({ role: 'pending', purpose: 'set-nickname' }, JWT_SECRET, { expiresIn: '10m' });
  res.json({ needNickname: true, tempToken });
});

router.post('/set-nickname', (req: Request, res: Response) => {
  const { nickname, tempToken } = req.body;
  if (!nickname || !nickname.trim()) return res.status(400).json({ error: 'Nickname required' });
  if (!tempToken) return res.status(401).json({ error: 'Missing temp token' });

  try {
    const decoded = jwt.verify(tempToken, JWT_SECRET) as any;
    if (decoded.purpose !== 'set-nickname') return res.status(401).json({ error: 'Invalid temp token' });
  } catch {
    return res.status(401).json({ error: 'Expired or invalid temp token. Please log in again.' });
  }

  const token = jwt.sign({ role: 'admin', nickname: nickname.trim() }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, nickname: nickname.trim() });
});

router.post('/update-key', authMiddleware, (req: Request, res: Response) => {
  const { apiKey } = req.body;
  if (!apiKey) return res.status(400).json({ error: 'API key required' });

  const db = getDb();
  const encryptedKey = encrypt(apiKey, INTERNAL_ENC_PASSWORD);
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('api_key', encryptedKey);
  res.json({ success: true });
});

export function getApiKey(): string | null {
  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('api_key') as any;
  if (!row) return null;
  try {
    return decrypt(row.value, INTERNAL_ENC_PASSWORD);
  } catch {
    return null;
  }
}

export { JWT_SECRET };
export default router;
