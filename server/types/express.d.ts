import type { User } from "../models/user.model.ts";

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware. */
      user?: User;
      /** The raw session token from the cookie, set by the authenticate middleware. */
      sessionToken?: string;
    }
  }
}

export {};
