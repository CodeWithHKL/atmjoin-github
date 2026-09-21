"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_STROKE, AXIS_TICK, BAR_CURSOR, GRID_STROKE, SEGMENT_GAP, TOOLTIP_STYLE } from "./chart-style";

export interface BarsSeries {
  key: string;
  name: string;
  colour: string;
}

export interface BarsRow {
  label: string;
  /** One value per series key. */
  [series: string]: string | number;
}

// A row holds one bar, or a small cluster when there are several series to compare
const rowHeight = (seriesCount: number) => (seriesCount > 1 ? seriesCount * 18 + 18 : 40);

/**
 * Horizontal bars, one row per label. With one series the bars may take their own colour per label
 * (`cellColours`), which is how offer answers keep a colour that matches their meaning.
 */
export function BarsChart({
  rows,
  series,
  cellColours,
  labelWidth = 120,
}: {
  rows: BarsRow[];
  series: BarsSeries[];
  cellColours?: Record<string, string>;
  labelWidth?: number;
}) {
  const height = rows.length * rowHeight(series.length) + 60;
  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
      <BarChart layout="vertical" data={rows} margin={{ top: 4, right: 32, bottom: 4, left: 0 }} barGap={2}>
        <CartesianGrid horizontal={false} stroke={GRID_STROKE} />
        <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} stroke={AXIS_STROKE} />
        <YAxis type="category" dataKey="label" width={labelWidth} tick={AXIS_TICK} stroke={AXIS_STROKE} />
        <Tooltip {...TOOLTIP_STYLE} cursor={BAR_CURSOR} />
        {series.length > 1 && <Legend itemSorter={null} wrapperStyle={{ color: "var(--fg)", fontSize: 13 }} />}
        {series.map((entry) => (
          <Bar
            key={entry.key}
            dataKey={entry.key}
            name={entry.name}
            fill={entry.colour}
            radius={[0, 4, 4, 0]}
            barSize={series.length > 1 ? 14 : 22}
            {...SEGMENT_GAP}
            isAnimationActive={false}
          >
            {cellColours &&
              rows.map((row) => <Cell key={row.label} fill={cellColours[row.label] ?? entry.colour} />)}
            <LabelList dataKey={entry.key} position="right" fill="var(--fg)" fontSize={12} />
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
