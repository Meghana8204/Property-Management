import {
  Router,
  type RequestHandler,
  type Response
} from 'express';

import { rateLimit } from 'express-rate-limit';

import { AppError } from '../../common/errors.js';

import type { AuthService } from './service.js';

import { REFRESH_MS } from './service.js';

import type { Config } from '../../config/config.js';

import {
  signupRegistrationSchema,
  signupVerificationSchema,
  loginSchema,
  emailOnlySchema,
  resetPasswordSchema
} from './validators.js';

// Generic response prevents account enumeration

const generic = {
  message: 'If the account is eligible, an email will be sent.'
};

// Cookie names

const cookie = 'gpmp_refresh';

const registrationCookie = 'gpmp_registration';

// Default cookie configuration

const baseCookie = {
  httpOnly: true,
  sameSite: 'strict' as const,
  path: '/api/v1/auth'
};

// Authentication router

export function authRouter(
  service: AuthService,
  config: Config
) {

  const router = Router();

  const secure =
    config.NODE_ENV === 'production';

  const cookieOpts = {
    ...baseCookie,
    secure
  };

  // Standard successful API response

  const ok = (
    res: Response,
    data: unknown,
    status = 200
  ) => {

    return res.status(status).json({

      success: true,

      data,

      meta: {
        requestId: res.locals.requestId
      }

    });

  };

  // Rate limiting

  const limit = (n: number) =>
    rateLimit({

      windowMs: 15 * 60 * 1000,

      limit: n,

      standardHeaders: 'draft-8',

      legacyHeaders: false,

      handler: (_req, res) => {

        res.status(429).json({

          success: false,

          error: {
            code: 'RATE_LIMIT',
            message: 'Too many requests'
          },

          meta: {
            requestId: res.locals.requestId
          }

        });

      }

    });

  // Validate browser origin

  const browserOrigin: RequestHandler = (
    req,
    _res,
    next
  ) => {

    if (
      req.get('origin') !== config.WEB_ORIGIN
    ) {

      throw new AppError(
        403,
        'ORIGIN_DENIED',
        'Origin not allowed'
      );

    }

    next();

  };

  // Prevent caching authentication responses

  router.use((_req, res, next) => {

    res.set(
      'Cache-Control',
      'no-store'
    );

    next();

  });

  // ------------------------------------------------
  // 1. REGISTER
  // POST /api/v1/auth/register
  // UPDATED
  // ------------------------------------------------

  router.post(
    '/register',

    browserOrigin,

    limit(10),

    async (req, res) => {

      const values =
        signupRegistrationSchema.parse(
          req.body
        );

      const proof =
        await service.register(

          values.email,

          values.password

        );

      // Store temporary registration browser proof

      res.cookie(
        registrationCookie,
        proof,

        {
          ...cookieOpts,

          maxAge: 24 * 60 * 60 * 1000
        }

      );

      ok(
        res,
        generic,
        202
      );

    }
  );

  // ------------------------------------------------
  // 2. VERIFY EMAIL
  // POST /api/v1/auth/verify-email
  // UPDATED
  // ------------------------------------------------

  router.post(
    '/verify-email',

    browserOrigin,

    limit(15),

    async (req, res) => {

      const values =
        signupVerificationSchema.parse(
          req.body
        );

      await service.verifyEmail(

        values.token,

        req.cookies[registrationCookie],

        values.password

      );

      // Remove temporary registration cookie

      res.clearCookie(

        registrationCookie,

        cookieOpts

      );

      ok(res, {

        message: 'Email verified'

      });

    }
  );

  // ------------------------------------------------
  // 3. RESEND VERIFICATION
  // POST /api/v1/auth/resend-verification
  // ------------------------------------------------

  router.post(
    '/resend-verification',

    browserOrigin,

    limit(5),

    async (req, res) => {

      const values =
        emailOnlySchema.parse(
          req.body
        );

      await service.requestChallenge(

        values.email,

        'verify'

      );

      ok(
        res,
        generic,
        202
      );

    }
  );

  // ------------------------------------------------
  // 4. FORGOT PASSWORD
  // POST /api/v1/auth/forgot-password
  // ------------------------------------------------

  router.post(
    '/forgot-password',

    browserOrigin,

    limit(5),

    async (req, res) => {

      const values =
        emailOnlySchema.parse(
          req.body
        );

      await service.requestChallenge(

        values.email,

        'reset'

      );

      ok(
        res,
        generic,
        202
      );

    }
  );

  // ------------------------------------------------
  // 5. RESET PASSWORD
  // POST /api/v1/auth/reset-password
  // ------------------------------------------------

  router.post(
    '/reset-password',

    browserOrigin,

    limit(10),

    async (req, res) => {

      const values =
        resetPasswordSchema.parse(
          req.body
        );

      await service.resetPassword(

        values.token,

        values.password

      );

      ok(res, {

        message: 'Password reset'

      });

    }
  );

  // ------------------------------------------------
  // 6. LOGIN
  // POST /api/v1/auth/login
  // ------------------------------------------------

  router.post(
    '/login',

    browserOrigin,

    limit(15),

    async (req, res) => {

      const values =
        loginSchema.parse(
          req.body
        );

      const {
        refreshToken,
        ...data
      } = await service.login(

        values.email,

        values.password

      );

      // Store refresh token securely in cookie

      res.cookie(

        cookie,

        refreshToken,

        {
          ...cookieOpts,

          maxAge: REFRESH_MS
        }

      );

      ok(
        res,
        data
      );

    }
  );

  // ------------------------------------------------
  // 7. REFRESH SESSION
  // POST /api/v1/auth/refresh
  // ------------------------------------------------

  router.post(
    '/refresh',

    browserOrigin,

    limit(150),

    async (req, res) => {

      const {
        refreshToken,
        ...data
      } = await service.refresh(

        req.cookies[cookie]

      );

      res.cookie(

        cookie,

        refreshToken,

        {
          ...cookieOpts,

          maxAge: REFRESH_MS
        }

      );

      ok(
        res,
        data
      );

    }
  );

  // ------------------------------------------------
  // 8. LOGOUT
  // POST /api/v1/auth/logout
  // ------------------------------------------------

  router.post(
    '/logout',

    browserOrigin,

    limit(40),

    async (req, res) => {

      await service.logout(

        req.cookies[cookie]

      );

      res.clearCookie(

        cookie,

        cookieOpts

      );

      ok(res, {

        message: 'Logged out'

      });

    }
  );

  // ------------------------------------------------
  // 9. GET CURRENT AUTHENTICATED ACCOUNT
  // GET /api/v1/auth/me
  // ------------------------------------------------

  router.get(
    '/me',

    async (req, res) => {

      const authorization =
        req.get('authorization') ?? '';

      const [
        type,
        raw,
        extra
      ] = authorization.split(' ');

      if (

        type !== 'Bearer' ||

        !raw ||

        extra !== undefined

      ) {

        throw new AppError(

          401,

          'AUTH_REQUIRED',

          'Authentication required'

        );

      }

      const account =
        await service.authenticate(raw);

      ok(
        res,
        account
      );

    }
  );

  return router;

}