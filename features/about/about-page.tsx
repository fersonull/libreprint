"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, ExternalLink, Globe, HardDrive, Scale, Smartphone, Terminal } from "lucide-react";
import { CounterBell, FoundStub, PrinterScene, StatusPlates } from "@/shared/components/illustrations";
import { InstallCta } from "@/shared/components/install-cta";
import { LibrePrintLogo } from "@/shared/components/logo";
import { Navbar } from "@/shared/components/navbar";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";

const INSTALL_CMD = "iwr -useb https://raw.githubusercontent.com/fersonull/libreprint/main/scripts/install.ps1 | iex";
const REPO_URL = "https://github.com/fersonull/libreprint";

const OWNER_CLI_KEYS = [
  { cmd: "libreprint start / stop / restart", descKey: "about_cli_start_desc" },
  { cmd: "libreprint status", descKey: "about_cli_status_desc" },
  { cmd: "libreprint doctor", descKey: "about_cli_doctor_desc" },
  { cmd: "libreprint update", descKey: "about_cli_update_desc" },
  { cmd: "libreprint shop / remove", descKey: "about_cli_shop_desc" },
  { cmd: "libreprint autostart on", descKey: "about_cli_autostart_desc" },
  { cmd: "libreprint logs", descKey: "about_cli_logs_desc" },
] as const;

const STAFF_FEATURE_KEYS = [
  "about_staff_feat_1",
  "about_staff_feat_2",
  "about_staff_feat_3",
  "about_staff_feat_4",
  "about_staff_feat_5",
  "about_staff_feat_6",
] as const;

function StepCard({ step, title, body }: { step: number; title: string; body: string }) {
  return (
    <li className="rounded-xl bg-card p-5">
      <div className="mb-3 inline-flex size-7 items-center justify-center rounded-full bg-field text-xs font-bold text-foreground">
        {step}
      </div>
      <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">{body}</p>
    </li>
  );
}

function CopyInstallBox() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
    } catch {
      const area = document.createElement("textarea");
      area.value = INSTALL_CMD;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="size-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-[15px] font-semibold text-foreground">{t("about_install_heading")}</h3>
        </div>
        <span className="text-xs font-medium text-muted-foreground">{t("about_install_reqs")}</span>
      </div>

      <div className="mt-3 flex flex-col gap-3 rounded-lg bg-field p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <code className="overflow-x-auto text-[13px] leading-relaxed text-foreground select-all">
          {INSTALL_CMD}
        </code>
        <Button type="button" onClick={copyCommand} className="h-11 shrink-0 sm:h-9">
          {copied ? <Check data-icon="inline-start" aria-hidden="true" /> : <Copy data-icon="inline-start" aria-hidden="true" />}
          {t(copied ? "about_copied" : "about_copy_cmd")}
        </Button>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-pretty text-muted-foreground">{t("about_install_note")}</p>
    </div>
  );
}

/**
 * Public landing page explaining libreprint, customer workflow/PWA install,
 * and Windows shop setup/CLI usage.
 */
export function AboutPage() {
  const { t } = useI18n();
  const shop = useShop();

  const pillars = [
    { Icon: HardDrive, title: t("about_pillar_local_title"), body: t("about_pillar_local_body") },
    { Icon: Globe, title: t("about_pillar_access_title"), body: t("about_pillar_access_body") },
    { Icon: Scale, title: t("about_pillar_open_title"), body: t("about_pillar_open_body") },
  ];

  const customerSteps = [
    { title: t("about_cust_step_1_title"), body: t("about_cust_step_1_body") },
    { title: t("about_cust_step_2_title"), body: t("about_cust_step_2_body") },
    { title: t("about_cust_step_3_title"), body: t("about_cust_step_3_body") },
  ];

  const ownerSteps = [
    { title: t("about_owner_step_1_title"), body: t("about_owner_step_1_body") },
    { title: t("about_owner_step_2_title"), body: t("about_owner_step_2_body") },
    { title: t("about_owner_step_3_title"), body: t("about_owner_step_3_body") },
    { title: t("about_owner_step_4_title"), body: t("about_owner_step_4_body") },
  ];

  return (
    <div className="flex min-h-dvh flex-col text-foreground">
      <Navbar currentPath="/about" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        {/* Hero */}
        <section className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div>
            <p className="inline-flex items-center rounded-full bg-field px-3 py-1 text-xs font-semibold text-muted-foreground">
              {t("about_eyebrow")}
            </p>
            <h1 className="mt-4 text-3xl leading-[1.1] font-[650] tracking-[-0.025em] text-balance sm:text-[42px]">
              {t("about_hero_before")}
              <span className="marker text-foreground">{t("about_hero_mark")}</span>
              {t("about_hero_after")}
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base">
              {t("about_hero_body")}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild className="h-11 px-5">
                <Link href={shop.uploadHref}>
                  {t(shop.noShop ? "about_cta_customer_site" : "about_cta_customer_shop")}
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 px-5">
                <a href="#shop-owners">{t("about_cta_owners")}</a>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-muted-foreground">{t("about_preview_code_label")}</span>
              <span className="marker text-base font-bold tracking-tight text-foreground">PQ-481920</span>
            </div>
            <PrinterScene active className="mx-auto my-3 w-full max-w-[200px]" />
            <StatusPlates
              stage="printing"
              labels={{
                queued: t("stage_queued"),
                printing: t("stage_printing"),
                done: t("stage_done"),
              }}
            />
          </div>
        </section>

        {/* Value pillars */}
        <section className="mt-12 grid gap-3 sm:grid-cols-3">
          {pillars.map(({ Icon, title, body }) => (
            <div key={title} className="rounded-xl bg-card p-5">
              <Icon className="mb-3 size-5 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-[15px] font-semibold text-foreground">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>

        {/* For customers */}
        <section id="customers" className="mt-16 scroll-mt-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">{t("about_customers_eyebrow")}</p>
              <h2 className="mt-1 text-2xl font-[650] tracking-[-0.02em] sm:text-3xl">{t("about_customers_title")}</h2>
              <p className="mt-2 max-w-xl text-[15px] text-pretty text-muted-foreground">{t("about_customers_subtitle")}</p>
            </div>
            <FoundStub className="w-28 shrink-0 self-start sm:w-32 sm:self-end" />
          </div>

          <ol className="mt-6 grid gap-3 md:grid-cols-3">
            {customerSteps.map((item, i) => (
              <StepCard key={i} step={i + 1} title={item.title} body={item.body} />
            ))}
          </ol>

          <div className="mt-4 rounded-xl bg-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <Smartphone className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold text-foreground">{t("about_pwa_title")}</h3>
                <p className="mt-1 text-sm text-pretty text-muted-foreground">{t("about_pwa_body")}</p>
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  <li className="rounded-lg bg-field px-3 py-2 text-pretty">{t("about_pwa_android")}</li>
                  <li className="rounded-lg bg-field px-3 py-2 text-pretty">{t("about_pwa_ios")}</li>
                </ul>
              </div>
            </div>
            <InstallCta className="mt-4 bg-field!" />
          </div>

          {!shop.noShop && (
            <div className="mt-4 flex justify-start">
              <Link
                href={shop.howToHref}
                className="inline-flex items-center gap-1.5 py-1 text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {t("about_see_guide")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* For shop owners */}
        <section id="shop-owners" className="mt-16 scroll-mt-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">{t("about_owners_eyebrow")}</p>
              <h2 className="mt-1 text-2xl font-[650] tracking-[-0.02em] sm:text-3xl">{t("about_owners_title")}</h2>
              <p className="mt-2 max-w-xl text-[15px] text-pretty text-muted-foreground">{t("about_owners_subtitle")}</p>
            </div>
            <CounterBell className="w-28 shrink-0 self-start sm:w-32 sm:self-end" />
          </div>

          <div className="mt-6">
            <CopyInstallBox />
          </div>

          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {ownerSteps.map((item, i) => (
              <StepCard key={i} step={i + 1} title={item.title} body={item.body} />
            ))}
          </ol>

          <div className="mt-4 rounded-xl bg-card p-5 sm:p-6">
            <h3 className="text-[15px] font-semibold text-foreground">{t("about_cli_title")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("about_cli_hint")}</p>
            <dl className="mt-4 divide-y divide-border/70">
              {OWNER_CLI_KEYS.map(({ cmd, descKey }) => (
                <div key={cmd} className="grid gap-1 py-2.5 sm:grid-cols-[240px_1fr] sm:items-baseline sm:gap-4">
                  <dt className="text-[13px] font-semibold text-foreground">
                    <code className="rounded bg-field px-2 py-0.5">{cmd}</code>
                  </dt>
                  <dd className="text-sm text-muted-foreground">{t(descKey)}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-4 rounded-xl bg-card p-5 sm:p-6">
            <h3 className="text-[15px] font-semibold text-foreground">{t("about_staff_features_title")}</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {STAFF_FEATURE_KEYS.map((key) => (
                <li key={key} className="flex items-center gap-2 rounded-lg bg-field px-3 py-2 text-sm text-foreground">
                  <Check className="size-4 shrink-0 text-paint-ink" aria-hidden="true" />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted-foreground">
          <div className="flex flex-wrap items-center gap-3">
            <LibrePrintLogo size={20} />
            <span>{t("about_footer_license")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href={shop.uploadHref} className="hover:text-foreground">
              {t(shop.noShop ? "about_cta_customer_site" : "about_cta_customer_shop")}
            </Link>
            <Link href={shop.settingsHref} className="hover:text-foreground">
              {t("settings_title")}
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              {t("about_footer_github")}
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
