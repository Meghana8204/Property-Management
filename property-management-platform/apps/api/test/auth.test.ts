import {
  beforeEach,
  describe,
  it,
  expect
} from 'vitest';

import request from 'supertest';

import type {
  AccountStore,
  SessionStore,
  Account,
  Session,
  Challenge,
  Purpose,
  Mailer
} from '../src/modules/auth/contracts.js';

import {
  AuthService,
  MAX_ROTATIONS
} from '../src/modules/auth/service.js';

import {
  TokenCodec,
  digest
} from '../src/modules/auth/crypto.js';

import { createApp } from '../src/app.js';

import type {
  Config
} from '../src/config/config.js';

// =================================================
// MOCK ACCOUNT DATABASE
// =================================================

class Accounts implements AccountStore {

  rows = new Map<
    string,
    Account & {
      verify?: Challenge;
      reset?: Challenge;
      registrationProofHash?: string;
    }
  >();

  async findByEmail(email: string) {

    return [...this.rows.values()].find(
      account => account.email === email
    ) ?? null;

  }

  async findById(id: string) {

    return this.rows.get(id) ?? null;

  }

  async create(
    email: string,
    passwordHash: string,
    verification: Challenge,
    registrationProofHash: string
  ) {

    if (await this.findByEmail(email)) {
      return null;
    }

    const account = {

      id: crypto.randomUUID(),

      email,

      passwordHash,

      verified: false,

      disabled: false,

      credentialVersion: 0,

      verify: verification,

      registrationProofHash

    };

    this.rows.set(account.id, account);

    return account;

  }

  async setChallenge(
    id: string,
    purpose: Purpose,
    challenge: Challenge
  ) {

    const account = this.rows.get(id);

    if (
      !account ||
      account.disabled ||
      account.verified !== (purpose === 'reset')
    ) {
      return false;
    }

    account[purpose] = challenge;

    return true;

  }

  async findByVerificationHash(
    hash: string,
    now: Date
  ) {

    return [...this.rows.values()].find(

      account =>
        !account.disabled &&
        !account.verified &&
        account.verify?.hash === hash &&
        account.verify.expiresAt > now

    ) ?? null;

  }

  async consumeVerification(
    hash: string,
    now: Date,
    proof:
      | { registrationProofHash: string }
      | { passwordHash: string }
  ) {

    const account =
      await this.findByVerificationHash(
        hash,
        now
      );

    if (!account) {
      return false;
    }

    const matches =
      'registrationProofHash' in proof

        ? account.registrationProofHash ===
          proof.registrationProofHash

        : account.passwordHash ===
          proof.passwordHash;

    if (!matches) {
      return false;
    }

    account.verified = true;

    delete account.verify;

    delete account.registrationProofHash;

    return true;

  }

  async consumeReset(
    hash: string,
    now: Date,
    passwordHash: string
  ) {

    const account = [...this.rows.values()].find(

      account =>
        !account.disabled &&
        account.verified &&
        account.reset?.hash === hash &&
        account.reset.expiresAt > now

    );

    if (!account) {
      return false;
    }

    account.passwordHash = passwordHash;

    account.credentialVersion++;

    delete account.reset;

    return true;

  }

}

// =================================================
// MOCK SESSION DATABASE
// =================================================

class Sessions implements SessionStore {

  rows = new Map<string, Session>();

  async create(session: Session) {

    this.rows.set(
      session.id,
      session
    );

  }

  async get(id: string) {

    return this.rows.get(id) ?? null;

  }

  async rotate(
    id: string,
    currentHash: string,
    nextHash: string,
    now: Date
  ) {

    const session = this.rows.get(id);

    if (

      !session ||

      session.revokedAt ||

      session.expiresAt <= now ||

      session.currentHash !== currentHash ||

      session.rotations >= MAX_ROTATIONS

    ) {
      return null;
    }

    session.previousHashes.push(currentHash);

    session.currentHash = nextHash;

    session.rotations++;

    return session;

  }

  async revoke(
    id: string,
    now: Date
  ) {

    const session = this.rows.get(id);

    if (
      session &&
      !session.revokedAt
    ) {

      session.revokedAt = now;

    }

  }

}

// =================================================
// TEST CONFIGURATION
// =================================================

const config: Config = {

  NODE_ENV: 'test',

  PORT: 5000,

  MONGODB_URI: 'mongodb://localhost/gpmp',

  WEB_ORIGIN: 'http://localhost:5173',

  PUBLIC_WEB_URL: 'http://localhost:5173',

  JWT_SECRET:
    'test-secret-not-for-production-0000000000000000000',

  JWT_ISSUER: 'gpmp',

  JWT_AUDIENCE: 'web',

  SMTP_HOST: 'localhost',

  SMTP_PORT: 1025,

  SMTP_SECURE: 'false',

  MAIL_FROM: 'test@example.com',

  TRUST_PROXY_HOPS: 0

};

// =================================================
// TEST VARIABLES
// =================================================

const root = '/api/v1/auth';

const email = 'tenant@example.com';

const password = 'Long private phrase 123!';

const nextPassword = 'Another long private phrase!';

let accounts: Accounts;

let sessions: Sessions;

let mail: {
  email: string;
  purpose: Purpose;
  token: string;
}[];

let app: ReturnType<typeof createApp>;

let clock: Date;

// =================================================
// RESET TEST ENVIRONMENT BEFORE EVERY TEST
// =================================================

beforeEach(() => {

  accounts = new Accounts();

  sessions = new Sessions();

  mail = [];

  clock = new Date();

  const mailer: Mailer = {

    async send(email, purpose, token) {

      mail.push({
        email,
        purpose,
        token
      });

    }

  };

  const authService = new AuthService(

    accounts,

    sessions,

    mailer,

    new TokenCodec({

      secret: config.JWT_SECRET,

      issuer: config.JWT_ISSUER,

      audience: config.JWT_AUDIENCE

    }),

    () => clock

  );

  app = createApp(
    config,
    authService
  );

});

// =================================================
// HELPER FUNCTIONS
// =================================================

const post = (
  path: string,
  body: object = {}
) =>

  request(app)

    .post(root + path)

    .set('Origin', config.WEB_ORIGIN)

    .send(body);


const cookie = (
  response: request.Response
) =>

  String(
    response.headers['set-cookie']?.[0]
  ).split(';')[0]!;

// Register, verify and login a test account

async function enrolled() {

  await post('/register', {

    email,

    password,

    confirmPassword: password

  }).expect(202);

  const token = mail[0]!.token;

  await post('/verify-email', {

    token,

    password

  }).expect(200);

  return post('/login', {

    email,

    password

  }).expect(200);

}

// =================================================
// AUTHENTICATION MODULE TESTS
// =================================================

describe('Module 01 - Authentication API', () => {

  // ------------------------------------------------
  // TEST 1: Health endpoints and error responses
  // ------------------------------------------------

  it(
    'exposes health endpoints and standard error envelope',
    async () => {

      await request(app)
        .get('/health/live')
        .expect(200);

      const response = await request(app)
        .get('/nope')
        .expect(404);

      expect(
        response.body.meta.requestId
      ).toBeTruthy();

    }
  );

  // ------------------------------------------------
  // TEST 2: Registration, verification and login
  // ------------------------------------------------

  it(
    'registers unprivileged account, verifies email once, then logs in and reads profile',
    async () => {

      await post('/register', {

        email: 'Tenant@example.com',

        password,

        confirmPassword: password

      }).expect(202);

      expect(mail[0]?.email).toBe(email);

      expect(accounts.rows.size).toBe(1);

      // Login should fail before verification

      await post('/login', {

        email,

        password

      }).expect(401);

      const token = mail[0]!.token;

      await post('/verify-email', {

        token,

        password

      }).expect(200);

      // Verification token must be single-use

      await post('/verify-email', {

        token,

        password

      }).expect(400);

      const response = await post('/login', {

        email,

        password

      }).expect(200);

      expect(
        response.body.data.refreshToken
      ).toBeUndefined();

      expect(
        response.body.data.account.role
      ).toBeUndefined();

      expect(
        String(response.headers['set-cookie'])
      ).toContain('HttpOnly');

      expect(
        String(response.headers['set-cookie'])
      ).toContain('SameSite=Strict');

      const me = await request(app)

        .get(root + '/me')

        .set(
          'Authorization',
          'Bearer ' + response.body.data.accessToken
        )

        .expect(200);

      expect(
        me.body.data.email
      ).toBe(email);

      expect(
        me.body.data.passwordHash
      ).toBeUndefined();

    }
  );

  // ------------------------------------------------
  // TEST 3: Prevent self-assigned roles
  // ------------------------------------------------

  it(
    'rejects unknown fields including self-assigned role',
    async () => {

      await post('/register', {

        email,

        password,

        confirmPassword: password,

        role: 'Super Admin'

      }).expect(422);

      expect(accounts.rows.size).toBe(0);

    }
  );

  // ------------------------------------------------
  // TEST 4: Duplicate registration protection
  // ------------------------------------------------

  it(
    'does not expose whether an account exists through response content',
    async () => {

      const first = await post('/register', {

        email,

        password,

        confirmPassword: password

      }).expect(202);

      const second = await post('/register', {

        email,

        password,

        confirmPassword: password

      }).expect(202);

      expect(first.body.data)
        .toEqual(second.body.data);

      expect(mail.length).toBe(1);

    }
  );

  // ------------------------------------------------
  // TEST 5: Mismatched passwords
  // NEW TEST
  // ------------------------------------------------

  it(
    'rejects registration with mismatched confirmation',
    async () => {

      await post('/register', {

        email,

        password,

        confirmPassword: nextPassword

      }).expect(422);

      expect(accounts.rows.size).toBe(0);

      expect(mail.length).toBe(0);

    }
  );

  // ------------------------------------------------
  // TEST 6: Secure registration verification
  // NEW TEST
  // ------------------------------------------------

  it(
    'requires original registration proof or original password and never changes password on verification',
    async () => {

      const registration =
        await post('/register', {

          email,

          password,

          confirmPassword: password

        }).expect(202);

      const token = mail[0]!.token;

      // Reject verification without proof

      await post('/verify-email', {

        token

      }).expect(400);

      // Reject incorrect registration password

      await post('/verify-email', {

        token,

        password: nextPassword

      }).expect(400);

      const before = (
        await accounts.findByEmail(email)
      )!.passwordHash;

      // Verify using original browser cookie

      await post('/verify-email', {

        token

      })

        .set(
          'Cookie',
          cookie(registration)
        )

        .expect(200);

      const verifiedAccount =
        await accounts.findByEmail(email);

      expect(
        verifiedAccount?.verified
      ).toBe(true);

      expect(
        verifiedAccount?.passwordHash
      ).toBe(before);

      // Prevent verification token reuse

      await post('/verify-email', {

        token

      })

        .set(
          'Cookie',
          cookie(registration)
        )

        .expect(400);

      // Login with original password

      await post('/login', {

        email,

        password

      }).expect(200);

    }
  );

  // ------------------------------------------------
  // TEST 7: Invalid login
  // ------------------------------------------------

  it(
    'denies wrong password and unknown account',
    async () => {

      await enrolled();

      await post('/login', {

        email,

        password: 'wrong'

      }).expect(401);

      await post('/login', {

        email: 'unknown@example.com',

        password: 'wrong'

      }).expect(401);

    }
  );

  // ------------------------------------------------
  // TEST 8: Refresh token rotation and replay
  // ------------------------------------------------

  it(
    'rotates refresh token; previous token replay revokes family and access',
    async () => {

      const login = await enrolled();

      const first = cookie(login);

      const response = await post('/refresh')

        .set('Cookie', first)

        .expect(200);

      const second = cookie(response);

      expect(second).not.toBe(first);

      expect(
        sessions.rows.values().next().value!.currentHash
      ).toBe(
        digest(second.split('.')[1]!)
      );

      await post('/refresh')

        .set('Cookie', first)

        .expect(401);

      await post('/refresh')

        .set('Cookie', second)

        .expect(401);

      await request(app)

        .get(root + '/me')

        .set(
          'Authorization',
          'Bearer ' + response.body.data.accessToken
        )

        .expect(401);

    }
  );

  // ------------------------------------------------
  // TEST 9: Guessed refresh secret
  // ------------------------------------------------

  it(
    'does not revoke family when a guessed refresh secret is supplied',
    async () => {

      const login = await enrolled();

      const first = cookie(login);

      await post('/refresh')

        .set(
          'Cookie',
          first.split('.')[0] +
          '.' +
          'A'.repeat(43)
        )

        .expect(401);

      await post('/refresh')

        .set('Cookie', first)

        .expect(200);

    }
  );

  // ------------------------------------------------
  // TEST 10: Logout
  // ------------------------------------------------

  it(
    'revokes sessions on logout',
    async () => {

      const login = await enrolled();

      await post('/logout')

        .set('Cookie', cookie(login))

        .expect(200);

      await post('/refresh')

        .set('Cookie', cookie(login))

        .expect(401);

      await request(app)

        .get(root + '/me')

        .set(
          'Authorization',
          'Bearer ' + login.body.data.accessToken
        )

        .expect(401);

    }
  );

  // ------------------------------------------------
  // TEST 11: Password reset and session invalidation
  // ------------------------------------------------

  it(
    'password reset is one-time and invalidates previous access and refresh',
    async () => {

      const login = await enrolled();

      await post('/forgot-password', {

        email

      }).expect(202);

      const token = mail.at(-1)!.token;

      await post('/reset-password', {

        token,

        password: nextPassword

      }).expect(200);

      // Reset token cannot be reused

      await post('/reset-password', {

        token,

        password

      }).expect(400);

      // Old password must fail

      await post('/login', {

        email,

        password

      }).expect(401);

      // New password must work

      await post('/login', {

        email,

        password: nextPassword

      }).expect(200);

      // Previously issued sessions must fail

      await post('/refresh')

        .set('Cookie', cookie(login))

        .expect(401);

      await request(app)

        .get(root + '/me')

        .set(
          'Authorization',
          'Bearer ' + login.body.data.accessToken
        )

        .expect(401);

    }
  );

  // ------------------------------------------------
  // TEST 12: Verification and session expiry
  // ------------------------------------------------

  it(
    'expires email challenges and sessions',
    async () => {

      await post('/register', {

        email,

        password,

        confirmPassword: password

      }).expect(202);

      // Simulate 25 hours passing

      clock = new Date(

        clock.getTime() +
        25 * 60 * 60 * 1000

      );

      await post('/verify-email', {

        token: mail[0]!.token,

        password

      }).expect(400);

      // Request a fresh verification token

      await post('/resend-verification', {

        email

      }).expect(202);

      await post('/verify-email', {

        token: mail.at(-1)!.token,

        password

      }).expect(200);

      const login = await post('/login', {

        email,

        password

      }).expect(200);

      // Simulate eight days passing

      clock = new Date(

        clock.getTime() +
        8 * 24 * 60 * 60 * 1000

      );

      await post('/refresh')

        .set('Cookie', cookie(login))

        .expect(401);

    }
  );

  // ------------------------------------------------
  // TEST 13: Disabled account protection
  // ------------------------------------------------

  it(
    'denies disabled account sessions',
    async () => {

      const login = await enrolled();

      accounts.rows.values().next().value!
        .disabled = true;

      await post('/refresh')

        .set('Cookie', cookie(login))

        .expect(401);

      await request(app)

        .get(root + '/me')

        .set(
          'Authorization',
          'Bearer ' + login.body.data.accessToken
        )

        .expect(401);

    }
  );

  // ------------------------------------------------
  // TEST 14: Cross-origin request protection
  // ------------------------------------------------

  it(
    'blocks cross-origin cookie operations',
    async () => {

      const login = await enrolled();

      await request(app)

        .post(root + '/refresh')

        .set(
          'Origin',
          'https://bad.example'
        )

        .set(
          'Cookie',
          cookie(login)
        )

        .send({})

        .expect(403);

      await request(app)

        .post(root + '/logout')

        .set(
          'Origin',
          'https://bad.example'
        )

        .set(
          'Cookie',
          cookie(login)
        )

        .send({})

        .expect(403);

    }
  );

  // ------------------------------------------------
  // TEST 15: Invalid or missing access token
  // ------------------------------------------------

  it(
    'rejects tampered access token and missing bearer',
    async () => {

      const login = await enrolled();

      await request(app)

        .get(root + '/me')

        .expect(401);

      await request(app)

        .get(root + '/me')

        .set(

          'Authorization',

          'Bearer ' +
          login.body.data.accessToken +
          'x'

        )

        .expect(401);

    }
  );

  // ------------------------------------------------
  // TEST 16: Login rate limiting
  // ------------------------------------------------

  it(
    'throttles repeated login attempts',
    async () => {

      for (let i = 0; i < 15; i++) {

        await post('/login', {

          email,

          password: 'wrong'

        }).expect(401);

      }

      await post('/login', {

        email,

        password: 'wrong'

      }).expect(429);

    }
  );

});