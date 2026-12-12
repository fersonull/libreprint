"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CounterBell } from "@/shared/components/illustrations";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useI18n } from "@/shared/lib/i18n";
import { Loader2, AlertCircle, Eye, EyeOff } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "/staff/dashboard";
  const { t } = useI18n();

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!password) {
      setErrorMessage("Please enter the staff access password.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/staff/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Incorrect password.");
      }

      router.push(from);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setErrorMessage(msg);
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <div className="text-center">
        <CounterBell className="mx-auto h-24 w-auto" />
        <h1 className="mt-5 text-[22px] font-[650] tracking-[-0.02em] text-foreground">
          {t("sign_in_title")}
        </h1>
        <p className="mx-auto mt-2 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">{t("sign_in_subtitle")}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-7"
      >
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <label htmlFor="staffPassword" className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
          {t("password_label")}
        </label>
        <div className="relative">
          <Input
            id="staffPassword"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
            autoComplete="current-password"
            className="h-13 pr-14"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-1.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isLoading || !password}
          className="mt-4 w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Verifying…</span>
            </>
          ) : (
            <span>{t("sign_in_btn")}</span>
          )}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Default password: <code className="rounded-sm bg-field px-1.5 py-0.5 text-foreground">admin</code>
      </p>
    </div>
  );
}

