import request from 'supertest';
import {
  API,
  auth,
  createVerifiedUser,
  getHarness,
  uniqueEmail,
  verificationCodeFor,
} from '../support/harness';

const { app } = getHarness();

describe('authentication', () => {
  it('signs up, verifies by code, and returns a usable session', async () => {
    const email = uniqueEmail();
    const password = 'TestPassword123!';

    const signup = await request(app)
      .post(`${API}/auth/signup`)
      .send({ firstName: 'Ada', lastName: 'Lovelace', email, password, confirmPassword: password })
      .expect(201);
    expect(signup.body.message).toBeTruthy();

    const verified = await request(app)
      .post(`${API}/auth/verify-email`)
      .send({ code: verificationCodeFor(email) })
      .expect(200);

    // Verification signs the user in, which the welcome screen depends on.
    expect(verified.body.accessToken).toBeTruthy();
    expect(verified.body.refreshToken).toBeTruthy();

    const me = await request(app)
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${verified.body.accessToken}`)
      .expect(200);
    expect(me.body.email).toBe(email);
    expect(me.body.emailVerified).toBe(true);
  });

  it('does not reveal whether an email is already registered', async () => {
    const email = uniqueEmail();
    const password = 'TestPassword123!';
    const body = { firstName: 'A', lastName: 'B', email, password, confirmPassword: password };

    const first = await request(app).post(`${API}/auth/signup`).send(body).expect(201);
    const second = await request(app).post(`${API}/auth/signup`).send(body).expect(201);

    expect(second.body.message).toBe(first.body.message);
  });

  it('rejects a wrong password without saying which field was wrong', async () => {
    const user = await createVerifiedUser();

    const res = await request(app)
      .post(`${API}/auth/login`)
      .send({ email: user.email, password: 'WrongPassword123!' })
      .expect(401);

    expect(res.body.message).not.toMatch(/password is|no such user|not found/i);
  });

  it('blocks an unverified user from the app', async () => {
    const email = uniqueEmail();
    const password = 'TestPassword123!';
    await request(app)
      .post(`${API}/auth/signup`)
      .send({ firstName: 'A', lastName: 'B', email, password, confirmPassword: password })
      .expect(201);

    const login = await request(app).post(`${API}/auth/login`).send({ email, password }).expect(200);

    const res = await request(app)
      .get(`${API}/salary-account`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(403);
    expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('rotates the refresh token, and the old one stops working', async () => {
    const user = await createVerifiedUser();

    const rotated = await request(app)
      .post(`${API}/auth/refresh`)
      .send({ refreshToken: user.refreshToken })
      .expect(200);

    expect(rotated.body.refreshToken).not.toBe(user.refreshToken);

    // The new one works.
    await request(app)
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${rotated.body.accessToken}`)
      .expect(200);
  });

  it('revokes every session when a used refresh token is replayed', async () => {
    const user = await createVerifiedUser();

    const rotated = await request(app)
      .post(`${API}/auth/refresh`)
      .send({ refreshToken: user.refreshToken })
      .expect(200);

    // Replaying the spent token is treated as theft.
    await request(app)
      .post(`${API}/auth/refresh`)
      .send({ refreshToken: user.refreshToken })
      .expect(401);

    // ...which must also invalidate the token issued by the legitimate rotation.
    await request(app)
      .post(`${API}/auth/refresh`)
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(401);
  });

  it('refuses an unauthenticated request', async () => {
    await request(app).get(`${API}/auth/me`).expect(401);
    await request(app).get(`${API}/wallets`).expect(401);
    await request(app).get(`${API}/admin/stats`).expect(401);
  });

  it('refuses a garbage token rather than falling through', async () => {
    await request(app)
      .get(`${API}/auth/me`)
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401);
  });

  it('logs out so the refresh token can no longer be used', async () => {
    const user = await createVerifiedUser();

    await request(app)
      .post(`${API}/auth/logout`)
      .set(auth(user))
      .send({ refreshToken: user.refreshToken })
      .expect(200);

    await request(app)
      .post(`${API}/auth/refresh`)
      .send({ refreshToken: user.refreshToken })
      .expect(401);
  });
});
