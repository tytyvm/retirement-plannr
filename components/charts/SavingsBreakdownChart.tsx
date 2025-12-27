"use client";

import { useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Sector,
} from "recharts";
import { useRetirement } from "@/lib/context/RetirementContext";

interface BreakdownData {
  name: string;
  value: number;
  color: string;
  description: string;
}

function formatCompactCurrency(value: number): string {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(2)}M`;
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

interface ActiveShapeProps {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  fill: string;
  payload: BreakdownData;
  percent: number;
  value: number;
}

const renderActiveShape = (props: ActiveShapeProps) => {
  const RADIAN = Math.PI / 180;
  const {
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
    payload,
    percent,
  } = props;
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius + 10) * cos;
  const sy = cy + (outerRadius + 10) * sin;
  const mx = cx + (outerRadius + 30) * cos;
  const my = cy + (outerRadius + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? "start" : "end";

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 6}
        outerRadius={outerRadius + 10}
        fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        textAnchor={textAnchor}
        fill="#f1f5f9"
        fontSize={14}
        fontWeight={600}
      >
        {payload.name}
      </text>
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        dy={18}
        textAnchor={textAnchor}
        fill="#94a3b8"
        fontSize={12}
      >
        {`${(percent * 100).toFixed(1)}%`}
      </text>
    </g>
  );
};

export function SavingsBreakdownChart() {
  const { fullProjection, data } = useRetirement();
  const [activeIndex, setActiveIndex] = useState(0);

  const breakdownData = useMemo((): BreakdownData[] => {
    if (!fullProjection) return [];

    const { summary } = fullProjection;
    
    // Calculate components
    const initialSavings = data.savings.currentSavings;
    const personalContributions = summary.totalPersonalContributions;
    const employerContributions = summary.totalEmployerContributions;
    const investmentGrowth = summary.totalInvestmentReturns;

    return [
      {
        name: "Initial Savings",
        value: initialSavings,
        color: "#8b5cf6",
        description: "What you started with",
      },
      {
        name: "Your Contributions",
        value: personalContributions,
        color: "#0ea5e9",
        description: "Money you saved over time",
      },
      {
        name: "Employer Match",
        value: employerContributions,
        color: "#06b6d4",
        description: "Free money from your employer",
      },
      {
        name: "Investment Growth",
        value: investmentGrowth,
        color: "#10b981",
        description: "Returns on your investments",
      },
    ].filter(item => item.value > 0);
  }, [fullProjection, data]);

  const totalValue = useMemo(() => {
    return breakdownData.reduce((sum, item) => sum + item.value, 0);
  }, [breakdownData]);

  const onPieEnter = (_: unknown, index: number) => {
    setActiveIndex(index);
  };

  if (!breakdownData.length) {
    return (
      <div className="flex items-center justify-center h-80 text-slate-400">
        No breakdown data available
      </div>
    );
  }

  const activeData = breakdownData[activeIndex];

  return (
    <div className="w-full">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-white">Savings Breakdown</h3>
        <p className="text-sm text-slate-400">How your wealth is built</p>
      </div>

      <div className="flex items-center gap-6">
        <div className="h-72 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                data={breakdownData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                dataKey="value"
                onMouseEnter={onPieEnter}
                animationDuration={800}
                animationEasing="ease-out"
              >
                {breakdownData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Details Panel */}
        <div className="w-64 space-y-4">
          <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <p className="text-sm text-slate-400 mb-1">Total at Retirement</p>
            <p className="text-2xl font-bold text-white tabular-nums">
              {formatCompactCurrency(totalValue)}
            </p>
          </div>

          {activeData && (
            <div 
              className="p-4 rounded-xl border transition-all duration-300"
              style={{ 
                backgroundColor: `${activeData.color}15`,
                borderColor: `${activeData.color}40`,
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: activeData.color }}
                />
                <p className="text-sm font-medium text-white">{activeData.name}</p>
              </div>
              <p className="text-xl font-bold text-white tabular-nums mb-1">
                {formatFullCurrency(activeData.value)}
              </p>
              <p className="text-xs text-slate-400">{activeData.description}</p>
            </div>
          )}

          {/* Legend */}
          <div className="space-y-2">
            {breakdownData.map((item, index) => (
              <button
                key={item.name}
                onClick={() => setActiveIndex(index)}
                className={`w-full flex items-center justify-between p-2 rounded-lg transition-all ${
                  index === activeIndex 
                    ? "bg-slate-700/50" 
                    : "hover:bg-slate-800/50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-slate-300">{item.name}</span>
                </div>
                <span className="text-sm text-slate-400 tabular-nums">
                  {formatCompactCurrency(item.value)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

