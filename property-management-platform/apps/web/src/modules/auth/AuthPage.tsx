import {
  useState,
  type FormEvent
} from 'react';

import {
  Link,
  useLocation,
  useNavigate
} from 'react-router-dom';

import {
  registrationSchema,
  loginSchema,
  challengePasswordSchema,
  emailOnlySchema,
  verificationSchema
} from '@gpmp/validation';

import { ApiClientError } from '@gpmp/api-client';

import { useAuth } from './AuthProvider';

import { api } from './client';

// =================================================
// AUTHENTICATION PAGE MODES
// =================================================

type Mode =
  | 'login'
  | 'register'
  | 'verify'
  | 'forgot'
  | 'reset'
  | 'resend';

// =================================================
// PAGE CONTENT
// =================================================

const copy: Record<
  Mode,
  [string, string, string]
> = {

  login: [
    'Welcome back',
    'Sign in to your account.',
    'Sign in'
  ],

  register: [
    'Create your account',
    'Enter your email and choose a password.',
    'Create account'
  ],

  verify: [
    'Verify your email',
    'Enter the 2-step verification OTP code sent to your email address.',
    'Verify email'
  ],

  forgot: [
    'Forgot your password?',
    'Enter your email to request a password reset.',
    'Send reset email'
  ],

  reset: [
    'Choose a new password',
    'Enter the 6-digit OTP code from your email and choose a new password.',
    'Reset password'
  ],

  resend: [
    'Verify your account',
    'Request a new verification code.',
    'Resend verification'
  ]

};

// =================================================
// READ TOKEN FROM EMAIL VERIFICATION LINK
// =================================================

function initialToken() {

  const params = new URLSearchParams(
    location.hash.slice(1)
  );

  const token = params.get('token') || '';

  // Remove sensitive token from browser address bar.

  if (token) {

    history.replaceState(
      history.state,
      '',
      location.pathname + location.search
    );

  }

  return token;

}

// =================================================
// AUTHENTICATION PAGE
// =================================================

export function AuthPage(
  { mode }: { mode: Mode }
) {

  const { signIn } = useAuth();

  const navigate = useNavigate();

  const routeLocation = useLocation();

  // =================================================
  // FORM STATES
  // =================================================

  const [email, setEmail] = useState('');

  const [password, setPassword] =
    useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [token, setToken] =
    useState(initialToken);

  const [busy, setBusy] =
    useState(false);

  const [message, setMessage] =
    useState('');

  const [error, setError] =
    useState('');

  const [
    verifyWithPassword,
    setVerifyWithPassword
  ] = useState(false);

  // =================================================
  // CONDITIONAL FORM FIELDS
  // =================================================

  const challenge =
    mode === 'verify' ||
    mode === 'reset';

  const needsPassword =
    mode === 'register' ||
    mode === 'login' ||
    mode === 'reset' ||
    (
      mode === 'verify' &&
      verifyWithPassword
    );

  const routeNotice =
    typeof routeLocation.state?.notice === 'string'

      ? routeLocation.state.notice

      : '';

  // =================================================
  // FORM SUBMISSION
  // =================================================

  async function submit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError('');

    setMessage('');

    setBusy(true);

    try {

      // ---------------------------------------------
      // 1. LOGIN
      // ---------------------------------------------

      if (mode === 'login') {

        const values = loginSchema.parse({

          email,

          password

        });

        await signIn(

          values.email,

          values.password

        );

        // Redirect user to their workspace.

        navigate('/workspace');

        return;

      }

      // ---------------------------------------------
      // 2. REGISTER ACCOUNT
      // ---------------------------------------------

      if (mode === 'register') {

        // Check password confirmation.

        if (password !== confirmPassword) {

          setError(
            'Passwords do not match.'
          );

          return;

        }

        // Validate registration details.

        const values =
          registrationSchema.parse({

            email,

            password,

            confirmPassword

          });

        // Send registration request to backend.

        const response = await api.register(

          values.email,

          values.password,

          values.confirmPassword

        );

        // Clear password fields.

        setPassword('');

        setConfirmPassword('');

        // Directly navigate to email OTP verification page.

        navigate('/verify-email', {

          replace: true,

          state: {

            notice:

              'Account created successfully! Check your email inbox for your 2-step verification OTP code and enter it below to activate your account.'

          }

        });

        return;

      }

      // ---------------------------------------------
      // 3. EMAIL VERIFICATION
      // ---------------------------------------------

      if (mode === 'verify') {

        const values =
          verificationSchema.parse({

            token,

            ...(verifyWithPassword

              ? { password }

              : {})

          });

        await api.verify(

          values.token,

          values.password

        );

        // Clear sensitive form values.

        setPassword('');

        setToken('');

        // Redirect to login after successful verification.

        navigate('/login', {

          replace: true,

          state: {

            notice:
              'Email verified successfully. ' +
              'Sign in with your registered password.'

          }

        });

        return;

      }

      // ---------------------------------------------
      // 4. RESET PASSWORD
      // ---------------------------------------------

      if (mode === 'reset') {

        const values =
          challengePasswordSchema.parse({

            token,

            password

          });

        await api.reset(

          values.token,

          values.password

        );

        setPassword('');

        setToken('');

        navigate('/login', {

          replace: true,

          state: {

            notice:

              'Password updated successfully. ' +

              'Sign in with your new password.'

          }

        });

        return;

      }

      // ---------------------------------------------
      // 5. FORGOT PASSWORD / RESEND VERIFICATION
      // ---------------------------------------------

      const values =
        emailOnlySchema.parse({

          email

        });

      const response = await (

        mode === 'resend'

          ? api.resend(values.email)

          : api.forgot(values.email)

      );

      if (mode === 'forgot') {

        setEmail('');

        navigate('/reset-password', {

          replace: true,

          state: {

            notice:

              'Password reset code sent! Check your email inbox for your 6-digit OTP code and enter it below.'

          }

        });

        return;

      }

      if (mode === 'resend') {

        navigate('/verify-email', {

          replace: true,

          state: {

            notice:

              'Verification code sent! Check your email inbox for your 2-step verification OTP code and enter it below.'

          }

        });

        return;

      }

      setMessage(response.message);

    } catch (err) {

      // ---------------------------------------------
      // CROSS-BROWSER VERIFICATION FALLBACK
      // ---------------------------------------------

      if (

        mode === 'verify' &&

        !verifyWithPassword &&

        err instanceof ApiClientError &&

        err.code === 'INVALID_CHALLENGE'

      ) {

        setVerifyWithPassword(true);

        setError(

          'If you are using another browser, ' +

          'enter the password you selected during registration. ' +

          'If the verification code expired, request a new code.'

        );

      } else {

        setError(

          err instanceof Error &&

          err.name !== 'ZodError'

            ? err.message

            : 'Please check your email, token and password requirements.'

        );

      }

    } finally {

      setBusy(false);

    }

  }

  // =================================================
  // FRONTEND USER INTERFACE
  // =================================================

  return (

    <div className="auth-layout">

      {/* LEFT INFORMATION PANEL */}

      <aside className="auth-aside">

        <div>

          <h2>

            Property operations,

            <br />

            all in one place.

          </h2>

          <p>

            Secure access lays the foundation for
            property owners, tenants and operational
            teams.

          </p>

        </div>

        <Link to="/">

          ← Back to overview

        </Link>

      </aside>

      {/* RIGHT AUTHENTICATION PANEL */}

      <section className="auth-panel">

        <h1>

          {copy[mode][0]}

        </h1>

        <p className="muted">

          {copy[mode][1]}

        </p>

        <form onSubmit={submit}>

          {/* ROUTE NOTICE (E.G. AFTER REGISTRATION OR RESEND) */}

          {routeNotice && (

            <div
              role="status"
              className="alert success"
            >

              {routeNotice}

            </div>

          )}

          {/* EMAIL OR TOKEN FIELD */}

          {challenge ? (

            <label>

              {mode === 'verify'

                ? '6-digit verification OTP code'

                : '6-digit reset OTP code'

              }

              <input

                type="text"

                inputMode="numeric"

                pattern="[0-9]*"

                maxLength={6}

                autoComplete="one-time-code"

                placeholder="123456"

                value={token}

                onChange={event =>
                  setToken(event.target.value.replace(/\D/g, '').slice(0, 6))
                }

                required

              />

            </label>

          ) : (

            <label>

              Email address

              <input

                type="email"

                autoComplete="email"

                placeholder="you@example.com"

                value={email}

                onChange={event =>
                  setEmail(event.target.value)
                }

                required

              />

            </label>

          )}

          {/* PASSWORD FIELD */}

          {needsPassword && (

            <label>

              {mode === 'verify'

                ? 'Registration password'

                : 'Password'

              }

              <input

                type="password"

                placeholder="Enter password"

                autoComplete={

                  mode === 'login' ||

                  mode === 'verify'

                    ? 'current-password'

                    : 'new-password'

                }

                minLength={

                  mode === 'login' ? 1 : 15

                }

                maxLength={128}

                value={password}

                onChange={event =>
                  setPassword(event.target.value)
                }

                required

              />

              {(

                mode === 'register' ||

                mode === 'reset'

              ) && (

                <small>

                  Password must contain at least 15 characters.

                </small>

              )}

            </label>

          )}

          {/* CONFIRM PASSWORD FIELD */}

          {mode === 'register' && (

            <label>

              Confirm password

              <input

                type="password"

                placeholder="Re-enter password"

                autoComplete="new-password"

                minLength={15}

                maxLength={128}

                value={confirmPassword}

                onChange={event =>

                  setConfirmPassword(
                    event.target.value
                  )

                }

                required

              />

            </label>

          )}

          {/* ERROR MESSAGE */}

          {error && (

            <div

              role="alert"

              className="alert error"

            >

              {error}

            </div>

          )}

          {/* SUCCESS MESSAGE */}

          {message && (

            <div

              role="status"

              className="alert success"

            >

              {message}

            </div>

          )}

          {/* SUBMIT BUTTON */}

          <button

            type="submit"

            className="primary"

            disabled={busy}

          >

            {busy

              ? 'Please wait...'

              : copy[mode][2]

            }

          </button>

        </form>

        {/* NAVIGATION LINKS */}

        <div className="auth-links">

          {mode !== 'login' && (

            <Link to="/login">

              Back to sign in

            </Link>

          )}

          {/* LOGIN PAGE LINKS */}

          {mode === 'login' && (

            <>

              <Link to="/register">

                Create an account

              </Link>

              <Link to="/forgot-password">

                Forgot password?

              </Link>

              <Link to="/resend-verification">

                Resend verification

              </Link>

            </>

          )}

          {/* REGISTRATION AND VERIFICATION LINKS */}

          {(

            mode === 'register' ||

            mode === 'verify'

          ) && (

            <Link to="/resend-verification">

              Request another verification code

            </Link>

          )}

        </div>

      </section>

    </div>

  );

}