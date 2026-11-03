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
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const senha = String(credentials?.senha ?? "");

        const usuario = await prisma.usuario.findUnique({
          where: { email },
          include: { empresa: { select: { id: true, nome: true } } },
        });

        if (!usuario || !usuario.ativo) return null;

        const senhaValida = await bcrypt.compare(senha, usuario.senhaHash);
        if (!senhaValida) return null;

        return {
          id: usuario.id,
          name: usuario.nome,
          email: usuario.email,
          role: usuario.role,
          empresaId: usuario.empresa.id,
          empresaNome: usuario.empresa.nome,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = String(user.id);
        token.role = user.role;
        token.name = user.name ?? "";
        token.email = user.email ?? "";
        token.empresaId = user.empresaId;
        token.empresaNome = user.empresaNome;
      }
      if (trigger === "update" && session?.empresaNome) {
        token.empresaNome = String(session.empresaNome);
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id);
        session.user.name = String(token.name);
        session.user.email = String(token.email);
        session.user.role = token.role;
        session.user.empresaId = String(token.empresaId);
        session.user.empresaNome = String(token.empresaNome ?? "");
      }
      return session;
    },
  },
  trustHost: true,
});
