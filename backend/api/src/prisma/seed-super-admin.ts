// =============================================================================
// PCL Safe Super Admin Bootstrap Script (Env-only — ZERO hardcoded credentials)
// Usage (PowerShell, never commit or paste passwords in chat):
//   $env:DATABASE_URL="postgresql://..."
//   $env:SUPER_ADMIN_EMAIL="owner@example.com"
//   $env:SUPER_ADMIN_NAME="PCL Owner"
//   $env:SUPER_ADMIN_PASSWORD="<12+ char strong password>"
//   npm run prisma:seed:super-admin
// =============================================================================

import 'dotenv/config';
import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import { hashPassword } from '../common/auth/password.util';

async function main(): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const fullName = process.env.SUPER_ADMIN_NAME?.trim();
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set.');
  }
  if (!email || !email.includes('@')) {
    throw new Error('SUPER_ADMIN_EMAIL must be a valid email address.');
  }
  if (!fullName || fullName.length < 2) {
    throw new Error('SUPER_ADMIN_NAME must be at least 2 characters.');
  }
  if (!password || password.length < 12) {
    throw new Error('SUPER_ADMIN_PASSWORD must be at least 12 characters.');
  }

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
    if (existing) {
      console.log(`Account already exists for ${email} (role=${existing.role}). No changes made.`);
      return;
    }

    const passwordHash = await hashPassword(password);
    await prisma.$transaction(async (tx) => {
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
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Super Admin bootstrap failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
