import request from 'supertest';
import { API, auth, createVerifiedUser, getHarness } from '../support/harness';

const { app, container, email } = getHarness();

/**
 * The settings page offers three email switches and shows when the password was
 * last changed. Both used to be decoration — fixed toggles over Lorem Ipsum and
 * a hardcoded date — so these tests are about the data actually existing and
 * being obeyed.
 */
describe('notification preferences', () => {
  it('starts every email switch on, and reports when the password last changed', async () => {
    const user = await createVerifiedUser();

    const me = await request(app).get(`${API}/auth/me`).set(auth(user)).expect(200);

    expect(me.body.emailNotifications).toEqual({
      salary: true,
      splits: true,
      transfers: true,
    });
    // Never changed since signup, which the page says in words rather than
    // inventing a date.
    expect(me.body.passwordChangedAt).toBeNull();
  });

  it('remembers a switch that was turned off', async () => {
    const user = await createVerifiedUser();

    const patched = await request(app)
      .patch(`${API}/auth/me`)
      .set(auth(user))
      .send({ emailNotifications: { splits: false } })
      .expect(200);

    // The response is what the client stores, so it has to be the new state.
    expect(patched.body.emailNotifications).toEqual({
      salary: true,
      splits: false,
      transfers: true,
    });

    const me = await request(app).get(`${API}/auth/me`).set(auth(user)).expect(200);
    expect(me.body.emailNotifications.splits).toBe(false);
  });

  it('stops emailing a type whose switch is off, but still records it in-app', async () => {
    const user = await createVerifiedUser();

    await request(app)
      .patch(`${API}/auth/me`)
      .set(auth(user))
      .send({ emailNotifications: { splits: false } })
      .expect(200);

    email.reset();
    await container.notifications.notify({
      userId: user.id,
      type: 'split.finished',
      title: 'Split finished',
      body: 'Your salary has been split.',
      dedupeKey: `split.finished:${user.id}:test`,
    });
    await container.notifications.drainEmails();

    expect(email.lastTo(user.email)).toBeUndefined();

    // Turning the email off must not hide the event from the app itself.
    const inApp = await request(app).get(`${API}/notifications`).set(auth(user)).expect(200);
    expect(inApp.body.some((n: { type: string }) => n.type === 'split.finished')).toBe(true);
  });

  it('keeps emailing a type whose switch is on', async () => {
    const user = await createVerifiedUser();

    await request(app)
      .patch(`${API}/auth/me`)
      .set(auth(user))
      .send({ emailNotifications: { splits: false } })
      .expect(200);

    email.reset();
    await container.notifications.notify({
      userId: user.id,
      type: 'transfer.successful',
      title: 'Transfer sent',
      body: 'We paid your landlord.',
      dedupeKey: `transfer.successful:${user.id}:test`,
    });
    await container.notifications.drainEmails();

    expect(email.lastTo(user.email)?.subject).toContain('Transfer sent');
  });

  it('sends security mail whatever the switches say', async () => {
    const user = await createVerifiedUser();

    await request(app)
      .patch(`${API}/auth/me`)
      .set(auth(user))
      .send({ emailNotifications: { salary: false, splits: false, transfers: false } })
      .expect(200);

    email.reset();
    await container.notifications.notify({
      userId: user.id,
      type: 'security.new_login',
      title: 'New sign-in to your account',
      body: 'Someone signed in from a new device.',
      dedupeKey: `security.new_login:${user.id}:test`,
    });
    await container.notifications.drainEmails();

    // A sign-in alert nobody can turn off is the whole point of it.
    expect(email.lastTo(user.email)?.subject).toContain('New sign-in');
  });
});

describe('password change date', () => {
  it('is set when the password is changed, and comes back from /auth/me', async () => {
    const user = await createVerifiedUser();
    const before = new Date();

    await request(app)
      .post(`${API}/auth/change-password`)
      .set(auth(user))
      .send({ currentPassword: user.password, newPassword: 'NewPassword123!' })
      .expect(200);

    const login = await request(app)
      .post(`${API}/auth/login`)
      .send({ email: user.email, password: 'NewPassword123!' })
      .expect(200);

    const me = await request(app)
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(me.body.passwordChangedAt).not.toBeNull();
    expect(new Date(me.body.passwordChangedAt).getTime()).toBeGreaterThanOrEqual(
      before.getTime() - 1000,
    );
  });

  it('is set when the password is reset by email too', async () => {
    const user = await createVerifiedUser();

    await request(app)
      .post(`${API}/auth/forgot-password`)
      .send({ email: user.email })
      .expect(200);

    // The reset token is only ever emailed; the database keeps a hash of it,
    // so the link in the message body is the only place to read it from.
    const mail = [...email.sent]
      .reverse()
      .find((m) => m.to === user.email && m.idempotencyKey.startsWith('reset:'));
    const token = mail?.text.match(/token=([^\s&]+)/)?.[1];
    expect(token).toBeTruthy();

    const password = 'ResetPassword123!';
    await request(app)
      .post(`${API}/auth/reset-password`)
      .send({ token, password, confirmPassword: password })
      .expect(200);

    const login = await request(app)
      .post(`${API}/auth/login`)
      .send({ email: user.email, password })
      .expect(200);

    const me = await request(app)
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(me.body.passwordChangedAt).not.toBeNull();
  });
});
