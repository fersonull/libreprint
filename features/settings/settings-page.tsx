"use client";

import Link from "next/link";
import { ArrowRight, Monitor, Moon, Sun } from "lucide-react";
import { InstallCta } from "@/shared/components/install-cta";
import { Navbar } from "@/shared/components/navbar";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { LANGUAGES, useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";
import { useTheme } from "@/shared/lib/theme";

export function SettingsPage() {
  const { t, lang, setLang } = useI18n();
  const { aboutHref } = useShop();
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/settings" />
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-12 sm:pt-12">
        <h1 className="mb-8 text-[22px] font-[650] tracking-[-0.02em]">{t("settings_title")}</h1>

        <h2 className="mb-2 text-sm font-semibold">{t("settings_language")}</h2>
        <SegmentedToggle
          label={t("settings_language")}
          value={lang}
          onChange={setLang}
          options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
        />

        <h2 className="mt-8 mb-2 text-sm font-semibold">{t("settings_theme")}</h2>
        <SegmentedToggle
          label={t("settings_theme")}
          value={theme}
          onChange={setTheme}
          options={[
            { value: "light", label: t("theme_light"), icon: Sun },
            { value: "dark", label: t("theme_dark"), icon: Moon },
            { value: "system", label: t("theme_system"), icon: Monitor },
          ]}
        />

        <InstallCta className="mt-8" />

        <Link
          href={aboutHref}
          className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-card px-4 py-3.5 transition-colors hover:bg-accent"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{t("about_settings_title")}</p>
            <p className="text-[13px] text-pretty text-muted-foreground">{t("about_settings_body")}</p>
          </div>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </main>
    </div>
  );
}
