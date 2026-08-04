import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { isLoginBlocked, recordLoginAttempt } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation/auth";

// Compared against when the email is unknown, so timing doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        if (await isLoginBlocked(email)) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
        const success = Boolean(user && user.active && passwordOk);
        await recordLoginAttempt(email, success);
        if (!success || !user) return null;

        return { id: user.id };
      },
    }),
  ],
  callbacks: {
    // The token carries only the user id. Role, branch and active state are re-read
    // from the database on every request (see lib/auth/authz.ts).
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
