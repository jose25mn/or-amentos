"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Zap } from "lucide-react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail valido"),
  senha: z.string().min(1, "Informe a senha"),
});

type LoginInput = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  const showDemoCredentials = process.env.NODE_ENV !== "production";

  async function onSubmit(values: LoginInput) {
    const result = await signIn("credentials", {
      ...values,
      redirect: false,
    });

    if (!result || result.error) {
      toast.error("E-mail ou senha incorretos");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main
      className="flex min-h-screen items-center justify-center p-4"
      style={{
        background:
          "radial-gradient(ellipse at top right, rgba(99,102,241,0.15), transparent 60%), radial-gradient(ellipse at bottom left, rgba(124,58,237,0.12), transparent 50%), #09090f",
      }}
    >
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 ring-1 ring-indigo-400/30">
            <Zap className="h-6 w-6 text-indigo-300" />
          </div>
          <div>
              <p className="text-lg font-semibold text-white">orçamento</p>
            <p className="text-sm text-indigo-300/60">Operacoes internas</p>
          </div>
        </div>

        <Card className="overflow-hidden border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl">
          <div className="border-b border-white/8 px-6 py-5">
            <h1 className="text-xl font-semibold text-white">Acesso interno</h1>
            <p className="mt-0.5 text-sm text-indigo-300/60">Entre com suas credenciais para continuar</p>
          </div>

          <CardContent className="space-y-5 p-6">
            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <Label required className="text-indigo-100/80">
                  E-mail
                </Label>
                <Input type="email" {...register("email")} className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus:border-indigo-500/60" />
                {errors.email ? <p className="mt-1 text-xs text-red-400">{errors.email.message}</p> : null}
              </div>
              <div>
                <Label required className="text-indigo-100/80">
                  Senha
                </Label>
                <Input type="password" {...register("senha")} className="border-white/10 bg-white/5 text-white placeholder:text-white/30 focus:border-indigo-500/60" />
                {errors.senha ? <p className="mt-1 text-xs text-red-400">{errors.senha.message}</p> : null}
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Entrando..." : "Entrar"}
              </Button>
            </form>

            {showDemoCredentials ? (
              <p className="text-sm text-indigo-300/50">
                Usuario seed: <strong className="text-indigo-200/70">admin@sistema.com</strong> / <strong className="text-indigo-200/70">admin123</strong>
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
