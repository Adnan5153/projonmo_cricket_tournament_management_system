import {
  generateOpaqueToken,
  hashPassword,
  hashRefreshToken,
  verifyPassword,
} from './password.util';

describe('password.util', () => {
  it('hashes with argon2id and verifies matching password only', async () => {
    const hash = await hashPassword('StrongCricketPass!2026');
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(verifyPassword(hash, 'StrongCricketPass!2026')).resolves.toBe(true);
    await expect(verifyPassword(hash, 'WrongPassword')).resolves.toBe(false);
    await expect(verifyPassword('corrupted-hash', 'StrongCricketPass!2026')).resolves.toBe(false);
  });

  it('generates unique opaque tokens and hashes them deterministically with SHA-256', () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(48);
    expect(hashRefreshToken(t1)).toBe(hashRefreshToken(t1));
    expect(hashRefreshToken(t1)).not.toBe(hashRefreshToken(t2));
    expect(hashRefreshToken(t1)).toHaveLength(64);
  });
});
