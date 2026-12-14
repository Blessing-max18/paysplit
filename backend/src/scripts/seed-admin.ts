import '../lib/bigint-json';
import { validateEnv } from '../config/env';
import { getPrisma, disconnectPrisma } from '../lib/prisma';
import * as argon2 from 'argon2';

validateEnv(process.env as Record<string, unknown>);

async function main() {
  const prisma = getPrisma();

  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error('Usage: npx tsx src/scripts/seed-admin.ts <email> <password>');
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role === 'ADMIN') {
      console.log(`${email} is already an admin.`);
    } else {
      await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
      console.log(`Promoted ${email} to admin.`);
    }
  } else {
    await prisma.user.create({
      data: {
        email,
        firstName: 'Admin',
        lastName: 'User',
        passwordHash: await argon2.hash(password),
        role: 'ADMIN',
        emailVerifiedAt: new Date(),
      },
    });
    console.log(`Created admin user ${email}.`);
  }

  await disconnectPrisma();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
