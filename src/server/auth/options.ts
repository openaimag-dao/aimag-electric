import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { clientIp } from "@/lib/security/client-ip";
import { audit } from "@/server/audit";
import { verifyLogin } from "@/server/auth/login";

/** NextAuth hands `authorize` a plain header object, not a Headers instance. */
function ipFrom(headers: Record<string, unknown> | undefined): string {
  return clientIp({
    get: (name) => {
      const value = headers?.[name];
      return typeof value === "string" ? value : null;
    },
  });
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "E-mail",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Пароль", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials.password) return null;
        return verifyLogin(credentials.email, credentials.password, ipFrom(req.headers));
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.stamp = user.stamp;
      }
      return token;
    },
    // Identity only. The role here is what the account had at sign-in and is
    // for the client UI; server code asks currentUser(), which re-reads it.
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub;
        session.user.role = token.role;
        session.user.stamp = token.stamp;
      }
      return session;
    },
  },
  events: {
    // The session isn't readable yet (or any more) while these fire, so the
    // actor is passed from the event itself.
    async signIn({ user }) {
      await audit({
        action: "LOGIN",
        entity: "User",
        entityId: user.id,
        summary: `Вход: ${user.email}`,
        meta: { result: "ok" },
        actor: { id: user.id, email: user.email ?? null },
      });
    },
    async signOut({ token }) {
      await audit({
        action: "LOGOUT",
        entity: "User",
        entityId: token?.sub,
        summary: `Выход: ${token?.email ?? token?.sub ?? "unknown"}`,
        actor: token?.sub ? { id: token.sub, email: token.email ?? null } : null,
      });
    },
  },
};
