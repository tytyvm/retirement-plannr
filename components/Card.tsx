"use client";

import { cn } from "@/lib/utils";
import { LucideIcon, Pencil } from "lucide-react";

interface CardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  onClick?: () => void;
  editable?: boolean;
}

export function Card({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  className,
  onClick,
  editable = false,
}: CardProps) {
  const Wrapper = onClick ? "button" : "div";
  
  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        "relative p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50 card-glow transition-all duration-300 hover:bg-slate-800/70 text-left w-full",
        onClick && "cursor-pointer hover:border-emerald-500/30 group",
        className
      )}
    >
      {/* Edit indicator */}
      {editable && onClick && (
        <div className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-700/50 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
          <Pencil className="w-3.5 h-3.5" />
        </div>
      )}
      
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-400">{title}</p>
          <p className="text-3xl font-bold text-white tabular-nums">{value}</p>
          {subtitle && (
            <p className="text-sm text-slate-500">{subtitle}</p>
          )}
          {trend && (
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "text-sm font-medium",
                  trend.isPositive ? "text-emerald-400" : "text-rose-400"
                )}
              >
                {trend.isPositive ? "+" : ""}
                {trend.value}%
              </span>
              <span className="text-xs text-slate-500">vs last month</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20">
            <Icon className="w-6 h-6 text-emerald-400" />
          </div>
        )}
      </div>
    </Wrapper>
  );
}
