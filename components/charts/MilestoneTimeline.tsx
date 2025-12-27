"use client";

import { useMemo } from "react";
import { useRetirement } from "@/lib/context/RetirementContext";
import {
  Target,
  Rocket,
  Crown,
  Gem,
  Sparkles,
  TrendingUp,
  PartyPopper,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { Milestone } from "@/types";

function formatCompactCurrency(value: number): string {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return `$${value.toFixed(0)}`;
}

const milestoneIcons: Record<string, React.ElementType> = {
  savings_100k: Target,
  savings_250k: Target,
  savings_500k: Rocket,
  savings_750k: Rocket,
  savings_1m: Crown,
  savings_2m: Crown,
  savings_5m: Gem,
  coast_fire: Sparkles,
  lean_fire: TrendingUp,
  fire: Sparkles,
  fat_fire: Gem,
  retirement: PartyPopper,
};

const milestoneColors: Record<string, { bg: string; text: string; border: string }> = {
  savings_100k: { bg: "bg-sky-500/10", text: "text-sky-400", border: "border-sky-500/30" },
  savings_250k: { bg: "bg-sky-500/10", text: "text-sky-400", border: "border-sky-500/30" },
  savings_500k: { bg: "bg-violet-500/10", text: "text-violet-400", border: "border-violet-500/30" },
  savings_750k: { bg: "bg-violet-500/10", text: "text-violet-400", border: "border-violet-500/30" },
  savings_1m: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/30" },
  savings_2m: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/30" },
  savings_5m: { bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/30" },
  coast_fire: { bg: "bg-cyan-500/10", text: "text-cyan-400", border: "border-cyan-500/30" },
  lean_fire: { bg: "bg-teal-500/10", text: "text-teal-400", border: "border-teal-500/30" },
  fire: { bg: "bg-orange-500/10", text: "text-orange-400", border: "border-orange-500/30" },
  fat_fire: { bg: "bg-pink-500/10", text: "text-pink-400", border: "border-pink-500/30" },
  retirement: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/30" },
};

interface MilestoneCardProps {
  milestone: Milestone;
  currentAge: number;
  isFirst?: boolean;
  isLast?: boolean;
}

function MilestoneCard({ milestone, currentAge, isFirst, isLast }: MilestoneCardProps) {
  const Icon = milestoneIcons[milestone.type] || Target;
  const colors = milestoneColors[milestone.type] || milestoneColors.savings_100k;
  
  const isPast = milestone.achieved && milestone.age <= currentAge;
  const isCurrent = milestone.achieved && milestone.age > currentAge && milestone.age <= currentAge + 1;
  const yearsAway = milestone.age - currentAge;

  return (
    <div className="relative flex items-start gap-4">
      {/* Timeline line */}
      <div className="absolute left-5 top-10 bottom-0 w-0.5 bg-slate-700">
        {!isLast && (
          <div 
            className={`absolute top-0 left-0 w-full transition-all duration-500 ${
              isPast ? "bg-emerald-500" : "bg-slate-700"
            }`}
            style={{ height: isPast ? "100%" : "0%" }}
          />
        )}
      </div>

      {/* Icon */}
      <div 
        className={`relative z-10 flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center border-2 transition-all duration-300 ${
          isPast 
            ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" 
            : isCurrent
            ? `${colors.bg} ${colors.border} ${colors.text} animate-pulse`
            : `${colors.bg} ${colors.border} ${colors.text}`
        }`}
      >
        {isPast ? (
          <CheckCircle2 className="w-5 h-5" />
        ) : (
          <Icon className="w-5 h-5" />
        )}
      </div>

      {/* Content */}
      <div className={`flex-1 pb-8 ${isLast ? "pb-0" : ""}`}>
        <div 
          className={`p-4 rounded-xl border transition-all duration-300 ${
            isPast 
              ? "bg-slate-800/30 border-slate-700/50" 
              : isCurrent
              ? `${colors.bg} ${colors.border}`
              : "bg-slate-800/50 border-slate-700/50 hover:border-slate-600"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h4 className={`font-semibold ${isPast ? "text-slate-400" : "text-white"}`}>
                {milestone.label}
              </h4>
              <p className="text-sm text-slate-500 mt-0.5">{milestone.description}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className={`text-lg font-bold tabular-nums ${colors.text}`}>
                {formatCompactCurrency(milestone.value)}
              </p>
              {milestone.achieved && milestone.age > 0 && (
                <p className="text-xs text-slate-500">
                  {isPast ? (
                    "Achieved!"
                  ) : yearsAway <= 0 ? (
                    "This year"
                  ) : (
                    `Age ${milestone.age} • ${yearsAway}y away`
                  )}
                </p>
              )}
              {!milestone.achieved && (
                <p className="text-xs text-slate-600">Not projected</p>
              )}
            </div>
          </div>

          {/* Progress bar for current/upcoming milestones */}
          {!isPast && milestone.achieved && yearsAway > 0 && yearsAway <= 10 && (
            <div className="mt-3">
              <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${
                    colors.text.replace("text-", "bg-")
                  }`}
                  style={{ width: `${Math.max(5, 100 - (yearsAway * 10))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MilestoneTimeline() {
  const { milestones, data } = useRetirement();

  const sortedMilestones = useMemo(() => {
    if (!milestones || milestones.length === 0) return [];
    
    // Filter out unachieved savings milestones that are too far out
    // Keep FIRE milestones and retirement
    return milestones
      .filter(m => {
        if (!m.achieved) return false;
        // Always show retirement and FIRE milestones
        if (["retirement", "coast_fire", "lean_fire", "fire", "fat_fire"].includes(m.type)) {
          return true;
        }
        // For savings milestones, only show ones within reasonable timeframe
        return m.age <= data.personal.lifeExpectancy;
      })
      .sort((a, b) => a.age - b.age)
      .slice(0, 8); // Limit to 8 milestones for readability
  }, [milestones, data]);

  // Calculate next milestone
  const nextMilestone = useMemo(() => {
    return sortedMilestones.find(m => m.age > data.personal.currentAge);
  }, [sortedMilestones, data.personal.currentAge]);

  if (!sortedMilestones.length) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <div className="text-center">
          <Circle className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <p>No milestones to display</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white">Financial Milestones</h3>
          <p className="text-sm text-slate-400">Your journey to financial freedom</p>
        </div>
        {nextMilestone && (
          <div className="text-right">
            <p className="text-xs text-slate-400">Next milestone</p>
            <p className="text-sm font-medium text-emerald-400">{nextMilestone.label}</p>
          </div>
        )}
      </div>

      <div className="relative">
        {sortedMilestones.map((milestone, index) => (
          <MilestoneCard
            key={milestone.type}
            milestone={milestone}
            currentAge={data.personal.currentAge}
            isFirst={index === 0}
            isLast={index === sortedMilestones.length - 1}
          />
        ))}
      </div>
    </div>
  );
}

