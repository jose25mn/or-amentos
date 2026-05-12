import { UsuariosManager } from "@/components/configuracoes/UsuariosManager";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ConfiguracoesPage() {
  const session = await auth();
  const usuarios = await prisma.usuario.findMany({
    select: {
      id: true,
      nome: true,
      email: true,
      role: true,
      ativo: true,
      criadoEm: true,
    },
    orderBy: { nome: "asc" },
  });

  return <UsuariosManager usuarios={usuarios} currentUserId={session!.user.id} />;
}
