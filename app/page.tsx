"use client";

import { useState } from "react";
import { Card } from "@/components/Card";
import { EditModal } from "@/components/EditModal";
import { useRetirement } from "@/lib/context/RetirementContext";
import {
  NetWorthProjectionChart,
  SavingsBreakdownChart,
  IncomeComparisonChart,
  MilestoneTimeline,
} from "@/components/charts";
import {
  TrendingUp,
  Wallet,
  Target,
  Calendar,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { formatCompactNumber } from "@/lib/calculations";

type EditingField = "savings" | "contribution" | "retirementAge" | "returnRate" | null;

export default function Dashboard() {
  const {
    data,
    summary,
    readiness,
    updateSavings,
    updatePersonal,
    updateInvestments,
    recalculate,
    isLoading,
  } = useRetirement();

  const [editingField, setEditingField] = useState<EditingField>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleRunProjection = () => {
    setIsCalculating(true);
    // Small delay for visual feedback
    setTimeout(() => {
      recalculate();
      setIsCalculating(false);
    }, 500);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      {/* Edit Modals */}
      <EditModal
        isOpen={editingField === "savings"}
        onClose={() => setEditingField(null)}
        title="Current Savings"
        description="Total amount across all retirement accounts"
        value={data.savings.currentSavings}
        onChange={(value) => updateSavings({ currentSavings: value })}
        type="currency"
        min={0}
        max={10000000}
        step={1000}
      />
      <EditModal
        isOpen={editingField === "contribution"}
        onClose={() => setEditingField(null)}
        title="Monthly Contribution"
        description="How much you save each month"
        value={data.savings.monthlyContribution}
        onChange={(value) => updateSavings({ monthlyContribution: value })}
        type="currency"
        min={0}
        max={50000}
        step={100}
      />
      <EditModal
        isOpen={editingField === "retirementAge"}
        onClose={() => setEditingField(null)}
        title="Retirement Age"
        description="When you plan to retire"
        value={data.personal.retirementAge}
        onChange={(value) => updatePersonal({ retirementAge: value })}
        type="number"
        min={data.personal.currentAge + 1}
        max={80}
        step={1}
      />
      <EditModal
        isOpen={editingField === "returnRate"}
        onClose={() => setEditingField(null)}
        title="Expected Return Rate"
        description="Annual investment return assumption"
        value={data.investments.expectedReturnRate}
        onChange={(value) => updateInvestments({ expectedReturnRate: value })}
        type="percent"
        min={0}
        max={15}
        step={0.5}
      />

      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome back, <span className="gradient-text">{data.profile.name.split(" ")[0]}</span>
          </h1>
          <p className="text-slate-400">
            Here&apos;s your retirement projection overview
          </p>
        </div>
        <button
          onClick={handleRunProjection}
          disabled={isCalculating}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl text-white font-medium hover:from-emerald-600 hover:to-cyan-600 transition-all duration-200 shadow-lg shadow-emerald-500/25 disabled:opacity-70"
        >
          {isCalculating ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Calculating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Run Projection
            </>
          )}
        </button>
      </div>

      {/* Status Banner with Readiness Score */}
      {readiness ? (
        <div className={`flex items-center justify-between p-4 rounded-xl border ${
          readiness.status === "ahead" || readiness.status === "on_track"
            ? "bg-emerald-500/10 border-emerald-500/20"
            : readiness.status === "needs_attention"
            ? "bg-amber-500/10 border-amber-500/20"
            : "bg-rose-500/10 border-rose-500/20"
        }`}>
          <div className="flex items-center gap-3">
            {readiness.status === "ahead" || readiness.status === "on_track" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertTriangle className={`w-5 h-5 ${
                readiness.status === "needs_attention" ? "text-amber-400" : "text-rose-400"
              }`} />
            )}
            <p className={
              readiness.status === "ahead" || readiness.status === "on_track"
                ? "text-emerald-300"
                : readiness.status === "needs_attention"
                ? "text-amber-300"
                : "text-rose-300"
            }>
              {readiness.message}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-400">Readiness Score:</span>
            <span className={`text-xl font-bold tabular-nums ${
              readiness.score >= 70 ? "text-emerald-400" :
              readiness.score >= 50 ? "text-amber-400" : "text-rose-400"
            }`}>
              {readiness.score}
            </span>
          </div>
        </div>
      ) : summary.isOnTrack ? (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <p className="text-emerald-300">
            <strong>You&apos;re on track!</strong> Your current savings plan should provide a comfortable retirement.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <AlertTriangle className="w-5 h-5 text-amber-400" />
          <p className="text-amber-300">
            <strong>Consider adjusting your plan.</strong> Your savings may run out by age {summary.savingsDepletionAge}.
          </p>
        </div>
      )}

      {/* Stats Cards - Clickable */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
        <Card
          title="Current Savings"
          value={formatCurrency(data.savings.currentSavings)}
          subtitle="Click to edit"
          icon={Wallet}
          onClick={() => setEditingField("savings")}
          editable
        />
        <Card
          title="Monthly Contribution"
          value={formatCurrency(data.savings.monthlyContribution)}
          subtitle={`${formatCurrency(data.savings.monthlyContribution * 12)}/year`}
          icon={TrendingUp}
          onClick={() => setEditingField("contribution")}
          editable
        />
        <Card
          title="Target at Retirement"
          value={formatCompactNumber(summary.totalSavingsAtRetirement)}
          subtitle={`At age ${data.personal.retirementAge}`}
          icon={Target}
          onClick={() => setEditingField("retirementAge")}
          editable
        />
        <Card
          title="Years to Retirement"
          value={String(summary.yearsToRetirement)}
          subtitle={`${data.investments.expectedReturnRate}% expected return`}
          icon={Calendar}
          onClick={() => setEditingField("returnRate")}
          editable
        />
      </div>

      {/* Main Chart - Net Worth Projection */}
      <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
        <NetWorthProjectionChart />
        
        {/* Chart Summary */}
        <div className="mt-6 pt-6 border-t border-slate-700/50 grid grid-cols-3 gap-6">
          <div className="text-center">
            <p className="text-sm text-slate-400 mb-1">Total Contributions</p>
            <p className="text-xl font-bold text-white tabular-nums">
              {formatCurrency(summary.totalContributions)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-slate-400 mb-1">Investment Returns</p>
            <p className="text-xl font-bold text-emerald-400 tabular-nums">
              {formatCurrency(summary.totalReturns)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-slate-400 mb-1">Monthly Income (4% Rule)</p>
            <p className="text-xl font-bold text-cyan-400 tabular-nums">
              {formatCurrency(summary.monthlyIncomeAtRetirement)}
            </p>
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Savings Breakdown */}
        <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
          <SavingsBreakdownChart />
        </div>

        {/* Income Comparison */}
        <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
          <IncomeComparisonChart />
        </div>
      </div>

      {/* Milestone Timeline */}
      <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
        <MilestoneTimeline />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <QuickAction
          title="Adjust All Settings"
          description="Fine-tune your retirement plan"
          href="/calculator"
        />
        <QuickAction
          title="View Detailed Projections"
          description="Explore different scenarios"
          href="/projections"
        />
        <QuickAction
          title="Investment Breakdown"
          description="Review your portfolio allocation"
          href="/investments"
        />
      </div>
    </div>
  );
}

function QuickAction({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  return (
    <a
      href={href}
      className="group flex items-center justify-between p-5 rounded-xl bg-slate-800/30 border border-slate-700/50 hover:bg-slate-800/50 hover:border-emerald-500/30 transition-all duration-200"
    >
      <div>
        <h3 className="text-white font-medium mb-1 group-hover:text-emerald-400 transition-colors">
          {title}
        </h3>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
    </a>
  );
}
