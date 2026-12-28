import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id?: string;
      role?: string;
      /** One-way fingerprint, useless on its own — see server/auth/password-stamp.ts. */
      stamp?: string;
    };
  }

  interface User {
    role?: string;
    stamp?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: string;
    stamp?: string;
  }
}
