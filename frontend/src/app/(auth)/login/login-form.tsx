"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Package } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIsClient } from "@/hooks/use-is-client";
import { ApiError } from "@/lib/api/errors";
import { useAuth } from "@/providers/auth-provider";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const { login, status } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const hydrated = useIsClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (status === "authenticated") {
      const next = searchParams.get("next");
      const destination =
        next && next.startsWith("/") && !next.startsWith("/login") ? next : "/";
      router.replace(destination);
    }
  }, [status, router, searchParams]);

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    setSubmitting(true);
    try {
      await login(values.email, values.password);
      const next = searchParams.get("next");
      const destination =
        next && next.startsWith("/") && !next.startsWith("/login") ? next : "/";
      router.replace(destination);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setFormError("E-mail ou senha incorretos.");
      } else if (e instanceof ApiError && e.status === 429) {
        setFormError("Muitas tentativas. Aguarde um momento e tente novamente.");
      } else if (e instanceof ApiError && e.status === 0) {
        setFormError("Servidor indisponível. Tente novamente.");
      } else {
        setFormError("Não foi possível entrar. Tente novamente.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-muted text-accent">
          <Package className="size-8" aria-hidden />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Stock<span className="text-accent">Core</span>
        </h1>
        <p className="max-w-sm text-sm text-muted">
          Acesse sua conta para gerenciar o estoque com segurança.
        </p>
      </div>

      <Card className="w-full max-w-md border-border shadow-lg">
        <CardContent className="p-6 sm:p-8">
          <form
            method="post"
            action="/login"
            noValidate
            data-hydrated={hydrated ? "true" : "false"}
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit(onSubmit)(event);
            }}
            className="space-y-5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-danger">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-10"
                  {...register("password")}
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:bg-muted-bg"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p className="text-xs text-danger">{errors.password.message}</p>
              ) : null}
            </div>

            {formError ? (
              <p className="rounded-lg border border-danger/30 bg-danger-muted px-3 py-2 text-sm text-danger">
                {formError}
              </p>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              isLoading={submitting}
              disabled={!hydrated || submitting}
            >
              {submitting ? "Entrando…" : "Entrar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
