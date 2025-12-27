"use client";

import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { useRetirement } from "@/lib/context/RetirementContext";

interface ChartDataPoint {
  age: number;
  year: number;
  balance: number;
  phase: "accumulation" | "retirement";
  accumulationBalance: number | null;
  retirementBalance: number | null;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: ChartDataPoint;
    dataKey: string;
  }>;
  label?: number;
}

function formatCompactCurrency(value: number): string {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return `$${value.toFixed(0)}`;
}

function formatFullCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

const CustomTooltip = ({ active, payload, label }: TooltipProps) => {
  if (active && payload && payload.length > 0) {
    const data = payload[0].payload;
    const value = data.accumulationBalance ?? data.retirementBalance ?? 0;
    const isRetirement = data.phase === "retirement";

    return (
      <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 shadow-xl">
        <p className="text-sm text-slate-400 mb-1">
          Age {label} ({data.year})
        </p>
        <p className="text-lg font-bold text-white tabular-nums">
          {formatFullCurrency(value)}
        </p>
        <p className={`text-xs mt-1 ${isRetirement ? "text-emerald-400" : "text-sky-400"}`}>
          {isRetirement ? "Retirement Phase" : "Accumulation Phase"}
        </p>
      </div>
    );
  }
  return null;
};

export function NetWorthProjectionChart() {
  const { yearlyBreakdown, data } = useRetirement();

  const chartData = useMemo(() => {
    if (!yearlyBreakdown || yearlyBreakdown.length === 0) return [];

    return yearlyBreakdown.map((year): ChartDataPoint => ({
      age: year.age,
      year: year.year,
      balance: year.endingBalance,
      phase: year.phase === "working" ? "accumulation" : "retirement",
      accumulationBalance: year.phase === "working" ? year.endingBalance : null,
      retirementBalance: year.phase === "retired" ? year.endingBalance : null,
    }));
  }, [yearlyBreakdown]);

  // Find the transition point for smooth area connection
  const transitionData = useMemo(() => {
    if (!chartData.length) return [];
    
    // Create a copy with overlap at retirement age for smooth transition
    const result = [...chartData];
    const retirementIndex = result.findIndex(d => d.phase === "retirement");
    
    if (retirementIndex > 0) {
      // Add the retirement starting value to accumulation for smooth line
      result[retirementIndex] = {
        ...result[retirementIndex],
        accumulationBalance: result[retirementIndex - 1].accumulationBalance,
      };
    }
    
    return result;
  }, [chartData]);

  if (!transitionData.length) {
    return (
      <div className="flex items-center justify-center h-80 text-slate-400">
        No projection data available
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Net Worth Projection</h3>
          <p className="text-sm text-slate-400">Your wealth journey over time</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-sky-500" />
            <span className="text-sm text-slate-400">Accumulation</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-sm text-slate-400">Retirement</span>
          </div>
        </div>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={transitionData}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="accumulationGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="retirementGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.5} />
            <XAxis
              dataKey="age"
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}`}
            />
            <YAxis
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={formatCompactCurrency}
              width={60}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              x={data.personal.retirementAge}
              stroke="#f59e0b"
              strokeDasharray="5 5"
              strokeWidth={2}
              label={{
                value: `Retire at ${data.personal.retirementAge}`,
                position: "top",
                fill: "#f59e0b",
                fontSize: 12,
                fontWeight: 500,
              }}
            />
            <Area
              type="monotone"
              dataKey="accumulationBalance"
              stroke="#0ea5e9"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#accumulationGradient)"
              connectNulls={false}
              animationDuration={1000}
              animationEasing="ease-out"
            />
            <Area
              type="monotone"
              dataKey="retirementBalance"
              stroke="#10b981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#retirementGradient)"
              connectNulls={false}
              animationDuration={1000}
              animationEasing="ease-out"
              animationBegin={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

