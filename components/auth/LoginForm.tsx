"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";

type Values = { email: string; senha: string };

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [erro, setErro] = useState<string | null>(null);
  const form = useForm<Values>({ defaultValues: { email: params.get("email") ?? "", senha: "" } });

  async function onSubmit(values: Values) {
    setErro(null);
    const result = await signIn("credentials", { ...values, redirect: false });
    if (!result || result.error) {
      setErro("E-mail ou senha incorretos.");
      return;
    }
    const volta = params.get("volta");
    router.push(volta && volta.startsWith("/") && !volta.startsWith("//") ? volta : "/painel");
    router.refresh();
  }

  return (
    <>
      <h1 className="text-[28px] font-bold">Entrar</h1>
      <p className="mt-1 text-[15px] text-[var(--muted-foreground)]">Use o e-mail e a senha da sua conta.</p>
      <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <div>
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" autoFocus {...form.register("email", { required: "Informe o e-mail" })} />
          <FieldError message={form.formState.errors.email?.message} />
        </div>
        <div>
          <Label htmlFor="senha">Senha</Label>
          <Input id="senha" type="password" autoComplete="current-password" {...form.register("senha", { required: "Informe a senha" })} />
          <FieldError message={form.formState.errors.senha?.message} />
        </div>
        {erro ? <p className="rounded-md bg-[var(--destructive-soft)] px-3 py-2 text-sm text-[var(--destructive)]" role="alert">{erro}</p> : null}
        <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Entrando…" : "Entrar"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-[var(--muted-foreground)]">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-[var(--primary)] hover:underline">
          Teste grátis por 14 dias
        </Link>
      </p>
      <p className="mt-2 text-sm text-[var(--muted-foreground)]">Esqueceu a senha? Peça para o administrador da sua empresa criar uma nova.</p>
    </>
  );
}
