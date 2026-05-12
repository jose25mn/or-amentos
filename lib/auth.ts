import bcrypt from "bcrypt";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { prisma } from "@/lib/prisma";

export const { handlers, signIn, signOut, auth } = NextAuth({
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-mail", type: "email" },
        senha: { label: "Senha", type: "password" },
      },
      authorize: async (credentials) => {
        const email = String(credentials?.email ?? "");
        const senha = String(credentials?.senha ?? "");

        const usuario = await prisma.usuario.findUnique({
          where: { email },
        });

        if (!usuario || !usuario.ativo) {
          throw new Error("E-mail ou senha incorretos");
        }

        const senhaValida = await bcrypt.compare(senha, usuario.senhaHash);
        if (!senhaValida) {
          throw new Error("E-mail ou senha incorretos");
        }

        return {
          id: usuario.id,
          name: usuario.nome,
          email: usuario.email,
          role: usuario.role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = String(user.id);
        token.role = user.role;
        token.name = user.name ?? "";
        token.email = user.email ?? "";
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id);
        session.user.name = String(token.name);
        session.user.email = String(token.email);
        session.user.role = token.role as "ADMIN" | "COMPRADOR" | "VENDEDOR" | "VIEWER";
      }
      return session;
    },
    authorized({ auth, request }) {
      const isAuthenticated = !!auth?.user;
      const pathname = request.nextUrl.pathname;
      if (pathname === "/login") return true;
      return isAuthenticated;
    },
  },
  trustHost: true,
});

export async function requireUser() {
  const session = await auth();
  return session?.user ?? null;
}
