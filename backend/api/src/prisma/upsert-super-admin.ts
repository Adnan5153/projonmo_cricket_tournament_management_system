// =============================================================================
// PCL Super Admin Seed / Password Reset Script (Env-only — ZERO hardcoded secrets)
// Creates a SUPER_ADMIN if the email does not exist, or resets its password
// (and revokes all existing refresh tokens) if the account is already SUPER_ADMIN.
//
// Usage (PowerShell — never commit or paste real passwords in chat):
//   $env:SUPER_ADMIN_EMAIL="owner@example.com"
//   $env:SUPER_ADMIN_NAME="PCL Owner"
//   $env:SUPER_ADMIN_PASSWORD="<12+ char strong password>"
//   npm run prisma:upsert:super-admin
//   Remove-Item Env:SUPER_ADMIN_PASSWORD
// =============================================================================

import 'dotenv/config';
import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import { hashPassword } from '../common/auth/password.util';

async function main(): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const fullName = process.env.SUPER_ADMIN_NAME?.trim() || 'PCL Owner';
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set (check backend/api/.env).');
  }
  if (!email || !email.includes('@')) {
    throw new Error('SUPER_ADMIN_EMAIL must be a valid email address.');
  }
  if (fullName.length < 2) {
    throw new Error('SUPER_ADMIN_NAME must be at least 2 characters.');
  }
  if (!password || password.length < 12) {
    throw new Error('SUPER_ADMIN_PASSWORD must be at least 12 characters.');
  }

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true },
    });

    if (existing && existing.role !== UserRole.SUPER_ADMIN) {
      throw new Error(
        `Refusing to modify ${email}: existing role is ${existing.role}, not SUPER_ADMIN.`,
      );
    }

    const passwordHash = await hashPassword(password);

    await prisma.$transaction(async (tx) => {
      if (!existing) {
        const created = await tx.user.create({
          data: {
            email,
            fullName,
            passwordHash,
            role: UserRole.SUPER_ADMIN,
            status: UserStatus.ACTIVE,
          },
          select: { id: true, email: true, role: true },
        });
        await tx.auditEvent.create({
          data: {
            actorUserId: created.id,
            action: 'SUPER_ADMIN_BOOTSTRAPPED',
            entityType: 'User',
            entityId: created.id,
            afterJson: { email: created.email, role: created.role },
          },
        });
        console.log(`Created SUPER_ADMIN account: ${created.email} (id=${created.id}).`);
        return;
      }

      await tx.user.update({
        where: { id: existing.id },
        data: {
          fullName,
          passwordHash,
          status: UserStatus.ACTIVE,
        },
      });
      const revoked = await tx.refreshToken.updateMany({
        where: { userId: existing.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.auditEvent.create({
        data: {
          actorUserId: existing.id,
          action: 'SUPER_ADMIN_PASSWORD_RESET',
          entityType: 'User',
          entityId: existing.id,
          reason: 'Super Admin seed/reset script executed',
          afterJson: { email: existing.email, revokedSessions: revoked.count },
        },
      });
      console.log(
        `Updated SUPER_ADMIN account: ${existing.email} (revoked ${revoked.count} active session(s)).`,
      );
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Super Admin upsert failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
