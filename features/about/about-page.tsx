"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowRight, ExternalLink } from "lucide-react";
import { FoundStub } from "@/shared/components/illustrations";
import { InstallCta } from "@/shared/components/install-cta";
import { LibrePrintLogo } from "@/shared/components/logo";
import { Navbar } from "@/shared/components/navbar";
import { SegmentedToggle } from "@/shared/components/segmented-toggle";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";
import { HeroStage } from "./hero-stage";
import { EASE_OUT, Reveal, ScrollProgressBar, StaggerGroup, StaggerItem } from "./motion-primitives";
import { OwnerConsole } from "./owner-console";

const REPO_URL = "https://github.com/fersonull/libreprint";

/**
 * Landing page explaining what libreprint is, how customers upload and install
 * the PWA, and how shop owners install and run it on Windows.
 */
export function AboutPage() {
  const { t } = useI18n();
  const shop = useShop();
  const [pwaOs, setPwaOs] = useState<"android" | "ios">("android");

  const facts = [
    { title: t("about_pillar_local_title"), body: t("about_pillar_local_body") },
    { title: t("about_pillar_access_title"), body: t("about_pillar_access_body") },
    { title: t("about_pillar_open_title"), body: t("about_pillar_open_body") },
  ];

  const customerSteps = [
    { title: t("about_cust_step_1_title"), body: t("about_cust_step_1_body") },
    { title: t("about_cust_step_2_title"), body: t("about_cust_step_2_body") },
    { title: t("about_cust_step_3_title"), body: t("about_cust_step_3_body") },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col text-foreground">
        <ScrollProgressBar />
        <Navbar currentPath="/about" />

        <main className="flex-1">
          {/* Hero */}
          <section className="mx-auto w-full max-w-5xl px-4 pt-10 pb-8 sm:px-6 sm:pt-16 sm:pb-12">
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="max-w-3xl text-[clamp(2.25rem,5.5vw,3.9rem)] leading-[1.04] font-[650] tracking-[-0.035em] text-balance"
            >
              {t("about_hero_title")}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: EASE_OUT }}
              className="mt-4 max-w-xl text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base"
            >
              {t("about_hero_body")}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT }}
              className="mt-6 flex flex-wrap items-center gap-3"
            >
              <Button
                asChild
                className="h-11 px-6 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none"
              >
                <Link href={shop.uploadHref}>
                  {t(shop.noShop ? "about_cta_customer_site" : "about_cta_customer_shop")}
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 px-6 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none"
              >
                <a href="#shop-owners">{t("about_cta_owners")}</a>
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: EASE_OUT }}
              className="mt-10 sm:mt-12"
            >
              <HeroStage />
            </motion.div>
          </section>

          {/* Three hairline-separated product facts */}
          <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
            <StaggerGroup className="grid gap-8 sm:grid-cols-3">
              {facts.map((fact) => (
                <StaggerItem key={fact.title} className="border-t border-border pt-4">
                  <h2 className="text-[15px] font-semibold text-foreground">{fact.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">{fact.body}</p>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </section>

          {/* For customers */}
          <section
            id="customers"
            className="mx-auto w-full max-w-5xl scroll-mt-20 border-t border-border px-4 py-14 sm:px-6 sm:py-24"
          >
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
              <Reveal className="lg:sticky lg:top-24 lg:self-start">
                <p className="text-xs font-semibold text-muted-foreground">{t("about_customers_eyebrow")}</p>
                <h2 className="mt-2 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.08] font-[650] tracking-[-0.025em] text-balance">
                  {t("about_customers_title")}
                </h2>
                <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-pretty text-muted-foreground">
                  {t("about_customers_subtitle")}
                </p>
                <FoundStub className="mt-6 w-32" />
                {!shop.noShop && (
                  <Link
                    href={shop.howToHref}
                    className="mt-4 inline-flex items-center gap-1.5 py-1 text-sm font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                  >
                    {t("about_see_guide")}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                )}
              </Reveal>

              <div>
                <StaggerGroup as="ol" className="divide-y divide-border border-t border-border">
                  {customerSteps.map((step, i) => (
                    <StaggerItem as="li" key={i} className="grid grid-cols-[2.25rem_1fr] gap-3 py-5">
                      <span className="pt-0.5 text-xs font-semibold text-paint-ink">0{i + 1}</span>
                      <div>
                        <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">{step.body}</p>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerGroup>

                {/* Phone install block */}
                <Reveal delay={0.08} className="mt-6 rounded-2xl bg-card p-5 sm:p-6">
                  <h3 className="text-[15px] font-semibold text-foreground">{t("about_pwa_title")}</h3>
                  <p className="mt-1 text-sm text-pretty text-muted-foreground">{t("about_pwa_body")}</p>

                  <div className="mt-4 max-w-xs">
                    <SegmentedToggle
                      label={t("about_pwa_title")}
                      value={pwaOs}
                      onChange={setPwaOs}
                      options={[
                        { value: "android", label: t("about_pwa_tab_android") },
                        { value: "ios", label: t("about_pwa_tab_ios") },
                      ]}
                    />
                  </div>

                  <div className="mt-3 min-h-[3.25rem]">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={pwaOs}
                        initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="rounded-xl bg-field px-4 py-3 text-sm text-pretty text-foreground"
                      >
                        {t(pwaOs === "android" ? "about_pwa_android" : "about_pwa_ios")}
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  <InstallCta className="mt-3 bg-field!" />
                </Reveal>
              </div>
            </div>
          </section>

          {/* For shop owners: full-bleed inverted dark band */}
          <OwnerConsole />
        </main>

        {/* Quiet footer */}
        <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <LibrePrintLogo size={20} />
            <span>{t("about_footer_license")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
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
      </div>
    </MotionConfig>
  );
}
