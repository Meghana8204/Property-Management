import type {
  Account,
  AuthResult,
  ApiResponse
} from '@gpmp/shared-types';

// API error handling

export class ApiClientError extends Error {

  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {

    super(message);

    this.name = 'ApiClientError';

  }

}

// Create API client

export function createApiClient(baseUrl: string) {

  const root =
    baseUrl.replace(/\/$/, '') + '/api/v1/auth';

  // Common HTTP request handler

  async function call<T>(
    path: string,
    body?: unknown,
    accessToken?: string
  ): Promise<T> {

    const headers: Record<string, string> = {
      Accept: 'application/json'
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (accessToken) {
      headers.Authorization = 'Bearer ' + accessToken;
    }

    let response: Response;

    try {

      response = await fetch(root + path, {

        method:
          body === undefined ? 'GET' : 'POST',

        credentials: 'include',

        headers,

        ...(body !== undefined
          ? { body: JSON.stringify(body) }
          : {})

      });

    } catch {

      throw new ApiClientError(
        0,
        'NETWORK_ERROR',
        'Cannot connect to the backend. Check the API server.'
      );

    }

    let parsed: ApiResponse<T>;

    try {

      parsed =
        await response.json() as ApiResponse<T>;

    } catch {

      throw new ApiClientError(
        response.status,
        'INVALID_RESPONSE',
        'Unexpected API response.'
      );

    }

    if (!parsed.success) {

      throw new ApiClientError(
        response.status,
        parsed.error.code,
        parsed.error.message
      );

    }

    if (!response.ok) {

      throw new ApiClientError(
        response.status,
        'HTTP_ERROR',
        'Request failed.'
      );

    }

    return parsed.data;

  }

  // Authentication API methods

  return {

    // 1. Register account - UPDATED

    register: (
      email: string,
      password: string,
      confirmPassword: string
    ) =>

      call<{ message: string }>(
        '/register',
        {
          email,
          password,
          confirmPassword
        }
      ),

    // 2. Verify email - UPDATED

    verify: (
      token: string,
      password?: string
    ) =>

      call<{ message: string }>(
        '/verify-email',
        {
          token,

          ...(password === undefined
            ? {}
            : { password })
        }
      ),

    // 3. Resend verification email

    resend: (
      email: string
    ) =>

      call<{ message: string }>(
        '/resend-verification',
        { email }
      ),

    // 4. Forgot password

    forgot: (
      email: string
    ) =>

      call<{ message: string }>(
        '/forgot-password',
        { email }
      ),

    // 5. Reset password

    reset: (
      token: string,
      password: string
    ) =>

      call<{ message: string }>(
        '/reset-password',
        {
          token,
          password
        }
      ),

    // 6. Login

    login: (
      email: string,
      password: string
    ) =>

      call<AuthResult>(
        '/login',
        {
          email,
          password
        }
      ),

    // 7. Refresh authentication session

    refresh: () =>

      call<AuthResult>(
        '/refresh',
        {}
      ),

    // 8. Logout

    logout: () =>

      call<{ message: string }>(
        '/logout',
        {}
      ),

    // 9. Get authenticated account

    me: (
      token: string
    ) =>

      call<Account>(
        '/me',
        undefined,
        token
      )

  };

}