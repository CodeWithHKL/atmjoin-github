"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { messages } from "@/lib/messages/en";
import { AXIS_STROKE, AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE } from "./chart-style";

const text = messages.recruiter.analytics.daily;

export interface DailyChartPoint {
  day: string;
  count: number;
  cumulative: number;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2027-01-05" -> "5 Jan", read from the string so the viewer's time zone never shifts the day
const shortDay = (value: string) => `${Number(value.slice(8, 10))} ${MONTHS[Number(value.slice(5, 7)) - 1]}`;

// The line is the series blue unless the page is about one branch and passes that branch's colour
export function DailyChart({ points, colour = "var(--viz-series)" }: { points: DailyChartPoint[]; colour?: string }) {
  return (
    <ResponsiveContainer width="100%" height={280} initialDimension={{ width: 640, height: 280 }}>
      <LineChart data={points} margin={{ top: 8, right: 24, bottom: 4, left: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID_STROKE} />
        <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS_TICK} stroke={AXIS_STROKE} minTickGap={32} />
        <YAxis allowDecimals={false} tick={AXIS_TICK} stroke={AXIS_STROKE} width={40} />
        <Tooltip
          {...TOOLTIP_STYLE}
          labelFormatter={(label) => shortDay(String(label))}
          formatter={(value, name, item) => [
            name === "cumulative" ? `${value} (+${item.payload.count} ${text.added.toLowerCase()})` : value,
            text.series,
          ]}
        />
        <Line
          type="monotone"
          dataKey="cumulative"
          name="cumulative"
          stroke={colour}
          strokeWidth={2}
          dot={points.length <= 31 ? { r: 4, fill: colour, stroke: "var(--bg)", strokeWidth: 2 } : false}
          activeDot={{ r: 5, fill: colour, stroke: "var(--bg)", strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
