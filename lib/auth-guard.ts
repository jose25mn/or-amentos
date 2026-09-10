import { Role } from "@prisma/client";

import { auth } from "@/lib/auth";

export class AuthorizationError extends Error {
  constructor(
    message: string,
    public status: 401 | 403,
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

export const ALL_ROLES: Role[] = [Role.ADMIN, Role.COMPRADOR, Role.VENDEDOR, Role.VIEWER];
// Mesmas restricoes de menu aplicadas pelo middleware.
export const ROLES_COMPRAS: Role[] = [Role.ADMIN, Role.COMPRADOR, Role.VIEWER];
export const ROLES_ORCAMENTOS: Role[] = [Role.ADMIN, Role.VENDEDOR, Role.VIEWER];

// Server actions podem ser chamadas diretamente pelo navegador, entao cada uma
// precisa validar a sessao por conta propria, alem do middleware.
export async function requireRole(roles: Role[] = ALL_ROLES) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new AuthorizationError("Nao autenticado", 401);
  }
  if (!roles.includes(session.user.role)) {
    throw new AuthorizationError("Sem permissao para esta acao", 403);
  }
  return session.user;
}
