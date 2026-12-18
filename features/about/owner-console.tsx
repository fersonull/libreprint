"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Terminal } from "lucide-react";
import { CounterBell } from "@/shared/components/illustrations";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";
import { EASE_OUT, Reveal, StaggerGroup, StaggerItem } from "./motion-primitives";

const INSTALL_CMD = "iwr -useb https://raw.githubusercontent.com/fersonull/libreprint/main/scripts/install.ps1 | iex";

type CliEntry = {
  id: string;
  cmd: string;
  descKey:
    | "about_cli_status_desc"
    | "about_cli_doctor_desc"
    | "about_cli_start_desc"
    | "about_cli_update_desc"
    | "about_cli_shop_desc"
    | "about_cli_autostart_desc"
    | "about_cli_logs_desc";
  lines: { tone: "ok" | "warn" | "plain"; text: string }[];
};

const CLI_ENTRIES: CliEntry[] = [
  {
    id: "status",
    cmd: "libreprint status",
    descKey: "about_cli_status_desc",
    lines: [
      { tone: "plain", text: "libreprint status" },
      { tone: "ok", text: "[ OK ]  Shop app is running: http://localhost:1729/staff/dashboard" },
      { tone: "ok", text: "[ OK ]  Customers can reach it: https://myshop.shares.zrok.io" },
      { tone: "ok", text: "[ OK ]  Listed on the customer site" },
    ],
  },
  {
    id: "doctor",
    cmd: "libreprint doctor",
    descKey: "about_cli_doctor_desc",
    lines: [
      { tone: "plain", text: "Checking this shop computer" },
      { tone: "ok", text: "[ OK ]  Git 2.47.1  ·  Node.js 22.14.0  ·  Bun 1.4.4  ·  zrok 2.0.12" },
      { tone: "ok", text: "[ OK ]  Staff password is set" },
      { tone: "ok", text: "[ OK ]  Shop app answers on port 1729" },
      { tone: "ok", text: "Everything looks good." },
    ],
  },
  {
    id: "start",
    cmd: "libreprint start",
    descKey: "about_cli_start_desc",
    lines: [
      { tone: "plain", text: "Starting libreprint" },
      { tone: "ok", text: "Server is up." },
      { tone: "ok", text: "Public link started." },
      { tone: "plain", text: "Staff:      http://localhost:1729/staff/dashboard" },
      { tone: "plain", text: "Shop Wi-Fi: http://192.168.1.20:1729" },
    ],
  },
  {
    id: "update",
    cmd: "libreprint update",
    descKey: "about_cli_update_desc",
    lines: [
      { tone: "plain", text: "Updating libreprint" },
      { tone: "ok", text: "[ OK ]  libreprint stopped." },
      { tone: "ok", text: "[ OK ]  Updated." },
      { tone: "plain", text: "Building the latest version..." },
    ],
  },
  {
    id: "shop",
    cmd: "libreprint shop",
    descKey: "about_cli_shop_desc",
    lines: [
      { tone: "plain", text: "Ask for this shop to be listed on the customer site? (Y/n) y" },
      { tone: "ok", text: "[ OK ]  Request sent. The shop appears once the site manager approves it." },
    ],
  },
  {
    id: "autostart",
    cmd: "libreprint autostart on",
    descKey: "about_cli_autostart_desc",
    lines: [
      { tone: "ok", text: "[ OK ]  libreprint will start by itself when you sign in to Windows." },
    ],
  },
  {
    id: "logs",
    cmd: "libreprint logs",
    descKey: "about_cli_logs_desc",
    lines: [
      { tone: "plain", text: "server.log" },
      { tone: "plain", text: "▲ Next.js 16.4.6  - Local: http://localhost:1729" },
      { tone: "ok", text: "✓ Ready in 412ms" },
    ],
  },
];

const STAFF_FEATURE_KEYS = [
  "about_staff_feat_1",
  "about_staff_feat_2",
  "about_staff_feat_3",
  "about_staff_feat_4",
  "about_staff_feat_5",
  "about_staff_feat_6",
] as const;

// Dark-surface token overrides so CounterBell stays crisp against #101012.
const DARK_ILL_VARS = {
  "--ill-ink": "#a2a2aa",
  "--ill-fill": "#141416",
  "--ill-shade": "#232327",
  "--ill-line": "rgba(162, 162, 170, 0.45)",
  "--ill-accent": "#ffc83d",
  "--ill-accent-soft": "rgba(255, 200, 61, 0.35)",
} as CSSProperties;

const MONO_CLASS = "[font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace]";

/**
 * Full-bleed Starlink-inspired OLED-dark hardware/console band for shop owners:
 * telemetry readouts, copyable PowerShell installer, sliding-pill CLI previewer,
 * and 4-step setup timeline.
 */
export function OwnerConsole() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [selectedCli, setSelectedCli] = useState<string>("status");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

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

  const activeCli = CLI_ENTRIES.find((item) => item.id === selectedCli) ?? CLI_ENTRIES[0];
  const ownerSteps = [
    { title: t("about_owner_step_1_title"), body: t("about_owner_step_1_body") },
    { title: t("about_owner_step_2_title"), body: t("about_owner_step_2_body") },
    { title: t("about_owner_step_3_title"), body: t("about_owner_step_3_body") },
    { title: t("about_owner_step_4_title"), body: t("about_owner_step_4_body") },
  ];

  const telemetry = [
    { label: t("about_telemetry_port_label"), value: t("about_telemetry_port_val") },
    { label: t("about_telemetry_cloud_label"), value: t("about_telemetry_cloud_val") },
    { label: t("about_telemetry_limit_label"), value: t("about_telemetry_limit_val") },
  ];

  return (
    <section
      id="shop-owners"
      className="scroll-mt-16 bg-[#101012] py-16 text-[#f4f4f5] sm:py-24 dark:border-y dark:border-white/10 dark:bg-[#0d0d0f]"
    >
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        {/* Heading + CounterBell */}
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#a2a2aa]">{t("about_owners_eyebrow")}</p>
            <h2 className="mt-2 text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.08] font-[650] tracking-[-0.025em] text-balance">
              {t("about_owners_title")}
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-pretty text-[#a2a2aa]">
              {t("about_owners_subtitle")}
            </p>
          </div>
          <div style={DARK_ILL_VARS} className="shrink-0 self-start sm:self-end">
            <CounterBell className="w-28 sm:w-32" />
          </div>
        </Reveal>

        {/* Starlink-inspired tabular telemetry readout strip */}
        <StaggerGroup className="mt-8 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-[#141417]">
          {telemetry.map((item) => (
            <StaggerItem key={item.label} className="px-4 py-3.5 sm:px-6 sm:py-4">
              <p className="text-[11px] font-medium text-[#a2a2aa] sm:text-xs">{item.label}</p>
              <p className={`${MONO_CLASS} mt-1 text-lg font-semibold tracking-tight text-[#f4f4f5] sm:text-2xl`}>
                {item.value}
              </p>
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* One-line PowerShell installer */}
        <Reveal delay={0.05} className="mt-4 rounded-2xl border border-white/10 bg-[#17171a] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="size-4 text-[#ffc83d]" aria-hidden="true" />
              <h3 className="text-[15px] font-semibold text-[#f4f4f5]">{t("about_install_heading")}</h3>
            </div>
            <span className="text-xs text-[#a2a2aa]">{t("about_install_reqs")}</span>
          </div>

          <div className="mt-3.5 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0b0b0d] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <code className={`${MONO_CLASS} overflow-x-auto text-[13px] leading-relaxed text-[#f4f4f5] select-all`}>
              {INSTALL_CMD}
            </code>
            <Button
              type="button"
              onClick={copyCommand}
              className="h-11 shrink-0 bg-[#ffbe1a] px-4 font-semibold text-[#101012] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#ffc83d] active:scale-[0.97] motion-reduce:transition-none sm:h-9"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={copied ? "copied" : "copy"}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.14, ease: EASE_OUT }}
                  className="inline-flex items-center gap-1.5"
                >
                  {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                  {t(copied ? "about_copied" : "about_copy_cmd")}
                </motion.span>
              </AnimatePresence>
            </Button>
          </div>

          <p className="mt-3 text-[13px] leading-relaxed text-pretty text-[#a2a2aa]">{t("about_install_note")}</p>
        </Reveal>

        {/* Interactive CLI Previewer + 4-step sequence */}
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <Reveal>
            <h3 className="text-lg font-[650] tracking-[-0.015em] text-[#f4f4f5]">{t("about_cli_title")}</h3>
            <p className="mt-1 text-sm text-[#a2a2aa]">{t("about_cli_hint")}</p>

            <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label={t("about_console_hint")}>
              {CLI_ENTRIES.map((item) => {
                const active = item.id === activeCli.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCli(item.id)}
                    className={`${MONO_CLASS} relative h-9 rounded-full px-3 text-xs font-medium transition-colors duration-150 active:scale-[0.97] motion-reduce:transition-none ${
                      active ? "text-[#101012]" : "bg-[#1b1b1f] text-[#a2a2aa] hover:bg-[#232327] hover:text-[#f4f4f5]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="about-cli-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-[#f4f4f5]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{item.cmd}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-[#0b0b0d] p-4 sm:p-5" role="tabpanel">
              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
                <span className={`${MONO_CLASS} text-xs text-[#a2a2aa]`}>PS C:\&gt; {activeCli.cmd}</span>
                <span className="text-[11px] text-[#a2a2aa]">{t("about_console_hint")}</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.pre
                  key={activeCli.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className={`${MONO_CLASS} overflow-x-auto text-xs leading-6`}
                >
                  {activeCli.lines.map((line, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: idx * 0.035, ease: EASE_OUT }}
                      className={
                        line.tone === "ok"
                          ? "text-[#4ade80]"
                          : line.tone === "warn"
                            ? "text-[#ffc83d]"
                            : "text-[#d4d4d8]"
                      }
                    >
                      {line.text}
                    </motion.div>
                  ))}
                </motion.pre>
              </AnimatePresence>
              <p className="mt-3 border-t border-white/10 pt-3 text-sm text-pretty text-[#a2a2aa]">
                {t(activeCli.descKey)}
              </p>
            </div>
          </Reveal>

          {/* 4-step setup sequence */}
          <div>
            <StaggerGroup as="ol" className="divide-y divide-white/10 border-t border-white/10">
              {ownerSteps.map((step, i) => (
                <StaggerItem as="li" key={i} className="grid grid-cols-[2rem_1fr] gap-3 py-4">
                  <span className={`${MONO_CLASS} pt-0.5 text-xs font-semibold text-[#ffc83d]`}>
                    0{i + 1}
                  </span>
                  <div>
                    <h4 className="text-[15px] font-semibold text-[#f4f4f5]">{step.title}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-pretty text-[#a2a2aa]">{step.body}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>

            {/* Staff desk spec list */}
            <Reveal delay={0.08} className="mt-6 rounded-xl border border-white/10 bg-[#17171a] p-5">
              <h3 className="text-sm font-semibold text-[#f4f4f5]">{t("about_staff_features_title")}</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {STAFF_FEATURE_KEYS.map((key) => (
                  <li key={key} className="flex items-start gap-2 text-[13px] text-[#d4d4d8]">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-[#ffc83d]" aria-hidden="true" />
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
