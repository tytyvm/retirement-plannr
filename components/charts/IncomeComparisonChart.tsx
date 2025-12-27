"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { useRetirement } from "@/lib/context/RetirementContext";

interface IncomeData {
  name: string;
  value: number;
  color: string;
  description: string;
}

function formatCompactCurrency(value: number): string {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(1)}K`;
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

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: IncomeData;
  }>;
}

const CustomTooltip = ({ active, payload }: TooltipProps) => {
  if (active && payload && payload.length > 0) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 shadow-xl">
        <p className="text-sm font-medium text-white mb-1">{data.name}</p>
        <p className="text-lg font-bold tabular-nums" style={{ color: data.color }}>
          {formatFullCurrency(data.value)}/mo
        </p>
        <p className="text-xs text-slate-400 mt-1">{data.description}</p>
      </div>
    );
  }
  return null;
};

export function IncomeComparisonChart() {
  const { data, fullProjection } = useRetirement();

  const incomeData = useMemo((): IncomeData[] => {
    const currentMonthlyIncome = data.income.annualSalary / 12;
    
    // Get projected retirement income from full projection
    const retirementIncome = fullProjection?.summary.initialMonthlyIncome ?? 
      (data.savings.currentSavings * 0.04) / 12;

    // Inflation-adjusted retirement income
    const realRetirementIncome = fullProjection?.summary.inflationAdjustedMonthlyIncome ??
      retirementIncome * 0.7; // Rough estimate if not available

    const result: IncomeData[] = [
      {
        name: "Current Income",
        value: currentMonthlyIncome,
        color: "#0ea5e9",
        description: "Your monthly salary today",
      },
      {
        name: "Retirement Income",
        value: retirementIncome,
        color: "#10b981",
        description: "Projected monthly (4% rule)",
      },
      {
        name: "Inflation Adjusted",
        value: realRetirementIncome,
        color: "#8b5cf6",
        description: "Today's purchasing power",
      },
    ];

    return result;
  }, [data, fullProjection]);

  const maxValue = Math.max(...incomeData.map(d => d.value));

  // Calculate income replacement ratio
  const currentIncome = incomeData[0]?.value || 0;
  const retirementIncome = incomeData[1]?.value || 0;
  const replacementRatio = currentIncome > 0 ? (retirementIncome / currentIncome) * 100 : 0;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Income Comparison</h3>
          <p className="text-sm text-slate-400">Monthly income: now vs retirement</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-400">Replacement Ratio</p>
          <p className={`text-xl font-bold tabular-nums ${
            replacementRatio >= 80 ? "text-emerald-400" : 
            replacementRatio >= 60 ? "text-amber-400" : "text-rose-400"
          }`}>
            {replacementRatio.toFixed(0)}%
          </p>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={incomeData}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="#334155" 
              strokeOpacity={0.5}
              horizontal={false}
            />
            <XAxis
              type="number"
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={formatCompactCurrency}
              domain={[0, maxValue * 1.2]}
            />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              width={120}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(100, 116, 139, 0.1)" }} />
            <Bar 
              dataKey="value" 
              radius={[0, 8, 8, 0]}
              animationDuration={1000}
              animationEasing="ease-out"
            >
              {incomeData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Income cards */}
      <div className="grid grid-cols-3 gap-4 mt-6">
        {incomeData.map((item) => (
          <div
            key={item.name}
            className="p-4 rounded-xl bg-slate-800/30 border border-slate-700/50"
          >
            <div className="flex items-center gap-2 mb-2">
              <div 
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <p className="text-xs text-slate-400">{item.name}</p>
            </div>
            <p className="text-lg font-bold text-white tabular-nums">
              {formatFullCurrency(item.value)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{item.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

