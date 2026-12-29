// =============================================================================
// PCL Dev-Only Permissions Catalog Seed (Idempotent, ZERO real credentials)
// Run from `backend/api/`: npm run prisma:seed:permissions
// Requires DATABASE_URL set in environment.
// =============================================================================

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

export const PCL_PERMISSIONS: ReadonlyArray<{ key: string; description: string }> = [
  { key: 'tournament.edit', description: 'Edit assigned tournament metadata and rules' },
  { key: 'teams.manage', description: 'Create and edit teams in assigned tournaments' },
  { key: 'players.manage', description: 'Create and edit player profiles and rosters' },
  { key: 'groups.manage', description: 'Manage groups, stages, and team assignments' },
  { key: 'qualifications.manage', description: 'Manually select teams advancing to knockout stages' },
  { key: 'fixtures.manage', description: 'Create, edit, and reschedule fixtures' },
  { key: 'match.setup', description: 'Configure Playing XI, toss, openers, and start match' },
  { key: 'scoring.record', description: 'Record ball-by-ball deliveries and wickets' },
  { key: 'delivery.correct', description: 'Edit previous deliveries and trigger recalculation (audited)' },
  { key: 'score.manual_adjust', description: 'Apply manual score adjustments with reason (audited)' },
  { key: 'commentary.manage', description: 'Create, edit, and publish EN/BN commentary' },
  { key: 'broadcast.manage', description: 'Start and end live match broadcasts' },
  { key: 'match.finalize', description: 'Finalize match result and Player of the Match (audited)' },
  { key: 'announcements.manage', description: 'Publish tournament announcements' },
];

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set before running permissions seed.');
  }

  const prisma = new PrismaClient();
  try {
    for (const perm of PCL_PERMISSIONS) {
      await prisma.permission.upsert({
        where: { key: perm.key },
        update: { description: perm.description },
        create: perm,
      });
    }
    console.log(`Seeded ${PCL_PERMISSIONS.length} PCL permissions (idempotent).`);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Permission seed failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
