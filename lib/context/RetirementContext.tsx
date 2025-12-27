"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { 
  RetirementData, 
  ProjectionResult, 
  RetirementSummary,
  FullProjectionResult,
  YearlyData,
  Milestone,
  RetirementReadiness,
  SavingsGapAnalysis,
  FireNumbers,
} from "@/types";
import { 
  generateProjection, 
  calculateRetirementSummary,
  calculateProjection,
  calculateSavingsGap,
  calculateFireNumbers,
} from "@/lib/calculations";

const STORAGE_KEY = "retirement-projection-data";

const defaultData: RetirementData = {
  personal: {
    currentAge: 35,
    retirementAge: 65,
    lifeExpectancy: 90,
  },
  income: {
    annualSalary: 85000,
    expectedRaisePercent: 3,
  },
  savings: {
    currentSavings: 150000,
    monthlyContribution: 2500,
    employerMatch: 50,
    employerMatchLimit: 6,
  },
  investments: {
    expectedReturnRate: 7,
    inflationRate: 2.5,
    riskTolerance: "moderate",
  },
  profile: {
    name: "John Doe",
    email: "john@example.com",
  },
};

interface RetirementContextType {
  // Core data
  data: RetirementData;
  
  // Legacy projection (for backward compatibility)
  projection: ProjectionResult[];
  summary: RetirementSummary;
  
  // Enhanced projection data
  fullProjection: FullProjectionResult | null;
  yearlyBreakdown: YearlyData[];
  milestones: Milestone[];
  readiness: RetirementReadiness | null;
  savingsGap: SavingsGapAnalysis | null;
  fireNumbers: FireNumbers | null;
  
  // Actions
  updateData: (updates: Partial<RetirementData>) => void;
  updatePersonal: (updates: Partial<RetirementData["personal"]>) => void;
  updateIncome: (updates: Partial<RetirementData["income"]>) => void;
  updateSavings: (updates: Partial<RetirementData["savings"]>) => void;
  updateInvestments: (updates: Partial<RetirementData["investments"]>) => void;
  updateProfile: (updates: Partial<RetirementData["profile"]>) => void;
  recalculate: () => void;
  resetToDefaults: () => void;
  
  // State
  isLoading: boolean;
  isCalculating: boolean;
}

const RetirementContext = createContext<RetirementContextType | undefined>(undefined);

export function RetirementProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<RetirementData>(defaultData);
  const [projection, setProjection] = useState<ProjectionResult[]>([]);
  const [summary, setSummary] = useState<RetirementSummary>({
    totalSavingsAtRetirement: 0,
    totalContributions: 0,
    totalReturns: 0,
    yearsToRetirement: 30,
    yearsInRetirement: 25,
    monthlyIncomeAtRetirement: 0,
    savingsDepletionAge: null,
    isOnTrack: true,
  });
  
  // Enhanced projection state
  const [fullProjection, setFullProjection] = useState<FullProjectionResult | null>(null);
  const [yearlyBreakdown, setYearlyBreakdown] = useState<YearlyData[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [readiness, setReadiness] = useState<RetirementReadiness | null>(null);
  const [savingsGap, setSavingsGap] = useState<SavingsGapAnalysis | null>(null);
  const [fireNumbers, setFireNumbers] = useState<FireNumbers | null>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setData({ ...defaultData, ...parsed });
      } catch (e) {
        console.error("Failed to parse stored data:", e);
      }
    }
    setIsLoading(false);
  }, []);

  // Save to localStorage when data changes
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data, isLoading]);

  // Recalculate projection when data changes
  const recalculate = useCallback(() => {
    setIsCalculating(true);
    
    try {
      // Legacy calculation (for backward compatibility with existing components)
      const newProjection = generateProjection({
        currentAge: data.personal.currentAge,
        retirementAge: data.personal.retirementAge,
        currentSavings: data.savings.currentSavings,
        monthlyContribution: data.savings.monthlyContribution,
        expectedReturnRate: data.investments.expectedReturnRate,
        inflationRate: data.investments.inflationRate,
        desiredMonthlyIncome: (data.income.annualSalary * 0.8) / 12,
      });
      
      setProjection(newProjection);
      
      const newSummary = calculateRetirementSummary(
        {
          currentAge: data.personal.currentAge,
          retirementAge: data.personal.retirementAge,
          currentSavings: data.savings.currentSavings,
          monthlyContribution: data.savings.monthlyContribution,
          expectedReturnRate: data.investments.expectedReturnRate,
          inflationRate: data.investments.inflationRate,
          desiredMonthlyIncome: (data.income.annualSalary * 0.8) / 12,
        },
        newProjection
      );
      
      setSummary(newSummary);

      // NEW: Enhanced calculations
      const fullResult = calculateProjection(data);
      setFullProjection(fullResult);
      setYearlyBreakdown(fullResult.yearlyData);
      setMilestones(fullResult.milestones);
      setReadiness(fullResult.retirementReadiness);

      // Calculate savings gap
      const gap = calculateSavingsGap(data);
      setSavingsGap(gap);

      // Calculate FIRE numbers
      const fire = calculateFireNumbers(data);
      setFireNumbers(fire);

    } catch (error) {
      console.error("Calculation error:", error);
    } finally {
      setIsCalculating(false);
    }
  }, [data]);

  // Auto-recalculate when data changes
  useEffect(() => {
    if (!isLoading) {
      recalculate();
    }
  }, [data, isLoading, recalculate]);

  const updateData = (updates: Partial<RetirementData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  };

  const updatePersonal = (updates: Partial<RetirementData["personal"]>) => {
    setData((prev) => ({
      ...prev,
      personal: { ...prev.personal, ...updates },
    }));
  };

  const updateIncome = (updates: Partial<RetirementData["income"]>) => {
    setData((prev) => ({
      ...prev,
      income: { ...prev.income, ...updates },
    }));
  };

  const updateSavings = (updates: Partial<RetirementData["savings"]>) => {
    setData((prev) => ({
      ...prev,
      savings: { ...prev.savings, ...updates },
    }));
  };

  const updateInvestments = (updates: Partial<RetirementData["investments"]>) => {
    setData((prev) => ({
      ...prev,
      investments: { ...prev.investments, ...updates },
    }));
  };

  const updateProfile = (updates: Partial<RetirementData["profile"]>) => {
    setData((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...updates },
    }));
  };

  const resetToDefaults = () => {
    setData(defaultData);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <RetirementContext.Provider
      value={{
        data,
        projection,
        summary,
        fullProjection,
        yearlyBreakdown,
        milestones,
        readiness,
        savingsGap,
        fireNumbers,
        updateData,
        updatePersonal,
        updateIncome,
        updateSavings,
        updateInvestments,
        updateProfile,
        recalculate,
        resetToDefaults,
        isLoading,
        isCalculating,
      }}
    >
      {children}
    </RetirementContext.Provider>
  );
}

export function useRetirement() {
  const context = useContext(RetirementContext);
  if (context === undefined) {
    throw new Error("useRetirement must be used within a RetirementProvider");
  }
  return context;
}
