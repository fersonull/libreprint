"use client";

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltipContent } from "@/shared/components/ui/chart";

const SERIES = [
  { key: "waiting", name: "Waiting", fill: "var(--muted-foreground)" },
  { key: "printing", name: "Printing", fill: "var(--analytics-bar)" },
  { key: "ready", name: "Ready today", fill: "color-mix(in srgb, var(--analytics-bar) 45%, transparent)" },
];

export function QueueChart({ data }: { data: { name: string; waiting: number; printing: number; ready: number }[] }) {
  return (
    <>
      <ChartContainer>
        <BarChart data={data} accessibilityLayer margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--analytics-grid)" />
          <XAxis dataKey="name" axisLine={false} tickLine={false} tickMargin={8} tick={{ fill: "currentColor" }} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "currentColor" }} />
          <Tooltip content={<ChartTooltipContent />} cursor={{ fill: "var(--muted)" }} />
          {/* no grow-in: the figures refresh every few seconds and it would replay each time */}
          {SERIES.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.fill} stackId="queue" maxBarSize={42} isAnimationActive={false} />
          ))}
        </BarChart>
      </ChartContainer>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: s.fill }} aria-hidden="true" />
            {s.name}
          </li>
        ))}
      </ul>
    </>
  );
}
