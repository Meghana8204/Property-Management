import { Schema, model } from 'mongoose';

import type {
  AccountStore,
  Account,
  Challenge,
  Purpose,
  SessionStore,
  Session
} from './contracts.js';

import { MAX_ROTATIONS } from './service.js';

// Verification and password reset challenge schema

const challenge = new Schema(
  {
    hash: {
      type: String,
      required: true
    },

    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    _id: false
  }
);

// User schema

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true
    },

    passwordHash: {
      type: String,
      required: true
    },

    verified: {
      type: Boolean,
      default: false,
      required: true
    },

    disabled: {
      type: Boolean,
      default: false,
      required: true
    },

    credentialVersion: {
      type: Number,
      default: 0,
      required: true
    },

    verification: challenge,

    registrationProofHash: {
      type: String
    },

    reset: challenge
  },
  {
    timestamps: true,
    collection: 'users'
  }
);

// User indexes

userSchema.index(
  { 'verification.hash': 1 },
  { sparse: true, unique: true }
);

userSchema.index(
  { 'reset.hash': 1 },
  { sparse: true, unique: true }
);

// Authentication session schema

const sessionSchema = new Schema(
  {
    _id: {
      type: String,
      required: true
    },

    accountId: {
      type: String,
      required: true,
      index: true
    },

    credentialVersion: {
      type: Number,
      required: true
    },

    currentHash: {
      type: String,
      required: true
    },

    previousHashes: {
      type: [String],
      default: []
    },

    expiresAt: {
      type: Date,
      required: true
    },

    revokedAt: {
      type: Date,
      default: null
    },

    rotations: {
      type: Number,
      default: 0,
      required: true
    }
  },
  {
    collection: 'auth_sessions',
    timestamps: true
  }
);

// Automatically remove expired sessions

sessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

// MongoDB models

export const UserModel = model(
  'AuthAccount',
  userSchema
);

export const SessionModel = model(
  'AuthSession',
  sessionSchema
);

// Convert MongoDB user into account object

const toAccount = (
  user: InstanceType<typeof UserModel>
): Account => ({
  id: String(user._id),
  email: user.email,
  passwordHash: user.passwordHash,
  verified: user.verified,
  disabled: user.disabled,
  credentialVersion: user.credentialVersion
});

// Convert MongoDB document into session object

const toSession = (
  session: InstanceType<typeof SessionModel>
): Session => ({
  id: session._id,
  accountId: session.accountId,
  credentialVersion: session.credentialVersion,
  currentHash: session.currentHash,

  previousHashes: [
    ...session.previousHashes
  ],

  expiresAt: session.expiresAt,
  revokedAt: session.revokedAt ?? null,
  rotations: session.rotations
});

// Account database operations

export class MongoAccounts implements AccountStore {

  // Find user by email

  async findByEmail(email: string) {

    const user = await UserModel.findOne({
      email
    });

    return user ? toAccount(user) : null;
  }

  // Find user by ID

  async findById(id: string) {

    const user = await UserModel.findById(id);

    return user ? toAccount(user) : null;
  }

  // Create a new user during registration

  async create(
    email: string,
    passwordHash: string,
    verification: Challenge,
    registrationProofHash: string
  ) {

    try {

      const user = await UserModel.create({
        email,
        passwordHash,
        verification,
        registrationProofHash
      });

      return toAccount(user);

    } catch (error) {

      // Handle duplicate email registration

      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        return null;
      }

      throw error;
    }
  }

  // Store verification or password reset challenge

  async setChallenge(
    id: string,
    purpose: Purpose,
    challenge: Challenge
  ) {

    const result = await UserModel.updateOne(
      {
        _id: id,
        disabled: false,
        verified: purpose === 'reset'
      },
      {
        $set: {
          [purpose === 'verify'
            ? 'verification'
            : 'reset']: challenge
        }
      }
    );

    return result.matchedCount === 1;
  }

  // Find an unverified account using token hash

  async findByVerificationHash(
    hash: string,
    now: Date
  ) {

    const user = await UserModel.findOne({

      'verification.hash': hash,

      'verification.expiresAt': {
        $gt: now
      },

      disabled: false,

      verified: false

    });

    return user ? toAccount(user) : null;
  }

  // Complete email verification

  async consumeVerification(
    hash: string,
    now: Date,
    proof:
      | { registrationProofHash: string }
      | { passwordHash: string }
  ) {

    const result = await UserModel.updateOne(
      {
        'verification.hash': hash,

        'verification.expiresAt': {
          $gt: now
        },

        disabled: false,

        verified: false,

        ...proof
      },
      {
        $set: {
          verified: true
        },

        $unset: {
          verification: 1,
          registrationProofHash: 1
        }
      }
    );

    return result.modifiedCount === 1;
  }

  // Complete password reset

  async consumeReset(
    hash: string,
    now: Date,
    passwordHash: string
  ) {

    const result = await UserModel.updateOne(
      {
        'reset.hash': hash,

        'reset.expiresAt': {
          $gt: now
        },

        disabled: false
      },
      {
        $set: {
          passwordHash,
          verified: true
        },

        $inc: {
          credentialVersion: 1
        },

        $unset: {
          reset: 1
        }
      }
    );

    return result.modifiedCount === 1;
  }
}

// Session database operations

export class MongoSessions implements SessionStore {

  // Create a new session

  async create(session: Session) {

    const {
      id,
      ...data
    } = session;

    await SessionModel.create({
      _id: id,
      ...data
    });
  }

  // Get existing session

  async get(id: string) {

    const session = await SessionModel.findById(id);

    return session ? toSession(session) : null;
  }

  // Rotate refresh token

  async rotate(
    id: string,
    currentHash: string,
    nextHash: string,
    now: Date
  ) {

    const session =
      await SessionModel.findOneAndUpdate(
        {
          _id: id,

          currentHash,

          revokedAt: null,

          expiresAt: {
            $gt: now
          },

          rotations: {
            $lt: MAX_ROTATIONS
          }
        },
        {
          $set: {
            currentHash: nextHash
          },

          $push: {
            previousHashes: currentHash
          },

          $inc: {
            rotations: 1
          }
        },
        {
          returnDocument: 'after'
        }
      );

    return session
      ? toSession(session)
      : null;
  }

  // Revoke session during logout

  async revoke(
    id: string,
    now: Date
  ) {

    await SessionModel.updateOne(
      {
        _id: id,
        revokedAt: null
      },
      {
        $set: {
          revokedAt: now
        }
      }
    );
  }
}