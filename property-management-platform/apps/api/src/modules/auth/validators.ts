import { z } from 'zod';

// ------------------------------------------------
// 1. Email validation
// ------------------------------------------------

export const emailSchema = z.email()
  .trim()
  .toLowerCase()
  .max(254);

// ------------------------------------------------
// 2. Password validation
// ------------------------------------------------

export const passwordSchema = z.string()
  .min(15, 'Password must contain at least 15 characters')
  .max(128, 'Password cannot exceed 128 characters');

// ------------------------------------------------
// 3. Verification and password reset token
// ------------------------------------------------

export const tokenSchema = z.string()
  .regex(
    /^[A-Za-z0-9_-]{43}$/,
    'Invalid verification or reset token'
  );

// ------------------------------------------------
// 4. Registration validation
// UPDATED
// ------------------------------------------------

export const signupRegistrationSchema = z.strictObject({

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

// ------------------------------------------------
// 5. Email verification validation
// UPDATED
// ------------------------------------------------

export const signupVerificationSchema = z.strictObject({

  token: tokenSchema,

  // Required only when browser registration proof
  // is unavailable.

  password: passwordSchema.optional()

});

// ------------------------------------------------
// 6. Login validation
// ------------------------------------------------

export const loginSchema = z.strictObject({

  email: emailSchema,

  password: z.string()
    .min(1, 'Password is required')
    .max(128)

});

// ------------------------------------------------
// 7. Email-only validation
// Used for forgot password and resend verification
// ------------------------------------------------

export const emailOnlySchema = z.strictObject({

  email: emailSchema

});

// ------------------------------------------------
// 8. Reset password validation
// ------------------------------------------------

export const resetPasswordSchema = z.strictObject({

  token: tokenSchema,

  password: passwordSchema

});

// ------------------------------------------------
// 9. Compatibility exports for existing routes
// ------------------------------------------------

export const register = signupRegistrationSchema;

export const login = loginSchema;

export const emailOnly = emailOnlySchema;

export const reset = resetPasswordSchema;

export const registerSchema = signupRegistrationSchema;

export const verifyEmailSchema = signupVerificationSchema;

export const resetSchema = resetPasswordSchema;