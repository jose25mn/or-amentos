"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Role } from "@prisma/client";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { roleLabels } from "@/lib/data";
import { createUsuarioAction, updateUsuarioAction } from "@/lib/actions/usuarios";
import type { UsuarioListItem } from "@/types";

const userSchema = z.object({
  nome: z.string().min(2),
  email: z.string().email(),
  senha: z.string().min(6),
  role: z.nativeEnum(Role),
});

export function UsuariosManager({
  usuarios,
  currentUserId,
}: {
  usuarios: UsuarioListItem[];
  currentUserId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    mode: "onChange",
    defaultValues: {
      nome: "",
      email: "",
      senha: "",
      role: Role.VIEWER,
    },
  });

  function create(values: z.infer<typeof userSchema>) {
    startTransition(async () => {
      try {
        await createUsuarioAction(values);
        toast.success("Usuário criado.");
        form.reset();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao criar usuário.");
      }
    });
  }

  function update(userId: string, role: Role, ativo: boolean) {
    startTransition(async () => {
      try {
        await updateUsuarioAction(userId, { role, ativo });
        toast.success("Usuário atualizado.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erro ao atualizar usuário.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Novo usuário</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-4" onSubmit={form.handleSubmit(create)}>
            <div>
              <Label required>Nome</Label>
              <Input {...form.register("nome")} />
            </div>
            <div>
              <Label required>E-mail</Label>
              <Input type="email" {...form.register("email")} />
            </div>
            <div>
              <Label required>Senha temporária</Label>
              <Input type="password" {...form.register("senha")} />
            </div>
            <div>
              <Label required>Role</Label>
              <Select {...form.register("role")}>
                {Object.values(Role).map((role) => (
                  <option key={role} value={role}>
                    {roleLabels[role]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-4">
              <Button type="submit" disabled={isPending}>
                Criar usuário
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Usuários cadastrados</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {usuarios.map((usuario) => (
            <div key={usuario.id} className="grid gap-3 rounded-xl border p-4 md:grid-cols-5 md:items-center">
              <div>
                <p className="font-medium">{usuario.nome}</p>
                <p className="text-sm text-[var(--muted-foreground)]">{usuario.email}</p>
              </div>
              <Select defaultValue={usuario.role} onChange={(event) => update(usuario.id, event.target.value as Role, usuario.ativo)}>
                {Object.values(Role).map((role) => (
                  <option key={role} value={role}>
                    {roleLabels[role]}
                  </option>
                ))}
              </Select>
              <Select
                defaultValue={usuario.ativo ? "true" : "false"}
                disabled={usuario.id === currentUserId}
                onChange={(event) => update(usuario.id, usuario.role, event.target.value === "true")}
              >
                <option value="true">Ativo</option>
                <option value="false">Inativo</option>
              </Select>
              <p className="text-sm">{roleLabels[usuario.role]}</p>
              <p className="text-sm text-[var(--muted-foreground)]">{usuario.ativo ? "Ativo" : "Inativo"}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
