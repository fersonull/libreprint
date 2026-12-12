"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MousePointer2, RotateCcw } from "lucide-react";
import { Navbar } from "@/shared/components/navbar";
import { Button } from "@/shared/components/ui/button";
import { useI18n } from "@/shared/lib/i18n";
import { useShop } from "@/shared/lib/shop";
import { STEPS } from "./demo-screens";

// One moment: the cursor glides over, presses, and the screen answers.
const GLIDE_MS = 700;
const PRESS_MS = 180;
const REST_MS = 1400;

/**
 * A step's screen, played once by a pretend cursor: each moment scrolls to the thing, glides there and
 * clicks it. Inert, because it is a picture of the app, not the app.
 */
function DemoScreen({ step }: { step: number }) {
  const { Screen, moments } = STEPS[step];
  const [frame, setFrame] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);

  // Moves the cursor and marks the target straight on the DOM, so nothing re-renders until the click lands.
  useEffect(() => {
    const view = box.current!;
    const pointer = cursor.current!;
    const { target, click } = moments[frame];
    const found = view.querySelector<HTMLElement>(target);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (run: () => void, ms: number) => timers.push(setTimeout(run, ms));
    const next = () => setFrame((f) => Math.min(f + 1, moments.length - 1));

    if (found) {
      // Measured inside the content, so it holds even while the screen is still moving.
      const page = content.current!;
      const at = found.getBoundingClientRect();
      const whole = page.getBoundingClientRect();
      const inContent = at.top - whole.top;
      const top = Math.max(0, Math.min(inContent - (view.clientHeight - at.height) / 2, whole.height - view.clientHeight));
      // The screen moves and the cursor glides on the same curve, so they arrive together.
      page.style.transform = `translateY(${-top}px)`;
      pointer.style.transform = `translate(${at.left - whole.left + at.width / 2}px, ${inContent - top + at.height / 2}px)`;
      later(() => found.setAttribute("data-tap", ""), GLIDE_MS);
    }

    if (click) {
      later(() => {
        pointer.setAttribute("data-press", "");
        found?.setAttribute("data-press", "");
      }, GLIDE_MS + 150);
      later(next, GLIDE_MS + 150 + PRESS_MS);
    } else if (frame < moments.length - 1) {
      later(next, REST_MS);
    }

    return () => {
      timers.forEach(clearTimeout);
      pointer.removeAttribute("data-press");
      found?.removeAttribute("data-tap");
      found?.removeAttribute("data-press");
    };
  }, [frame, moments]);

  return (
    <div className="relative h-88 overflow-hidden text-left [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_88%,transparent)] lg:h-[26rem]">
      <div ref={box} className="h-full">
        <div ref={content} className="howto-content">
          <div inert className="p-3 [zoom:0.85]">
            <Screen frame={frame} />
          </div>
        </div>
      </div>
      {/* Starts low on the right, like a hand coming in to use the screen. */}
      <div ref={cursor} className="howto-cursor pointer-events-none absolute top-0 left-0" style={{ transform: "translate(300px, 280px)" }} aria-hidden="true">
        <span className="howto-ripple absolute -top-4 -left-4 size-8 rounded-full bg-paint" />
        <MousePointer2 className="howto-pointer relative -mt-1 -ml-1 size-7 fill-white text-black drop-shadow-md" />
      </div>
    </div>
  );
}

export function HowToGuide() {
  const { t } = useI18n();
  const { uploadHref } = useShop();
  const [step, setStep] = useState(0);
  const [replay, setReplay] = useState(0);
  const last = step === STEPS.length - 1;
  const label = (i: number) => t("howto_step").replace("{n}", String(i + 1)).replace("{total}", String(STEPS.length));

  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <Navbar currentPath="/how-to" />
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-10 sm:pt-10 lg:grid lg:max-w-5xl lg:grid-cols-2 lg:grid-rows-[auto_auto] lg:content-center lg:gap-x-16">
        <div className="lg:col-start-1 lg:row-start-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[13px] font-semibold text-muted-foreground">{t("howto_title")}</h1>
            <Button variant="ghost" size="icon" className="ml-auto size-9" onClick={() => setReplay(replay + 1)} aria-label={t("howto_replay")} title={t("howto_replay")}>
              <RotateCcw aria-hidden="true" />
            </Button>
          </div>

          {/* One bar per step, filled up to the current one; each is also the way to jump there. */}
          <div className="flex gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                aria-label={label(i)}
                aria-current={i === step ? "step" : undefined}
                className="group h-8 flex-1 cursor-pointer outline-none"
              >
                <span className={`block h-1 rounded-full transition-colors group-focus-visible:ring-3 group-focus-visible:ring-ring/50 ${i <= step ? "bg-paint" : "bg-muted-foreground/25"}`} />
              </button>
            ))}
          </div>

          <div className="mt-3" aria-live="polite">
            <div key={step} className="howto-in">
              <p className="text-xs font-medium text-muted-foreground">{label(step)}</p>
              <h2 className="mt-1 text-[26px] leading-tight font-[650] tracking-[-0.02em] text-balance lg:text-4xl">
                {t(`howto_${step + 1}_title`)}
              </h2>
              <p className="mt-2 min-h-12 max-w-sm text-[15px] leading-relaxed text-pretty text-muted-foreground">
                {t(`howto_${step + 1}_body`)}
              </p>
            </div>
          </div>
        </div>

        {/* Keyed so the screen plays again each time the step is shown or replayed. */}
        <div key={`${step}-${replay}`} className="howto-in mt-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center">
          <DemoScreen step={step} />
        </div>

        <div className="mt-4 flex gap-3 lg:col-start-1 lg:row-start-2 lg:mt-8 lg:self-start">
          <Button variant="outline" className="h-11 flex-1" onClick={() => setStep(step - 1)} disabled={step === 0}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            {t("howto_back")}
          </Button>
          {last ? (
            <Button asChild className="h-11 flex-1">
              <Link href={uploadHref}>{t("shop_send")}</Link>
            </Button>
          ) : (
            <Button className="h-11 flex-1" onClick={() => setStep(step + 1)}>
              {t("howto_next")}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
