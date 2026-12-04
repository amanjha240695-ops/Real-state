const INVITES_STORAGE_KEY = 'platform_role_invites_v1';

const readInvites = () => {
  try {
    return JSON.parse(localStorage.getItem(INVITES_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
};

const writeInvites = (map) => {
  localStorage.setItem(INVITES_STORAGE_KEY, JSON.stringify(map));
};

// Generate a single-use, time-limited invite URL
export const createRoleInviteLink = ({
  targetRole,
  invitedById = '',
  invitedByName = 'Platform Admin',
  hostId = '',
  commissionRate = 1,
  expiresInMinutes = 30,
}) => {
  const token = `INV-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;

  const now = Date.now();
  const expiresAt = now + Number(expiresInMinutes || 30) * 60 * 1000;

  const payload = {
    token,
    targetRole: String(targetRole || 'BUYER').toUpperCase(),
    invitedById,
    invitedByName,
    hostId,
    commissionRate: Number(commissionRate) || 1,
    createdAt: now,
    expiresAt,
    used: false,
    usedByEmail: '',
  };

  const all = readInvites();
  all[token] = payload;
  writeInvites(all);

  // Encode compact fallback payload in URL so link works even across tabs/browsers
  const encoded = btoa(
    JSON.stringify({
      r: payload.targetRole,
      h: payload.hostId,
      c: payload.commissionRate,
      e: payload.expiresAt,
      b: payload.invitedByName,
    })
  );

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    ...payload,
    url: `${origin}/register?invite=${encodeURIComponent(token)}&meta=${encodeURIComponent(encoded)}`,
  };
};

export const validateRoleInviteToken = (token, metaParam = '') => {
  if (!token) return { valid: false, reason: 'Missing invite token.' };

  const all = readInvites();
  let record = all[token];

  if (!record && metaParam) {
    try {
      const parsed = JSON.parse(atob(metaParam));
      record = {
        token,
        targetRole: parsed.r || 'AGENT',
        hostId: parsed.h || '',
        commissionRate: Number(parsed.c) || 1,
        expiresAt: Number(parsed.e) || 0,
        invitedByName: parsed.b || 'Verified Host / Admin',
        used: false,
      };
    } catch {
      return { valid: false, reason: 'Invalid invite link format.' };
    }
  }

  if (!record) {
    return { valid: false, reason: 'This invite link is invalid or does not exist.' };
  }

  if (record.used) {
    return {
      valid: false,
      reason: 'This one-time invite link has already been used and is no longer valid.',
    };
  }

  if (Date.now() > Number(record.expiresAt)) {
    return {
      valid: false,
      reason: 'This invite link has expired. Please request a fresh invite link.',
    };
  }

  return { valid: true, invite: record };
};

export const consumeRoleInviteToken = (token, usedByEmail = '') => {
  if (!token) return;
  const all = readInvites();
  all[token] = {
    ...(all[token] || { token }),
    used: true,
    usedAt: Date.now(),
    usedByEmail,
  };
  writeInvites(all);
};