import { randomUUID } from 'node:crypto';

import { AppError } from '../../common/errors.js';

import type {
  AccountStore,
  SessionStore,
  Mailer,
  Purpose,
  Account
} from './contracts.js';

import {
  digest,
  equalHash,
  randomToken,
  randomOtp,
  hashPassword,
  verifyPassword,
  TokenCodec
} from './crypto.js';

// Authentication errors

const denied = () =>
  new AppError(
    401,
    'INVALID_CREDENTIALS',
    'Invalid credentials or session'
  );

const invalid = () =>
  new AppError(
    400,
    'INVALID_CHALLENGE',
    'Invalid or expired token'
  );

// Session configuration

const validSessionId = /^[0-9a-f-]{36}$/;

export const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

export const MAX_ROTATIONS = 1000;

// Authentication service

export class AuthService {

  private dummyHash: Promise<string>;

  constructor(
    private accounts: AccountStore,
    private sessions: SessionStore,
    private mailer: Mailer,
    private tokens: TokenCodec,
    private now = () => new Date()
  ) {

    this.dummyHash = hashPassword(randomToken());

  }

  // ------------------------------------------------
  // 1. Generate email verification or reset challenge
  // ------------------------------------------------

  private challenge(purpose: Purpose) {

    const token = randomOtp();

    const expiresInMinutes =
      purpose === 'verify' ? 24 * 60 : 15;

    return {

      token,

      record: {

        hash: digest(token),

        expiresAt: new Date(
          this.now().getTime() +
          expiresInMinutes * 60 * 1000
        )

      }

    };
  }

  // ------------------------------------------------
  // 2. Send transactional email using Brevo
  // ------------------------------------------------

  private async send(
    email: string,
    purpose: Purpose,
    token: string
  ) {

    console.log(
      `\n===============================================\n` +
      `[DEV AUTH OTP CODE]\n` +
      `Recipient: ${email}\n` +
      `Purpose: ${purpose}\n` +
      `2-Step OTP Code: ${token}\n` +
      `===============================================\n`
    );

    try {

      await this.mailer.send(
        email,
        purpose,
        token
      );

      console.log(`[AUTH MAIL] Email successfully delivered to ${email}`);

    } catch (err) {

      console.error(
        JSON.stringify({
          level: 'error',
          event: 'auth.mail.delivery_failed',
          purpose,
          email,
          error: err instanceof Error ? err.message : String(err)
        })
      );

    }
  }

  // ------------------------------------------------
  // 3. Register account with email and password
  // UPDATED
  // ------------------------------------------------

  async register(
    email: string,
    password: string
  ) {

    // Generate email verification challenge

    const { token, record } =
      this.challenge('verify');

    // Generate registration browser proof

    const registrationProof =
      randomToken();

    // Hash the user's selected password

    const passwordHash =
      await hashPassword(password);

    // Create unverified account

    const account =
      await this.accounts.create(

        email,

        passwordHash,

        record,

        digest(registrationProof)

      );

    // Send verification email only for a new account

    if (account) {

      await this.send(
        email,
        'verify',
        token
      );

    }

    // Return registration proof to the router.
    // The router stores this in an HttpOnly cookie.

    return registrationProof;

  }

  // ------------------------------------------------
  // 4. Resend verification or request password reset
  // ------------------------------------------------

  async requestChallenge(
    email: string,
    purpose: Purpose
  ) {

    const account =
      await this.accounts.findByEmail(email);

    if (
      !account ||

      account.disabled ||

      (
        purpose === 'verify' &&
        account.verified
      ) ||

      (
        purpose === 'reset' &&
        !account.verified
      )

    ) {
      return;
    }

    const { token, record } =
      this.challenge(purpose);

    const saved =
      await this.accounts.setChallenge(
        account.id,
        purpose,
        record
      );

    if (saved) {

      await this.send(
        email,
        purpose,
        token
      );

    }
  }

  // ------------------------------------------------
  // 5. Verify email address
  // UPDATED
  // ------------------------------------------------

  async verifyEmail(
    token: string,
    registrationProof: unknown,
    password?: string
  ) {

    const hash = digest(token);

    // Verify using the original registration browser.

    if (
      typeof registrationProof === 'string' &&

      /^[A-Za-z0-9_-]{43}$/.test(
        registrationProof
      )
    ) {

      const verified =
        await this.accounts.consumeVerification(

          hash,

          this.now(),

          {
            registrationProofHash:
              digest(registrationProof)
          }

        );

      if (verified) {
        return;
      }

    }

    // Fallback for verification from another
    // browser or device.
    //
    // The user must enter the original password.
    // Verification must never replace that password.

    if (password !== undefined) {

      const account =
        await this.accounts.findByVerificationHash(

          hash,

          this.now()

        );

      const matches =
        await verifyPassword(

          account?.passwordHash ??
            await this.dummyHash,

          password

        );

      if (

        account &&

        matches &&

        await this.accounts.consumeVerification(

          hash,

          this.now(),

          {
            passwordHash: account.passwordHash
          }

        )

      ) {
        return;
      }

    }

    throw invalid();

  }

  // ------------------------------------------------
  // 6. Reset password
  // ------------------------------------------------

  async resetPassword(
    token: string,
    password: string
  ) {

    const passwordHash =
      await hashPassword(password);

    const reset =
      await this.accounts.consumeReset(

        digest(token),

        this.now(),

        passwordHash

      );

    if (!reset) {
      throw invalid();
    }

    // Credential version is updated by the store.
    // This invalidates previously issued sessions.

  }

  // ------------------------------------------------
  // 7. Generate authentication response
  // ------------------------------------------------

  private async makeResponse(
    account: Account,
    id: string,
    secret: string
  ) {

    return {

      accessToken: await this.tokens.issue(

        account.id,

        id,

        account.credentialVersion

      ),

      refreshToken: id + '.' + secret,

      account: {

        id: account.id,

        email: account.email

      }

    };

  }

  // ------------------------------------------------
  // 8. Login
  // ------------------------------------------------

  async login(
    email: string,
    password: string
  ) {

    const account =
      await this.accounts.findByEmail(email);

    const matches =
      await verifyPassword(

        account?.passwordHash ??
          await this.dummyHash,

        password

      );

    // Reject invalid, unverified or disabled accounts

    if (

      !account ||

      !matches ||

      !account.verified ||

      account.disabled

    ) {
      throw denied();
    }

    const id = randomUUID();

    const secret = randomToken();

    // Create authentication session

    await this.sessions.create({

      id,

      accountId: account.id,

      credentialVersion:
        account.credentialVersion,

      currentHash: digest(secret),

      previousHashes: [],

      expiresAt: new Date(
        this.now().getTime() + REFRESH_MS
      ),

      revokedAt: null,

      rotations: 0

    });

    return this.makeResponse(
      account,
      id,
      secret
    );

  }

  // ------------------------------------------------
  // 9. Parse refresh token
  // ------------------------------------------------

  private parse(
    raw: string | undefined
  ) {

    const [id, secret, extra] =
      (raw ?? '').split('.');

    if (

      !id ||

      !secret ||

      extra !== undefined ||

      !validSessionId.test(id) ||

      !/^[A-Za-z0-9_-]{43}$/.test(secret)

    ) {
      throw denied();
    }

    return {

      id,

      hash: digest(secret)

    };

  }

  // ------------------------------------------------
  // 10. Refresh authentication session
  // ------------------------------------------------

  async refresh(
    raw: string | undefined
  ) {

    const { id, hash } =
      this.parse(raw);

    const now = this.now();

    const next = randomToken();

    // Rotate refresh token

    const session =
      await this.sessions.rotate(

        id,

        hash,

        digest(next),

        now

      );

    if (!session) {

      const existing =
        await this.sessions.get(id);

      // Detect reuse of old refresh token

      if (
        existing?.previousHashes.some(
          previousHash =>
            equalHash(previousHash, hash)
        )
      ) {

        await this.sessions.revoke(
          id,
          now
        );

      }

      throw denied();

    }

    const account =
      await this.accounts.findById(
        session.accountId
      );

    // Check account and session validity

    if (

      !account ||

      account.disabled ||

      !account.verified ||

      account.credentialVersion !==
        session.credentialVersion

    ) {

      await this.sessions.revoke(
        id,
        now
      );

      throw denied();

    }

    return this.makeResponse(

      account,

      id,

      next

    );

  }

  // ------------------------------------------------
  // 11. Logout
  // ------------------------------------------------

  async logout(
    raw: string | undefined
  ) {

    if (!raw) {
      return;
    }

    let parsed;

    try {

      parsed = this.parse(raw);

    } catch {

      return;

    }

    const session =
      await this.sessions.get(parsed.id);

    if (

      session &&

      (

        equalHash(
          session.currentHash,
          parsed.hash
        ) ||

        session.previousHashes.some(
          previousHash =>
            equalHash(
              previousHash,
              parsed.hash
            )
        )

      )

    ) {

      await this.sessions.revoke(

        session.id,

        this.now()

      );

    }

  }

  // ------------------------------------------------
  // 12. Authenticate access token
  // ------------------------------------------------

  async authenticate(
    raw: string
  ) {

    let claims;

    try {

      claims = await this.tokens.verify(raw);

    } catch {

      throw denied();

    }

    const session =
      await this.sessions.get(
        claims.sessionId
      );

    const account =
      await this.accounts.findById(
        claims.accountId
      );

    if (

      !session ||

      session.revokedAt ||

      session.expiresAt <= this.now() ||

      session.accountId !== claims.accountId ||

      session.credentialVersion !==
        claims.credentialVersion ||

      !account ||

      account.disabled ||

      !account.verified ||

      account.credentialVersion !==
        claims.credentialVersion

    ) {

      throw denied();

    }

    return {

      id: account.id,

      email: account.email

    };

  }

}