"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ResultOutcome } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { AXIS_STROKE, AXIS_TICK, BAR_CURSOR, GRID_STROKE, SEGMENT_GAP, TOOLTIP_STYLE } from "./chart-style";

const text = messages.recruiter.analytics;

export interface FunnelChartRow {
  name: string;
  PASSED: number;
  FAILED: number;
  FLAGGED: number;
  PENDING: number;
}

// Stack order is the reading order of a decision: passed, then the open ones, then failed.
// Label ink is dark on the lighter fills and white on red, as the palette guidance requires.
const SEGMENTS: { key: ResultOutcome; colour: string; label: string; ink: string }[] = [
  { key: "PASSED", colour: "var(--viz-good)", label: text.outcome.PASSED, ink: "var(--viz-label-on-warning)" },
  { key: "PENDING", colour: "var(--viz-neutral)", label: text.outcome.PENDING, ink: "var(--viz-label-on-warning)" },
  { key: "FLAGGED", colour: "var(--viz-warning)", label: text.outcome.FLAGGED, ink: "var(--viz-label-on-warning)" },
  { key: "FAILED", colour: "var(--viz-critical)", label: text.outcome.FAILED, ink: "var(--viz-label-on-fill)" },
];

const countLabel = (value: unknown) => (typeof value === "number" && value > 0 ? value : "");

export function FunnelChart({ rows }: { rows: FunnelChartRow[] }) {
  const height = rows.length * 52 + 70;
  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
      <BarChart layout="vertical" data={rows} margin={{ top: 4, right: 16, bottom: 4, left: 0 }} barSize={26}>
        <CartesianGrid horizontal={false} stroke={GRID_STROKE} />
        <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} stroke={AXIS_STROKE} />
        <YAxis type="category" dataKey="name" width={96} tick={AXIS_TICK} stroke={AXIS_STROKE} />
        <Tooltip {...TOOLTIP_STYLE} cursor={BAR_CURSOR} />
        <Legend itemSorter={null} wrapperStyle={{ color: "var(--fg)", fontSize: 13 }} />
        {SEGMENTS.map((segment) => (
          <Bar
            key={segment.key}
            dataKey={segment.key}
            name={segment.label}
            stackId="outcome"
            fill={segment.colour}
            {...SEGMENT_GAP}
            isAnimationActive={false}
          >
            <LabelList dataKey={segment.key} position="center" formatter={countLabel} fill={segment.ink} fontSize={12} />
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
