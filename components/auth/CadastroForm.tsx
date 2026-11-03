"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FieldHint, Label } from "@/components/ui/label";
import { cadastrarEmpresaAction } from "@/lib/actions/conta";
import { TRIAL_DIAS } from "@/lib/brand";

type Values = { empresa: string; nome: string; email: string; senha: string };

export function CadastroForm() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();
  const form = useForm<Values>({ defaultValues: { empresa: "", nome: "", email: "", senha: "" } });

  function onSubmit(values: Values) {
    setErro(null);
    startTransition(async () => {
      const resultado = await cadastrarEmpresaAction(values);
      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      const login = await signIn("credentials", { email: values.email, senha: values.senha, redirect: false });
      if (!login || login.error) {
        router.push(`/login?email=${encodeURIComponent(values.email)}`);
        return;
      }
      router.push("/painel");
      router.refresh();
    });
  }

  return (
    <>
      <h1 className="text-[28px] font-bold">Criar conta</h1>
      <p className="mt-1 text-[15px] text-[var(--muted-foreground)]">{TRIAL_DIAS} dias grátis. Não pedimos cartão.</p>
      <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <div>
          <Label htmlFor="empresa">Nome da empresa</Label>
          <Input id="empresa" autoComplete="organization" autoFocus {...form.register("empresa", { required: "Informe o nome da empresa" })} />
          <FieldError message={form.formState.errors.empresa?.message} />
        </div>
        <div>
          <Label htmlFor="nome">Seu nome</Label>
          <Input id="nome" autoComplete="name" {...form.register("nome", { required: "Informe seu nome" })} />
          <FieldError message={form.formState.errors.nome?.message} />
        </div>
        <div>
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" {...form.register("email", { required: "Informe o e-mail" })} />
          <FieldError message={form.formState.errors.email?.message} />
        </div>
        <div>
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            type="password"
            autoComplete="new-password"
            {...form.register("senha", { minLength: { value: 8, message: "Use pelo menos 8 caracteres" } })}
          />
          {form.formState.errors.senha ? <FieldError message={form.formState.errors.senha.message} /> : <FieldHint>Pelo menos 8 caracteres.</FieldHint>}
        </div>
        {erro ? <p className="rounded-md bg-[var(--destructive-soft)] px-3 py-2 text-sm text-[var(--destructive)]" role="alert">{erro}</p> : null}
        <Button type="submit" size="lg" className="w-full" disabled={pendente}>
          {pendente ? "Criando sua conta…" : "Criar conta grátis"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-[var(--muted-foreground)]">
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold text-[var(--primary)] hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
