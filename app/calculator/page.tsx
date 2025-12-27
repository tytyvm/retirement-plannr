"use client";

import { useRetirement } from "@/lib/context/RetirementContext";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import {
  User,
  Briefcase,
  PiggyBank,
  TrendingUp,
  Save,
  RotateCcw,
  Calculator,
  Info,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { RetirementData } from "@/types";

type FormData = {
  currentAge: number;
  retirementAge: number;
  lifeExpectancy: number;
  annualSalary: number;
  expectedRaisePercent: number;
  currentSavings: number;
  monthlyContribution: number;
  employerMatch: number;
  employerMatchLimit: number;
  expectedReturnRate: number;
  inflationRate: number;
  riskTolerance: "conservative" | "moderate" | "aggressive";
};

function flattenData(data: RetirementData): FormData {
  return {
    ...data.personal,
    ...data.income,
    ...data.savings,
    ...data.investments,
  };
}

export default function CalculatorPage() {
  const {
    data,
    summary,
    updatePersonal,
    updateIncome,
    updateSavings,
    updateInvestments,
    resetToDefaults,
    isLoading,
  } = useRetirement();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { isDirty },
  } = useForm<FormData>({
    defaultValues: flattenData(data),
  });

  // Reset form when data changes externally
  useEffect(() => {
    if (!isLoading) {
      reset(flattenData(data));
    }
  }, [data, isLoading, reset]);

  const onSubmit = (formData: FormData) => {
    updatePersonal({
      currentAge: formData.currentAge,
      retirementAge: formData.retirementAge,
      lifeExpectancy: formData.lifeExpectancy,
    });
    updateIncome({
      annualSalary: formData.annualSalary,
      expectedRaisePercent: formData.expectedRaisePercent,
    });
    updateSavings({
      currentSavings: formData.currentSavings,
      monthlyContribution: formData.monthlyContribution,
      employerMatch: formData.employerMatch,
      employerMatchLimit: formData.employerMatchLimit,
    });
    updateInvestments({
      expectedReturnRate: formData.expectedReturnRate,
      inflationRate: formData.inflationRate,
      riskTolerance: formData.riskTolerance,
    });
  };

  const handleReset = () => {
    resetToDefaults();
  };

  const watchedValues = watch();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Calculator className="w-8 h-8 text-emerald-400" />
            Retirement Calculator
          </h1>
          <p className="text-slate-400">
            Adjust your inputs to see how they affect your retirement projection
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-slate-300 bg-slate-700 hover:bg-slate-600 font-medium transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Personal Information */}
          <Section
            icon={User}
            title="Personal Information"
            description="Your age and retirement timeline"
          >
            <div className="grid grid-cols-3 gap-4">
              <InputField
                label="Current Age"
                type="number"
                {...register("currentAge", { valueAsNumber: true })}
                suffix="years"
              />
              <InputField
                label="Retirement Age"
                type="number"
                {...register("retirementAge", { valueAsNumber: true })}
                suffix="years"
              />
              <InputField
                label="Life Expectancy"
                type="number"
                {...register("lifeExpectancy", { valueAsNumber: true })}
                suffix="years"
              />
            </div>
            <InfoBox>
              You have <strong>{watchedValues.retirementAge - watchedValues.currentAge} years</strong> until retirement
              and plan for <strong>{watchedValues.lifeExpectancy - watchedValues.retirementAge} years</strong> in retirement.
            </InfoBox>
          </Section>

          {/* Income */}
          <Section
            icon={Briefcase}
            title="Income"
            description="Your current earnings and growth"
          >
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Annual Salary"
                type="number"
                {...register("annualSalary", { valueAsNumber: true })}
                prefix="$"
              />
              <InputField
                label="Expected Raises"
                type="number"
                step="0.5"
                {...register("expectedRaisePercent", { valueAsNumber: true })}
                suffix="%/year"
              />
            </div>
            <InfoBox>
              Monthly income: <strong>{formatCurrency(watchedValues.annualSalary / 12)}</strong>
            </InfoBox>
          </Section>

          {/* Savings */}
          <Section
            icon={PiggyBank}
            title="Savings"
            description="Your current savings and contributions"
          >
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Current Savings"
                type="number"
                {...register("currentSavings", { valueAsNumber: true })}
                prefix="$"
              />
              <InputField
                label="Monthly Contribution"
                type="number"
                {...register("monthlyContribution", { valueAsNumber: true })}
                prefix="$"
              />
              <InputField
                label="Employer Match"
                type="number"
                {...register("employerMatch", { valueAsNumber: true })}
                suffix="%"
              />
              <InputField
                label="Match Limit"
                type="number"
                {...register("employerMatchLimit", { valueAsNumber: true })}
                suffix="% of salary"
              />
            </div>
            <InfoBox>
              Annual contributions: <strong>{formatCurrency(watchedValues.monthlyContribution * 12)}</strong>
              {watchedValues.employerMatch > 0 && (
                <> + employer match up to <strong>{formatCurrency(watchedValues.annualSalary * (watchedValues.employerMatchLimit / 100) * (watchedValues.employerMatch / 100))}</strong></>
              )}
            </InfoBox>
          </Section>

          {/* Investments */}
          <Section
            icon={TrendingUp}
            title="Investment Assumptions"
            description="Expected market performance"
          >
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Expected Return"
                type="number"
                step="0.5"
                {...register("expectedReturnRate", { valueAsNumber: true })}
                suffix="%/year"
              />
              <InputField
                label="Inflation Rate"
                type="number"
                step="0.5"
                {...register("inflationRate", { valueAsNumber: true })}
                suffix="%/year"
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-400 mb-2">
                Risk Tolerance
              </label>
              <div className="flex gap-2">
                {(["conservative", "moderate", "aggressive"] as const).map((level) => (
                  <label
                    key={level}
                    className={`flex-1 py-3 px-4 rounded-xl text-center cursor-pointer transition-all ${
                      watchedValues.riskTolerance === level
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50"
                        : "bg-slate-700/50 text-slate-400 border-slate-600 hover:bg-slate-700"
                    } border`}
                  >
                    <input
                      type="radio"
                      value={level}
                      {...register("riskTolerance")}
                      className="sr-only"
                    />
                    <span className="capitalize">{level}</span>
                  </label>
                ))}
              </div>
            </div>
            <InfoBox>
              Real return after inflation: <strong>{(watchedValues.expectedReturnRate - watchedValues.inflationRate).toFixed(1)}%</strong>
            </InfoBox>
          </Section>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 rounded-2xl bg-slate-800/30 border border-slate-700/50">
          <SummaryCard
            label="Projected at Retirement"
            value={formatCurrency(summary.totalSavingsAtRetirement)}
            highlight
          />
          <SummaryCard
            label="Monthly Income (4% Rule)"
            value={formatCurrency(summary.monthlyIncomeAtRetirement)}
          />
          <SummaryCard
            label="Years to Retirement"
            value={`${summary.yearsToRetirement} years`}
          />
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!isDirty}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-white bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 font-medium transition-all shadow-lg shadow-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}

// Helper Components

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20">
          <Icon className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <p className="text-sm text-slate-400">{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  prefix?: string;
  suffix?: string;
}

const InputField = ({
  label,
  prefix,
  suffix,
  ...props
}: InputFieldProps) => {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-400 mb-2">
        {label}
      </label>
      <div className="relative">
        {prefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
            {prefix}
          </span>
        )}
        <input
          {...props}
          className={`w-full py-2.5 bg-slate-900/50 border border-slate-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all tabular-nums ${
            prefix ? "pl-8 pr-3" : suffix ? "pl-3 pr-16" : "px-3"
          }`}
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
};

function InfoBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-4 flex items-start gap-2 p-3 rounded-xl bg-slate-900/50 text-sm text-slate-400">
      <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-cyan-400" />
      <span>{children}</span>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="text-center">
      <p className="text-sm text-slate-400 mb-1">{label}</p>
      <p
        className={`text-2xl font-bold ${
          highlight ? "gradient-text" : "text-white"
        } tabular-nums`}
      >
        {value}
      </p>
    </div>
  );
}

