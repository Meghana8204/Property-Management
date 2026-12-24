# Auth v1 contract

Base /api/v1/auth. POST requests require configured web Origin and JSON. Session tokens stay out of response logs. Web clients hold access token in memory and use same-site HttpOnly refresh cookie with credentialed calls. All successes return { success: true, data, meta: { requestId } }; errors include error.code, message and optional validation fields. Auth responses carry Cache-Control: no-store.

| Method | Path | JSON / credentials | Result |
|---|---|---|---|
| POST | /register | email | 202 generic; email challenge |
| POST | /verify-email | token, password | 200; verifies address and establishes password |
| POST | /resend-verification | email | 202 generic; replaces previous challenge |
| POST | /login | email, password | 200 accessToken, account{id,email}; refresh cookie |
| POST | /refresh | refresh cookie | 200 new accessToken, account; rotated refresh cookie |
| POST | /logout | refresh cookie | 200; revoke session, clear cookie |
| POST | /forgot-password | email | 202 generic; reset challenge |
| POST | /reset-password | token, password | 200; one-time reset, credential version increment |
| GET | /me | Authorization: Bearer ACCESS_TOKEN | 200 id,email; verified active session required |

Registration is deliberately two-step to avoid publishing a usable credential before proving email control. Passwords: 15–128 characters; no arbitrary complexity rule or silent truncation. Verification tokens expire in 24 hours, reset tokens in 15 minutes, access JWTs in 10 minutes, refresh families in 7 days with at most 1000 rotations. These are **proposed** security defaults, not approved business policies. Server enforces absolute expiry even if a client's rotated cookie survives longer. Browser must coordinate refresh requests; replay of a consumed token revokes the family. Reauthenticate on failure.

JWT HS256 issuer and audience validated. Account credential version and persisted session checked on every protected call. Reset invalidates prior sessions. Passwords Argon2id hashed; random refresh and challenge secrets stored only as SHA-256 hashes. SMTP sends email links with secrets in fragments. Successful email delivery is not guaranteed; use resend if needed.

Validation failures 422; malformed JSON 400; unsupported route 404; challenge expired/invalid 400; invalid credentials/session 401; origin failure 403; body limit 413; rate limit 429; internal error 500. No field for public role assignment.

The initial API is web-only. Mobile authentication and staff MFA require later approved design and implementation. See status and production gate.
