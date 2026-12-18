"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { InstallCta } from "@/shared/components/install-cta";
import { Navbar } from "@/shared/components/navbar";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { LANGUAGES, useI18n } from "@/shared/lib/i18n";
import { useTheme } from "@/shared/lib/theme";

export function SettingsPage() {
  const { t, lang, setLang } = useI18n();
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
      </main>
    </div>
  );
}
