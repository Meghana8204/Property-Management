import type { RequestHandler } from "express";
import { AppError } from "../../common/errors.js";
import type { AuthService } from "./service.js";

export function requireAuthentication(
  authService: AuthService
): RequestHandler {
  return async (req, res, next) => {
    const header = req.get("authorization");
    const match = header?.match(/^Bearer ([^\s]+)$/i);

    if (!match?.[1]) {
      throw new AppError(
        401,
        "AUTH_REQUIRED",
        "Authentication required"
      );
    }

    const account = await authService.authenticate(match[1]);

    res.locals.account = account;

    next();
  };
}