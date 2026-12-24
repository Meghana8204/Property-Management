import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll
} from 'vitest';

import mongoose from 'mongoose';

import request from 'supertest';

import {
  MongoAccounts,
  MongoSessions,
  UserModel,
  SessionModel
} from '../src/modules/auth/mongo-store.js';

import {
  AuthService
} from '../src/modules/auth/service.js';

import {
  TokenCodec
} from '../src/modules/auth/crypto.js';

import {
  createApp
} from '../src/app.js';

import type {
  Config
} from '../src/config/config.js';

// =================================================
// MONGODB TEST CONNECTION
// =================================================

const uri = process.env.TEST_MONGODB_URI;

// Skip MongoDB integration tests when
// TEST_MONGODB_URI is not configured.

describe.skipIf(!uri)(
  'MongoDB-backed authentication integration',
  () => {

    // =================================================
    // TEST CONFIGURATION
    // =================================================

    const config: Config = {

      NODE_ENV: 'test',

      PORT: 5000,

      MONGODB_URI: uri ?? '',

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
    // ISOLATED TEST DATABASE
    // =================================================

    const dbName =
      'gpmp_auth_test_' +
      crypto.randomUUID().replaceAll('-', '');

    // Store verification and password reset
    // tokens without sending real emails.

    const mail: string[] = [];

    // =================================================
    // INITIALIZE AUTHENTICATION SERVICE
    // =================================================

    const authService = new AuthService(

      new MongoAccounts(),

      new MongoSessions(),

      {

        async send(
          _email,
          _purpose,
          token
        ) {

          mail.push(token);

        }

      },

      new TokenCodec({

        secret: config.JWT_SECRET,

        issuer: config.JWT_ISSUER,

        audience: config.JWT_AUDIENCE

      })

    );

    const app = createApp(
      config,
      authService
    );

    // =================================================
    // API REQUEST HELPER
    // =================================================

    const post = (
      path: string,
      body: object = {}
    ) =>

      request(app)

        .post('/api/v1/auth' + path)

        .set(
          'Origin',
          config.WEB_ORIGIN
        )

        .send(body);

    // =================================================
    // TEST USER
    // =================================================

    const email = 'test@example.com';

    const password =
      'Really long test password!';

    // =================================================
    // CONNECT BEFORE RUNNING TESTS
    // =================================================

    beforeAll(
      async () => {

        await mongoose.connect(

          uri!,

          {
            dbName,

            serverSelectionTimeoutMS: 10000,

            autoIndex: false
          }

        );

        // Create database indexes

        await Promise.all([

          UserModel.createIndexes(),

          SessionModel.createIndexes()

        ]);

      },

      20000

    );

    // =================================================
    // CLEAN UP AFTER TESTS
    // =================================================

    afterAll(async () => {

      // Delete only the isolated test database.

      if (

        mongoose.connection.readyState === 1 &&

        mongoose.connection.name === dbName

      ) {

        await mongoose.connection.dropDatabase();

      }

      await mongoose.disconnect();

    });

    // =================================================
    // TEST 1
    // REGISTRATION, VERIFICATION AND SESSION SECURITY
    // =================================================

    it(

      'persists verified accounts and sessions, verifies uniqueness, stores only refresh hashes and rejects simultaneous replay',

      async () => {

        // ---------------------------------------------
        // Register the same email simultaneously
        // ---------------------------------------------

        const requests = await Promise.all([

          post('/register', {

            email,

            password,

            confirmPassword: password

          }),

          post('/register', {

            email,

            password,

            confirmPassword: password

          })

        ]);

        // Both requests return generic success responses.

        expect(

          requests.map(response => response.status)

        ).toEqual([202, 202]);

        // Only one account must exist in MongoDB.

        expect(

          await UserModel.countDocuments({
            email
          })

        ).toBe(1);

        // Only one verification email must be generated.

        expect(mail.length).toBe(1);

        // ---------------------------------------------
        // Verify database state after registration
        // ---------------------------------------------

        const before =
          await UserModel.findOne({
            email
          }).lean();

        expect(before).toBeTruthy();

        expect(
          before?.verified
        ).toBe(false);

        expect(
          before?.disabled
        ).toBe(false);

        expect(
          before?.passwordHash
        ).toMatch(/^\$argon2id\$/);

        expect(
          before?.passwordHash
        ).not.toBe(password);

        expect(
          before?.registrationProofHash
        ).toMatch(/^[0-9a-f]{64}$/);

        expect(
          before?.verification?.hash
        ).toMatch(/^[0-9a-f]{64}$/);

        // ---------------------------------------------
        // Login before verification must fail
        // ---------------------------------------------

        await post('/login', {

          email,

          password

        }).expect(401);

        // ---------------------------------------------
        // Reject verification without registration proof
        // ---------------------------------------------

        await post('/verify-email', {

          token: mail[0]

        }).expect(400);

        // ---------------------------------------------
        // Verify with original registration password
        // ---------------------------------------------

        await post('/verify-email', {

          token: mail[0],

          password

        }).expect(200);

        // ---------------------------------------------
        // Check MongoDB after successful verification
        // ---------------------------------------------

        const after =
          await UserModel.findOne({
            email
          }).lean();

        expect(
          after?.verified
        ).toBe(true);

        // Verification must not replace the password.

        expect(
          after?.passwordHash
        ).toBe(
          before?.passwordHash
        );

        // Consumed registration proof must be removed.

        expect(
          after?.registrationProofHash
        ).toBeUndefined();

        // Consumed verification token must be removed.

        expect(
          after?.verification
        ).toBeUndefined();

        // Verification tokens must be single-use.

        await post('/verify-email', {

          token: mail[0],

          password

        }).expect(400);

        // ---------------------------------------------
        // Login using the password selected at registration
        // ---------------------------------------------

        const response =
          await post('/login', {

            email,

            password

          }).expect(200);

        // Extract refresh cookie.

        const raw = String(

          response.headers['set-cookie']?.[0]

        ).split(';')[0]!;

        // ---------------------------------------------
        // Check session storage
        // ---------------------------------------------

        const session =
          await SessionModel.findOne().lean();

        expect(session).toBeTruthy();

        expect(
          session?.currentHash
        ).toMatch(/^[0-9a-f]{64}$/);

        // Raw token must not contain stored token hash.

        expect(

          raw.includes(session!.currentHash)

        ).toBe(false);

        // Verify that session belongs to the user.

        expect(
          session?.accountId
        ).toBe(
          String(after!._id)
        );

        // ---------------------------------------------
        // Simultaneous refresh token replay
        // ---------------------------------------------

        const [first, second] = await Promise.all([

          post('/refresh')

            .set('Cookie', raw),

          post('/refresh')

            .set('Cookie', raw)

        ]);

        // Only one refresh operation should succeed.

        expect(

          [first.status, second.status].sort()

        ).toEqual([200, 401]);

        const saved =
          await SessionModel.findOne().lean();

        expect(
          saved?.rotations
        ).toBe(1);

        // Session must be revoked after token replay.

        expect(
          saved?.revokedAt
        ).toBeTruthy();

        const winner =
          first.status === 200
            ? first
            : second;

        // Replayed session must no longer authorize access.

        await request(app)

          .get('/api/v1/auth/me')

          .set(

            'Authorization',

            'Bearer ' +
            winner.body.data.accessToken

          )

          .expect(401);

      }

    );

    // =================================================
    // TEST 2
    // DATABASE INDEXES AND ATOMIC PASSWORD RESET
    // =================================================

    it(

      'creates intended expiry and uniqueness indexes and resets credentials atomically',

      async () => {

        // ---------------------------------------------
        // Check authentication session indexes
        // ---------------------------------------------

        const sessionIndexes =
          await SessionModel.collection.indexes();

        expect(

          sessionIndexes.some(

            index =>
              index.expireAfterSeconds === 0 &&
              index.key.expiresAt === 1

          )

        ).toBe(true);

        // ---------------------------------------------
        // Check user indexes
        // ---------------------------------------------

        const userIndexes =
          await UserModel.collection.indexes();

        // Email must be unique.

        expect(

          userIndexes.some(

            index =>
              index.unique === true &&
              index.key.email === 1

          )

        ).toBe(true);

        // Verification token hash must be unique.

        expect(

          userIndexes.some(

            index =>
              index.unique === true &&
              index.key['verification.hash'] === 1

          )

        ).toBe(true);

        // Reset token hash must be unique.

        expect(

          userIndexes.some(

            index =>
              index.unique === true &&
              index.key['reset.hash'] === 1

          )

        ).toBe(true);

        // ---------------------------------------------
        // Login before password reset
        // ---------------------------------------------

        const login =
          await post('/login', {

            email,

            password

          }).expect(200);

        const beforeReset =
          await UserModel.findOne({
            email
          }).lean();

        // ---------------------------------------------
        // Request password reset
        // ---------------------------------------------

        await post('/forgot-password', {

          email

        }).expect(202);

        const token = mail.at(-1)!;

        const firstPassword =
          'New secure password one!';

        const secondPassword =
          'New secure password two!';

        // ---------------------------------------------
        // Attempt simultaneous password reset
        // ---------------------------------------------

        const updates = await Promise.all([

          post('/reset-password', {

            token,

            password: firstPassword

          }),

          post('/reset-password', {

            token,

            password: secondPassword

          })

        ]);

        // Only one reset operation should succeed.

        expect(

          updates
            .map(response => response.status)
            .sort()

        ).toEqual([200, 400]);

        // ---------------------------------------------
        // Verify updated MongoDB credentials
        // ---------------------------------------------

        const afterReset =
          await UserModel.findOne({
            email
          }).lean();

        expect(

          afterReset?.credentialVersion

        ).toBe(

          beforeReset!.credentialVersion + 1

        );

        expect(

          afterReset?.passwordHash

        ).not.toBe(

          beforeReset?.passwordHash

        );

        expect(
          afterReset?.reset
        ).toBeUndefined();

        // ---------------------------------------------
        // Old password must no longer work
        // ---------------------------------------------

        await post('/login', {

          email,

          password

        }).expect(401);

        // Determine which password reset succeeded.

        const winningPassword =
          updates[0]?.status === 200

            ? firstPassword

            : secondPassword;

        // Login with the successfully updated password.

        await post('/login', {

          email,

          password: winningPassword

        }).expect(200);

        // ---------------------------------------------
        // Previously issued access token must fail
        // ---------------------------------------------

        await request(app)

          .get('/api/v1/auth/me')

          .set(

            'Authorization',

            'Bearer ' +
            login.body.data.accessToken

          )

          .expect(401);

      }

    );

  }

);