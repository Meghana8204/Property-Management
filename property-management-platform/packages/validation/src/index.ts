import { z } from 'zod';

export const emailSchema = z.email()
  .trim()
  .toLowerCase()
  .max(254);

export const passwordSchema = z.string()
  .min(15, 'Password must contain at least 15 characters')
  .max(128, 'Password cannot exceed 128 characters');

export const tokenSchema = z.string()
  .regex(/^[A-Za-z0-9_-]{43}$/);

// Registration

export const registrationSchema = z.strictObject({

  email: emailSchema,

  password: passwordSchema,

  confirmPassword: passwordSchema

}).refine(
  values => values.password === values.confirmPassword,
  {
    path: ['confirmPassword'],
    message: 'Passwords do not match'
  }
);

// Login

export const loginSchema = z.strictObject({

  email: emailSchema,

  password: z.string()
    .min(1)
    .max(128)

});

// Email verification

export const verificationSchema = z.strictObject({

  token: tokenSchema,

  password: passwordSchema.optional()

});

// Forgot password and resend verification

export const emailOnlySchema = z.strictObject({

  email: emailSchema

});

// Reset password

export const challengePasswordSchema = z.strictObject({

  token: tokenSchema,

  password: passwordSchema

});