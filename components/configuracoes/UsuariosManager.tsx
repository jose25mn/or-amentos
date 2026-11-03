"use client";

import { Role } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Avatar } from "@/components/ui/avatar";
import { createUsuarioAction, updateUsuarioAction } from "@/lib/actions/usuarios";
import { roleDescricoes, roleLabels } from "@/lib/labels";
import type { UsuarioListItem } from "@/types";

type NovoUsuario = { nome: string; email: string; senha: string; role: Role };

export function UsuariosManager({
  usuarios,
  currentUserId,
  limite,
}: {
  usuarios: UsuarioListItem[];
  currentUserId: string;
  limite: number | null;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [isPending, startTransition] = useTransition();
  const form = useForm<NovoUsuario>({ defaultValues: { nome: "", email: "", senha: "", role: Role.VENDEDOR } });
  const ativos = usuarios.filter((u) => u.ativo).length;
  const noLimite = limite !== null && ativos >= limite;

  function criar(values: NovoUsuario) {
    startTransition(async () => {
      const resultado = await createUsuarioAction(values);
      if (!resultado.ok) {
        toast.error(resultado.erro);
        return;
      }
      toast.success("Pessoa adicionada. Passe o e-mail e a senha para ela entrar.");
      form.reset();
      setAberto(false);
      router.refresh();
    });
  }

  function atualizar(userId: string, role: Role, ativo: boolean) {
    startTransition(async () => {
      const resultado = await updateUsuarioAction(userId, { role, ativo });
      if (!resultado.ok) toast.error(resultado.erro);
      else toast.success("Acesso atualizado.");
      router.refresh();
    });
  }

  return (
    <section className="rounded-[10px] border bg-[var(--card)]">
      <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Equipe</h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            {limite === null ? `${ativos} ${ativos === 1 ? "pessoa ativa" : "pessoas ativas"}` : `${ativos} de ${limite} pessoas no seu plano`}
          </p>
        </div>
        <Button onClick={() => setAberto(true)} disabled={noLimite}>
          Adicionar pessoa
        </Button>
      </div>
      <ul className="mt-4 divide-y border-t">
        {usuarios.map((usuario) => {
          const eu = usuario.id === currentUserId;
          return (
            <li key={usuario.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_200px_140px] sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={usuario.nome} />
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {usuario.nome} {eu ? <span className="text-sm font-normal text-[var(--muted-foreground)]">(você)</span> : null}
                  </p>
                  <p className="truncate text-sm text-[var(--muted-foreground)]">{usuario.email}</p>
                </div>
              </div>
              <Select
                aria-label={`Papel de ${usuario.nome}`}
                defaultValue={usuario.role}
                disabled={eu || isPending}
                onChange={(event) => atualizar(usuario.id, event.target.value as Role, usuario.ativo)}
              >
                {Object.values(Role).map((role) => (
                  <option key={role} value={role}>
                    {roleLabels[role]}
                  </option>
                ))}
              </Select>
              {eu ? (
                <Badge tom="verde" className="justify-self-start">Ativo</Badge>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => atualizar(usuario.id, usuario.role, !usuario.ativo)}
                >
                  {usuario.ativo ? "Desativar acesso" : "Reativar acesso"}
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <Dialog open={aberto} onClose={() => setAberto(false)} title="Adicionar pessoa à equipe">
        <form className="space-y-4" onSubmit={form.handleSubmit(criar)}>
          <div>
            <Label htmlFor="u-nome" required>
              Nome
            </Label>
            <Input id="u-nome" {...form.register("nome", { required: "Informe o nome" })} />
            <FieldError message={form.formState.errors.nome?.message} />
          </div>
          <div>
            <Label htmlFor="u-email" required>
              E-mail
            </Label>
            <Input id="u-email" type="email" {...form.register("email", { required: "Informe o e-mail" })} />
            <FieldError message={form.formState.errors.email?.message} />
          </div>
          <div>
            <Label htmlFor="u-senha" required>
              Senha inicial
            </Label>
            <Input id="u-senha" type="text" autoComplete="off" {...form.register("senha", { minLength: { value: 8, message: "Mínimo de 8 caracteres" } })} />
            <FieldError message={form.formState.errors.senha?.message} />
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">O que essa pessoa pode fazer</legend>
            <div className="space-y-1.5">
              {Object.values(Role).map((role) => (
                <label key={role} className="flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2 has-[:checked]:border-[var(--primary)] has-[:checked]:bg-[var(--primary-soft)]">
                  <input type="radio" value={role} className="mt-1 accent-[var(--primary)]" {...form.register("role")} />
                  <span>
                    <span className="block text-sm font-medium">{roleLabels[role]}</span>
                    <span className="block text-xs text-[var(--muted-foreground)]">{roleDescricoes[role]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              Adicionar
            </Button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
