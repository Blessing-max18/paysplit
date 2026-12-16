import request from 'supertest';
import {
  API,
  auth,
  createAdmin,
  createVerifiedUser,
  getHarness,
  uniqueEmail,
} from '../support/harness';

const { app, container } = getHarness();

// Matches tests/support/env.ts.
const SETUP_KEY = 'local-setup-key';
const PASSWORD = 'TestPassword123!';

function signupAdmin(body: Record<string, unknown>) {
  return request(app).post(`${API}/auth/admin-signup`).send(body);
}

function adminPayload(email: string, setupKey = SETUP_KEY) {
  return {
    firstName: 'First', lastName: 'Admin', email,
    password: PASSWORD, confirmPassword: PASSWORD, setupKey,
  };
}

describe('administrator access', () => {
  it('creates the first administrator, already verified and able to sign in', async () => {
    const email = uniqueEmail('firstadmin');
    await signupAdmin(adminPayload(email)).expect(201);

    const login = await request(app)
      .post(`${API}/auth/login`)
      .send({ email, password: PASSWORD })
      .expect(200);

    const me = await request(app)
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(me.body.role).toBe('ADMIN');
    // No inbox to click through: the setup key is what was trusted.
    expect(me.body.emailVerified).toBe(true);

    // And the admin area actually answers them.
    await request(app)
      .get(`${API}/admin/stats`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
  });

  it('refuses a wrong setup key', async () => {
    const res = await signupAdmin(adminPayload(uniqueEmail('nope'), 'wrong-key')).expect(401);
    expect(res.body.message).toMatch(/setup key/i);
    expect(await container.prisma.user.count({ where: { role: 'ADMIN' } })).toBe(0);
  });

  it('refuses once an administrator already exists', async () => {
    await signupAdmin(adminPayload(uniqueEmail('first'))).expect(201);

    const res = await signupAdmin(adminPayload(uniqueEmail('second'))).expect(409);
    expect(res.body.message).toMatch(/already exists/i);
    expect(await container.prisma.user.count({ where: { role: 'ADMIN' } })).toBe(1);
  });

  it('refuses an email that is already registered', async () => {
    const existing = await createVerifiedUser();
    const res = await signupAdmin(adminPayload(existing.email)).expect(409);
    expect(res.body.message).toMatch(/already registered/i);
  });

  it('is disabled outright when no setup key is configured', async () => {
    const original = container.env.ADMIN_SETUP_KEY;
    container.env.ADMIN_SETUP_KEY = '';
    try {
      const res = await signupAdmin(adminPayload(uniqueEmail('disabled'))).expect(403);
      expect(res.body.message).toMatch(/disabled/i);
    } finally {
      container.env.ADMIN_SETUP_KEY = original;
    }
  });

  it('grants a verified user administrator access', async () => {
    const admin = await createAdmin();
    const colleague = await createVerifiedUser();

    await request(app)
      .post(`${API}/admin/admins`)
      .set(auth(admin))
      .send({ email: colleague.email })
      .expect(201);

    // The grant has to be real: they can reach the admin area now.
    const login = await request(app)
      .post(`${API}/auth/login`)
      .send({ email: colleague.email, password: colleague.password })
      .expect(200);
    await request(app)
      .get(`${API}/admin/stats`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    const list = await request(app).get(`${API}/admin/admins`).set(auth(admin)).expect(200);
    expect(list.body.map((a: { email: string }) => a.email).sort())
      .toEqual([admin.email, colleague.email].sort());
  });

  it('will not grant access to an unverified or unknown address', async () => {
    const admin = await createAdmin();

    const unknown = await request(app)
      .post(`${API}/admin/admins`)
      .set(auth(admin))
      .send({ email: uniqueEmail('ghost') })
      .expect(404);
    expect(unknown.body.message).toMatch(/signed up/i);

    const email = uniqueEmail('unverified');
    await request(app)
      .post(`${API}/auth/signup`)
      .send({ firstName: 'Un', lastName: 'Verified', email, password: PASSWORD, confirmPassword: PASSWORD })
      .expect(201);

    const unverified = await request(app)
      .post(`${API}/admin/admins`)
      .set(auth(admin))
      .send({ email })
      .expect(400);
    expect(unverified.body.message).toMatch(/verified/i);
  });

  it('refuses to leave the system without an administrator', async () => {
    const admin = await createAdmin();

    // The only one, and it is themselves: both guards apply.
    const res = await request(app)
      .delete(`${API}/admin/admins/${admin.id}`)
      .set(auth(admin))
      .expect(400);
    expect(res.body.message).toMatch(/your own/i);

    const colleague = await createVerifiedUser();
    await request(app)
      .post(`${API}/admin/admins`)
      .set(auth(admin))
      .send({ email: colleague.email })
      .expect(201);

    await request(app)
      .delete(`${API}/admin/admins/${colleague.id}`)
      .set(auth(admin))
      .expect(200);

    const after = await container.prisma.user.findUniqueOrThrow({ where: { id: colleague.id } });
    expect(after.role).toBe('USER');
  });

  it('keeps the admin endpoints closed to ordinary users', async () => {
    const user = await createVerifiedUser();
    await request(app).get(`${API}/admin/admins`).set(auth(user)).expect(403);
    await request(app)
      .post(`${API}/admin/admins`)
      .set(auth(user))
      .send({ email: user.email })
      .expect(403);
  });
});
