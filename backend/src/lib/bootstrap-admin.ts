import * as argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';
import { ARGON2_OPTS } from '../services/auth.service';

/**
 * Creates the starting administrator from ADMIN_EMAIL and ADMIN_PASSWORD.
 *
 * A fresh deployment otherwise has no way in: the one-time /auth/admin-signup
 * needs someone to visit it with the setup key, and the seed script needs a
 * shell the host may not offer. This runs at boot instead.
 *
 * It does nothing at all once an administrator exists, so it cannot be used to
 * reset a password or to add a second admin — the deployment's own Settings
 * page does that, with an audit trail. An existing non-admin account with that
 * address is promoted rather than overwritten; its password is never touched.
 */
export async function bootstrapAdmin(
  prisma: PrismaClient,
  env: { ADMIN_EMAIL: string; ADMIN_PASSWORD: string },
) {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;

  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (!email.includes('@')) {
    console.warn('ADMIN_EMAIL is not an email address; no administrator was created.');
    return;
  }
  if (ADMIN_PASSWORD.length < 8) {
    console.warn('ADMIN_PASSWORD is shorter than 8 characters; no administrator was created.');
    return;
  }

  const admins = await prisma.user.count({ where: { role: 'ADMIN' } });
  if (admins > 0) return;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
    console.log(`Promoted ${email} to administrator.`);
    return;
  }

  await prisma.user.create({
    data: {
      email,
      firstName: 'Admin',
      lastName: 'User',
      passwordHash: await argon2.hash(ADMIN_PASSWORD, ARGON2_OPTS),
      role: 'ADMIN',
      // Nobody can read this mailbox to click a link, and an admin who cannot
      // sign in is no use.
      emailVerifiedAt: new Date(),
    },
  });
  console.log(`Created the starting administrator ${email}. Change its password after signing in.`);
}
