export type Account = {
  id: string;
  email: string;
  passwordHash: string;
  verified: boolean;
  disabled: boolean;
  credentialVersion: number;
};

export type Purpose = 'verify' | 'reset';

export type Challenge = {
  hash: string;
  expiresAt: Date;
};

// Account storage contract
export interface AccountStore {

  findByEmail(
    email: string
  ): Promise<Account | null>;

  findById(
    id: string
  ): Promise<Account | null>;

  create(
    email: string,
    passwordHash: string,
    verification: Challenge,
    registrationProofHash: string
  ): Promise<Account | null>;

  setChallenge(
    id: string,
    purpose: Purpose,
    challenge: Challenge
  ): Promise<boolean>;

  findByVerificationHash(
    hash: string,
    now: Date
  ): Promise<Account | null>;

  consumeVerification(
    hash: string,
    now: Date,
    proof:
      | { registrationProofHash: string }
      | { passwordHash: string }
  ): Promise<boolean>;

  consumeReset(
    hash: string,
    now: Date,
    passwordHash: string
  ): Promise<boolean>;
}

// Authentication session
export type Session = {
  id: string;
  accountId: string;
  credentialVersion: number;
  currentHash: string;
  previousHashes: string[];
  expiresAt: Date;
  revokedAt: Date | null;
  rotations: number;
};

// Session storage contract
export interface SessionStore {

  create(
    s: Session
  ): Promise<void>;

  get(
    id: string
  ): Promise<Session | null>;

  rotate(
    id: string,
    currentHash: string,
    nextHash: string,
    now: Date
  ): Promise<Session | null>;

  revoke(
    id: string,
    now: Date
  ): Promise<void>;
}

// Email delivery contract
export interface Mailer {

  send(
    email: string,
    purpose: Purpose,
    token: string
  ): Promise<void>;
}