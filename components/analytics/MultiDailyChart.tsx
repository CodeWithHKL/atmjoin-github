"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_STROKE, AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE } from "./chart-style";

export interface MultiDailyLine {
  key: string;
  name: string;
  colour: string;
}

export type MultiDailyRow = { day: string } & Record<string, string | number>;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2027-01-05" -> "5 Jan", read from the string so the viewer's time zone never shifts the day
const shortDay = (value: string) => `${Number(value.slice(8, 10))} ${MONTHS[Number(value.slice(5, 7)) - 1]}`;

// One running-total line per group, each in its own fixed colour, with a 2px ring so overlapping points stay visible
export function MultiDailyChart({ rows, lines }: { rows: MultiDailyRow[]; lines: MultiDailyLine[] }) {
  return (
    <ResponsiveContainer width="100%" height={300} initialDimension={{ width: 640, height: 300 }}>
      <LineChart data={rows} margin={{ top: 8, right: 24, bottom: 4, left: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID_STROKE} />
        <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS_TICK} stroke={AXIS_STROKE} minTickGap={32} />
        <YAxis allowDecimals={false} tick={AXIS_TICK} stroke={AXIS_STROKE} width={40} />
        <Tooltip {...TOOLTIP_STYLE} labelFormatter={(label) => shortDay(String(label))} />
        <Legend itemSorter={null} wrapperStyle={{ color: "var(--fg)", fontSize: 13 }} />
        {lines.map((line) => (
          <Line
            key={line.key}
            type="monotone"
            dataKey={line.key}
            name={line.name}
            stroke={line.colour}
            strokeWidth={2}
            dot={rows.length <= 31 ? { r: 4, fill: line.colour, stroke: "var(--bg)", strokeWidth: 2 } : false}
            activeDot={{ r: 5, fill: line.colour, stroke: "var(--bg)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
