import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { appendAuditEvent, db } from './db.ts';

const SESSION_SIGNING_SECRET =
  process.env.ATHEER_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface SessionPayload {
  sub: 'OWNER';
  iat: number;
  exp: number;
  jti: string;
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function constantTimeMatch(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function getAuthBootstrapStatus(): {
  hasEnvPasscode: boolean;
  isClaimed: boolean;
} {
  const envPass = (process.env.ATHEER_OWNER_PASSCODE || '').trim();
  const row = db.prepare('SELECT id FROM owner_auth LIMIT 1').get();
  return {
    hasEnvPasscode: envPass.length > 0,
    isClaimed: Boolean(row),
  };
}

export function claimOwnerPasscode(passcode: string): boolean {
  const { hasEnvPasscode, isClaimed } = getAuthBootstrapStatus();
  if (hasEnvPasscode || isClaimed) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = hashPasscode(passcode, salt);
  db.prepare(
    `INSERT INTO owner_auth (id, passcode_hash, salt, created_at) VALUES (?, ?, ?, ?)`
  ).run('owner', digest, salt, new Date().toISOString());

  appendAuditEvent({
    actor: 'OWNER',
    action: 'OWNER_AUTH_CLAIMED',
    entityType: 'IDENTITY',
    entityId: 'owner',
    environment: 'SYSTEM',
    correlationId: crypto.randomUUID(),
    result: 'SUCCESS',
    metadata: { method: 'scrypt' },
  });
  return true;
}

export function verifyOwnerPasscode(passcode: string): boolean {
  const envPass = (process.env.ATHEER_OWNER_PASSCODE || '').trim();
  if (envPass.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const row = db
    .prepare('SELECT passcode_hash, salt FROM owner_auth WHERE id = ?')
    .get('owner') as { passcode_hash: string; salt: string } | undefined;

  if (!row) return false;
  const candidate = hashPasscode(passcode, row.salt);
  return constantTimeMatch(candidate, row.passcode_hash);
}

export function issueSessionToken(): { token: string; expiresAt: string } {
  const now = Date.now();
  const payload: SessionPayload = {
    sub: 'OWNER',
    iat: now,
    exp: now + TOKEN_TTL_MS,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(payload.exp).toISOString(),
  };
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (payload.sub !== 'OWNER' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function requireOwnerAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Owner Bearer token required.',
    });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({
      error: 'INVALID_SESSION',
      message: 'Session token is invalid or expired.',
    });
    return;
  }
  next();
}
