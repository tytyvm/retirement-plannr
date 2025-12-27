import {
  ProjectionResult,
  RetirementSummary,
  RetirementData,
  YearlyData,
  FullProjectionResult,
  ProjectionSummary,
  Milestone,
  MilestoneType,
  RetirementReadiness,
  SavingsGapAnalysis,
  FireNumbers,
  CalculationConfig,
} from "@/types";

// ============================================
// Constants & Defaults
// ============================================

const DEFAULT_INFLATION_RATE = 2.5;
const DEFAULT_WITHDRAWAL_RATE = 4; // 4% rule
const CURRENT_YEAR = new Date().getFullYear();

const DEFAULT_CONFIG: CalculationConfig = {
  withdrawalStrategy: {
    type: "fixed_percent",
    rate: DEFAULT_WITHDRAWAL_RATE,
    adjustForInflation: true,
  },
  inflationRate: DEFAULT_INFLATION_RATE,
  taxRate: 0,
};

// Milestone thresholds
const SAVINGS_MILESTONES = [
  { type: "savings_100k" as MilestoneType, amount: 100000, label: "$100K Saved" },
  { type: "savings_250k" as MilestoneType, amount: 250000, label: "$250K Saved" },
  { type: "savings_500k" as MilestoneType, amount: 500000, label: "$500K Saved" },
  { type: "savings_750k" as MilestoneType, amount: 750000, label: "$750K Saved" },
  { type: "savings_1m" as MilestoneType, amount: 1000000, label: "$1M Saved" },
  { type: "savings_2m" as MilestoneType, amount: 2000000, label: "$2M Saved" },
  { type: "savings_5m" as MilestoneType, amount: 5000000, label: "$5M Saved" },
];

// ============================================
// Legacy Functions (maintaining backward compatibility)
// ============================================

export interface CalculationInputs {
  currentAge: number;
  retirementAge: number;
  currentSavings: number;
  monthlyContribution: number;
  expectedReturnRate: number;
  inflationRate: number;
  desiredMonthlyIncome: number;
}

export function generateProjection(inputs: CalculationInputs): ProjectionResult[] {
  const {
    currentAge,
    retirementAge,
    currentSavings,
    monthlyContribution,
    expectedReturnRate,
    inflationRate,
  } = inputs;

  const results: ProjectionResult[] = [];
  const monthlyRate = expectedReturnRate / 100 / 12;
  const monthlyInflationRate = inflationRate / 100 / 12;

  let balance = currentSavings;
  let totalContributions = currentSavings;
  let inflationFactor = 1;

  // Project from current age to age 95
  for (let age = currentAge; age <= 95; age++) {
    const year = CURRENT_YEAR + (age - currentAge);

    // Calculate monthly for the year
    for (let month = 0; month < 12; month++) {
      if (age < retirementAge) {
        balance += monthlyContribution;
        totalContributions += monthlyContribution;
      }
      balance *= 1 + monthlyRate;
      inflationFactor *= 1 + monthlyInflationRate;
    }

    results.push({
      year,
      age,
      balance: Math.round(balance),
      contributions: Math.round(totalContributions),
      returns: Math.round(balance - totalContributions),
      inflationAdjustedBalance: Math.round(balance / inflationFactor),
    });
  }

  return results;
}

export function calculateRetirementSummary(
  inputs: CalculationInputs,
  projection: ProjectionResult[]
): RetirementSummary {
  const retirementData = projection.find((p) => p.age === inputs.retirementAge);

  if (!retirementData) {
    return {
      totalSavingsAtRetirement: 0,
      totalContributions: 0,
      totalReturns: 0,
      yearsToRetirement: inputs.retirementAge - inputs.currentAge,
      yearsInRetirement: 95 - inputs.retirementAge,
      monthlyIncomeAtRetirement: 0,
      savingsDepletionAge: null,
      isOnTrack: false,
    };
  }

  const totalSavingsAtRetirement = retirementData.balance;
  const yearlyWithdrawal = inputs.desiredMonthlyIncome * 12;
  const yearsOfSavings = totalSavingsAtRetirement / yearlyWithdrawal;
  const yearsToRetirement = inputs.retirementAge - inputs.currentAge;
  const yearsInRetirement = 95 - inputs.retirementAge;

  // Calculate safe withdrawal rate (4% rule)
  const safeMonthlyIncome = (totalSavingsAtRetirement * 0.04) / 12;

  // Simple calculation for savings depletion
  const savingsDepletionAge =
    yearsOfSavings < yearsInRetirement
      ? inputs.retirementAge + Math.floor(yearsOfSavings)
      : null;

  return {
    totalSavingsAtRetirement,
    totalContributions: retirementData.contributions,
    totalReturns: retirementData.returns,
    yearsToRetirement,
    yearsInRetirement,
    monthlyIncomeAtRetirement: Math.round(safeMonthlyIncome),
    savingsDepletionAge,
    isOnTrack: savingsDepletionAge === null || savingsDepletionAge >= 90,
  };
}

// ============================================
// NEW: Advanced Calculation Engine
// ============================================

/**
 * Calculate complete year-by-year projection from RetirementData
 * Accounts for: salary growth, contributions, employer match, investment returns,
 * inflation, and retirement withdrawals
 */
export function calculateProjection(
  data: RetirementData,
  config: Partial<CalculationConfig> = {}
): FullProjectionResult {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };
  const yearlyData = generateYearlyBreakdown(data, fullConfig);
  const summary = calculateProjectionSummary(yearlyData, data);
  const milestones = calculateMilestones(data, yearlyData);
  const retirementReadiness = assessRetirementReadiness(data, summary);

  return {
    yearlyData,
    summary,
    milestones,
    retirementReadiness,
  };
}

/**
 * Generate detailed year-by-year breakdown
 * Models both accumulation (working) and decumulation (retirement) phases
 */
export function generateYearlyBreakdown(
  data: RetirementData,
  config: Partial<CalculationConfig> = {}
): YearlyData[] {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };
  const { personal, income, savings, investments } = data;
  const results: YearlyData[] = [];

  // Initialize tracking variables
  let balance = savings.currentSavings;
  let salary = income.annualSalary;
  let cumulativeContributions = savings.currentSavings;
  let cumulativeReturns = 0;
  let cumulativeWithdrawals = 0;
  let inflationFactor = 1;

  // Calculate withdrawal amount based on strategy
  let annualWithdrawal = 0;
  let initialWithdrawalAmount = 0;

  // Project from current age to life expectancy
  for (let age = personal.currentAge; age <= personal.lifeExpectancy; age++) {
    const year = CURRENT_YEAR + (age - personal.currentAge);
    const phase = age < personal.retirementAge ? "working" : "retired";
    const startingBalance = balance;

    // Update inflation factor
    if (age > personal.currentAge) {
      inflationFactor *= 1 + fullConfig.inflationRate / 100;
    }

    // Working phase: accumulation
    let personalContribution = 0;
    let employerMatch = 0;
    let salaryGrowth = 0;

    if (phase === "working") {
      // Calculate annual contribution
      personalContribution = savings.monthlyContribution * 12;

      // Calculate employer match
      // Employer matches X% of contributions up to Y% of salary
      const maxMatchableSalary = salary * (savings.employerMatchLimit / 100);
      const matchableContribution = Math.min(personalContribution, maxMatchableSalary);
      employerMatch = matchableContribution * (savings.employerMatch / 100);

      // Add contributions to balance
      const totalContribution = personalContribution + employerMatch;
      balance += totalContribution;
      cumulativeContributions += totalContribution;

      // Calculate salary growth for next year
      if (age < personal.retirementAge - 1) {
        salaryGrowth = salary * (income.expectedRaisePercent / 100);
        salary += salaryGrowth;
      }

      // Investment returns on balance (end of year)
      const returns = balance * (investments.expectedReturnRate / 100);
      balance += returns;
      cumulativeReturns += returns;
    } else {
      // Retirement phase: decumulation
      
      // Calculate withdrawal based on strategy
      if (age === personal.retirementAge) {
        // First year of retirement - set initial withdrawal
        if (fullConfig.withdrawalStrategy.type === "fixed_percent") {
          initialWithdrawalAmount = startingBalance * (fullConfig.withdrawalStrategy.rate / 100);
        } else {
          initialWithdrawalAmount = fullConfig.withdrawalStrategy.rate;
        }
        annualWithdrawal = initialWithdrawalAmount;
      } else if (fullConfig.withdrawalStrategy.adjustForInflation) {
        // Adjust withdrawal for inflation
        annualWithdrawal = initialWithdrawalAmount * inflationFactor;
      }

      // Investment returns first (before withdrawal)
      const returns = balance * (investments.expectedReturnRate / 100);
      balance += returns;
      cumulativeReturns += returns;

      // Then withdraw
      const actualWithdrawal = Math.min(annualWithdrawal, balance);
      balance -= actualWithdrawal;
      cumulativeWithdrawals += actualWithdrawal;
    }

    const investmentReturns = balance - startingBalance - 
      (phase === "working" ? personalContribution + employerMatch : 0) +
      (phase === "retired" ? annualWithdrawal : 0);

    results.push({
      year,
      age,
      phase,
      salary: phase === "working" ? Math.round(salary) : 0,
      salaryGrowth: Math.round(salaryGrowth),
      personalContribution: Math.round(personalContribution),
      employerMatch: Math.round(employerMatch),
      totalContribution: Math.round(personalContribution + employerMatch),
      startingBalance: Math.round(startingBalance),
      investmentReturns: Math.round(investmentReturns),
      endingBalance: Math.round(Math.max(0, balance)),
      withdrawal: phase === "retired" ? Math.round(annualWithdrawal) : 0,
      inflationFactor,
      realBalance: Math.round(Math.max(0, balance) / inflationFactor),
      realWithdrawal: phase === "retired" ? Math.round(annualWithdrawal / inflationFactor) : 0,
      cumulativeContributions: Math.round(cumulativeContributions),
      cumulativeReturns: Math.round(cumulativeReturns),
      cumulativeWithdrawals: Math.round(cumulativeWithdrawals),
    });

    // Stop if balance depleted
    if (balance <= 0 && phase === "retired") {
      break;
    }
  }

  return results;
}

/**
 * Calculate projection summary statistics
 */
function calculateProjectionSummary(
  yearlyData: YearlyData[],
  data: RetirementData
): ProjectionSummary {
  const retirementYear = yearlyData.find(y => y.age === data.personal.retirementAge);
  const finalYear = yearlyData[yearlyData.length - 1];
  const workingYears = yearlyData.filter(y => y.phase === "working");
  const retiredYears = yearlyData.filter(y => y.phase === "retired");

  const totalPersonalContributions = workingYears.reduce((sum, y) => sum + y.personalContribution, 0);
  const totalEmployerContributions = workingYears.reduce((sum, y) => sum + y.employerMatch, 0);

  // Check if savings depleted before life expectancy
  const depletionYear = yearlyData.find(y => y.phase === "retired" && y.endingBalance <= 0);
  const depletionAge = depletionYear ? depletionYear.age : null;

  // Calculate average annual return (geometric mean)
  const totalYears = yearlyData.length;
  const avgAnnualReturn = totalYears > 0 
    ? (Math.pow((finalYear.endingBalance + finalYear.cumulativeWithdrawals) / 
        (data.savings.currentSavings + totalPersonalContributions + totalEmployerContributions), 
        1 / totalYears) - 1) * 100
    : 0;

  return {
    balanceAtRetirement: retirementYear?.startingBalance ?? 0,
    realBalanceAtRetirement: retirementYear ? Math.round(retirementYear.startingBalance / retirementYear.inflationFactor) : 0,
    ageAtRetirement: data.personal.retirementAge,
    totalPersonalContributions: Math.round(totalPersonalContributions),
    totalEmployerContributions: Math.round(totalEmployerContributions),
    totalContributions: Math.round(totalPersonalContributions + totalEmployerContributions + data.savings.currentSavings),
    totalInvestmentReturns: Math.round(finalYear.cumulativeReturns),
    averageAnnualReturn: Math.round(avgAnnualReturn * 10) / 10,
    totalWithdrawals: Math.round(finalYear.cumulativeWithdrawals),
    yearsOfRetirement: retiredYears.length,
    finalBalance: Math.round(finalYear.endingBalance),
    depletionAge,
    initialMonthlyIncome: retirementYear ? Math.round(retirementYear.withdrawal / 12) : 0,
    inflationAdjustedMonthlyIncome: retirementYear 
      ? Math.round((retirementYear.withdrawal / retirementYear.inflationFactor) / 12)
      : 0,
  };
}

/**
 * Calculate monthly retirement income using various methods
 * @param totalSavings - Total savings at retirement
 * @param yearsInRetirement - Expected years in retirement
 * @param withdrawalRate - Annual withdrawal rate (default 4%)
 */
export function calculateMonthlyRetirementIncome(
  totalSavings: number,
  yearsInRetirement: number,
  withdrawalRate: number = DEFAULT_WITHDRAWAL_RATE
): number {
  // Simple percentage-based calculation (4% rule)
  const annualIncome = totalSavings * (withdrawalRate / 100);
  return Math.round(annualIncome / 12);
}

/**
 * Calculate monthly income with growth during retirement
 * Accounts for continued investment growth even during withdrawal
 */
export function calculateMonthlyRetirementIncomeWithGrowth(
  totalSavings: number,
  years: number,
  expectedReturn: number = 5,
  inflationRate: number = DEFAULT_INFLATION_RATE
): number {
  // PMT formula for annuity with growth
  const realReturn = (1 + expectedReturn / 100) / (1 + inflationRate / 100) - 1;
  const months = years * 12;
  const monthlyRate = realReturn / 12;

  if (monthlyRate === 0) {
    return Math.round(totalSavings / months);
  }

  // Present Value of Annuity formula solved for payment
  const payment = totalSavings * (monthlyRate * Math.pow(1 + monthlyRate, months)) / 
    (Math.pow(1 + monthlyRate, months) - 1);

  return Math.round(payment);
}

/**
 * Calculate the savings gap between projected and needed savings
 */
export function calculateSavingsGap(data: RetirementData): SavingsGapAnalysis {
  const { personal, income, savings, investments } = data;

  // Calculate projected savings at retirement
  const yearsToRetirement = personal.retirementAge - personal.currentAge;
  const monthlyRate = investments.expectedReturnRate / 100 / 12;
  const months = yearsToRetirement * 12;

  // Future value of current savings
  const fvCurrentSavings = savings.currentSavings * Math.pow(1 + monthlyRate, months);

  // Future value of monthly contributions (with employer match)
  const maxMatchableSalary = income.annualSalary * (savings.employerMatchLimit / 100);
  const monthlyContrib = savings.monthlyContribution;
  const monthlyMatch = Math.min(monthlyContrib, maxMatchableSalary / 12) * (savings.employerMatch / 100);
  const totalMonthlyContrib = monthlyContrib + monthlyMatch;

  const fvContributions = totalMonthlyContrib * 
    ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);

  const projectedSavings = fvCurrentSavings + fvContributions;

  // Calculate needed savings for desired lifestyle (80% of final salary)
  const finalSalary = income.annualSalary * 
    Math.pow(1 + income.expectedRaisePercent / 100, yearsToRetirement);
  const desiredAnnualIncome = finalSalary * 0.8;
  
  // Using 4% rule: needed = annual income / 0.04
  const neededSavings = desiredAnnualIncome / (DEFAULT_WITHDRAWAL_RATE / 100);

  const gap = neededSavings - projectedSavings;
  const percentageOfGoal = (projectedSavings / neededSavings) * 100;

  // Calculate how much more monthly contribution is needed to close the gap
  let monthlyIncreaseNeeded = 0;
  if (gap > 0) {
    // Solve for additional monthly payment needed
    monthlyIncreaseNeeded = gap / ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  }

  // Calculate additional years needed at current contribution
  let additionalYearsNeeded = 0;
  if (gap > 0 && projectedSavings > 0) {
    // Find how many more years until projected catches up
    let futureBalance = projectedSavings;
    while (futureBalance < neededSavings && additionalYearsNeeded < 30) {
      for (let m = 0; m < 12; m++) {
        futureBalance += totalMonthlyContrib;
        futureBalance *= 1 + monthlyRate;
      }
      additionalYearsNeeded++;
    }
  }

  // Calculate alternative retirement age to meet goal
  let alternativeRetirementAge: number | null = null;
  if (gap > 0) {
    const targetAge = personal.retirementAge + additionalYearsNeeded;
    if (targetAge <= personal.lifeExpectancy - 10) {
      alternativeRetirementAge = targetAge;
    }
  }

  return {
    currentSavings: Math.round(savings.currentSavings),
    projectedSavings: Math.round(projectedSavings),
    neededSavings: Math.round(neededSavings),
    gap: Math.round(gap),
    percentageOfGoal: Math.round(percentageOfGoal * 10) / 10,
    monthlyIncreaseNeeded: Math.round(monthlyIncreaseNeeded),
    additionalYearsNeeded,
    alternativeRetirementAge,
  };
}

/**
 * Calculate financial milestones with achievement dates
 */
export function calculateMilestones(
  data: RetirementData,
  yearlyData?: YearlyData[]
): Milestone[] {
  const breakdown = yearlyData ?? generateYearlyBreakdown(data);
  const milestones: Milestone[] = [];

  // Add savings milestones
  for (const milestone of SAVINGS_MILESTONES) {
    const achievementYear = breakdown.find(y => y.endingBalance >= milestone.amount);
    
    milestones.push({
      type: milestone.type,
      label: milestone.label,
      description: `Reach ${milestone.label} in total savings`,
      age: achievementYear?.age ?? 0,
      year: achievementYear?.year ?? 0,
      value: milestone.amount,
      achieved: achievementYear !== undefined,
    });
  }

  // Add FIRE milestones
  const fireNumbers = calculateFireNumbers(data);

  // Coast FIRE
  milestones.push({
    type: "coast_fire",
    label: "Coast FIRE",
    description: "Enough saved that you could stop contributing and still retire on time",
    age: fireNumbers.coastFire.age ?? 0,
    year: fireNumbers.coastFire.age 
      ? CURRENT_YEAR + (fireNumbers.coastFire.age - data.personal.currentAge)
      : 0,
    value: fireNumbers.coastFire.amount,
    achieved: fireNumbers.coastFire.age !== null,
  });

  // Lean FIRE
  milestones.push({
    type: "lean_fire",
    label: "Lean FIRE",
    description: "25x minimal living expenses saved",
    age: fireNumbers.leanFire.age ?? 0,
    year: fireNumbers.leanFire.age 
      ? CURRENT_YEAR + (fireNumbers.leanFire.age - data.personal.currentAge)
      : 0,
    value: fireNumbers.leanFire.amount,
    achieved: fireNumbers.leanFire.age !== null,
  });

  // Regular FIRE
  milestones.push({
    type: "fire",
    label: "FIRE",
    description: "25x current living expenses saved",
    age: fireNumbers.fire.age ?? 0,
    year: fireNumbers.fire.age 
      ? CURRENT_YEAR + (fireNumbers.fire.age - data.personal.currentAge)
      : 0,
    value: fireNumbers.fire.amount,
    achieved: fireNumbers.fire.age !== null,
  });

  // Fat FIRE
  milestones.push({
    type: "fat_fire",
    label: "Fat FIRE",
    description: "25x comfortable lifestyle expenses saved",
    age: fireNumbers.fatFire.age ?? 0,
    year: fireNumbers.fatFire.age 
      ? CURRENT_YEAR + (fireNumbers.fatFire.age - data.personal.currentAge)
      : 0,
    value: fireNumbers.fatFire.amount,
    achieved: fireNumbers.fatFire.age !== null,
  });

  // Retirement milestone
  const retirementYear = breakdown.find(y => y.age === data.personal.retirementAge);
  milestones.push({
    type: "retirement",
    label: "Target Retirement",
    description: `Retire at age ${data.personal.retirementAge}`,
    age: data.personal.retirementAge,
    year: CURRENT_YEAR + (data.personal.retirementAge - data.personal.currentAge),
    value: retirementYear?.startingBalance ?? 0,
    achieved: true, // This is a target, not achievement
  });

  // Sort by age
  return milestones.sort((a, b) => (a.age || 999) - (b.age || 999));
}

/**
 * Calculate FIRE (Financial Independence Retire Early) numbers
 */
export function calculateFireNumbers(data: RetirementData): FireNumbers {
  const breakdown = generateYearlyBreakdown(data);

  // Estimate annual expenses (assume 70% of salary)
  const currentExpenses = data.income.annualSalary * 0.7;
  const leanExpenses = currentExpenses * 0.5; // 50% of normal expenses
  const fatExpenses = currentExpenses * 1.5; // 150% of normal expenses

  // 25x rule for FIRE numbers
  const leanFireAmount = leanExpenses * 25;
  const fireAmount = currentExpenses * 25;
  const fatFireAmount = fatExpenses * 25;

  // Coast FIRE: amount needed now that will grow to FIRE number by retirement
  const yearsToRetirement = data.personal.retirementAge - data.personal.currentAge;
  const coastFireAmount = fireAmount / Math.pow(1 + data.investments.expectedReturnRate / 100, yearsToRetirement);

  // Find when each milestone is achieved
  const findAchievementAge = (amount: number): number | null => {
    const achievement = breakdown.find(y => y.endingBalance >= amount);
    return achievement?.age ?? null;
  };

  return {
    coastFire: {
      amount: Math.round(coastFireAmount),
      age: findAchievementAge(coastFireAmount),
      description: "Stop contributing, let compound interest do the rest",
    },
    leanFire: {
      amount: Math.round(leanFireAmount),
      age: findAchievementAge(leanFireAmount),
      description: "Retire with minimal/frugal lifestyle",
    },
    fire: {
      amount: Math.round(fireAmount),
      age: findAchievementAge(fireAmount),
      description: "Retire with current lifestyle maintained",
    },
    fatFire: {
      amount: Math.round(fatFireAmount),
      age: findAchievementAge(fatFireAmount),
      description: "Retire with enhanced/comfortable lifestyle",
    },
  };
}

/**
 * Assess overall retirement readiness
 */
function assessRetirementReadiness(
  data: RetirementData,
  summary: ProjectionSummary
): RetirementReadiness {
  const gapAnalysis = calculateSavingsGap(data);
  const recommendations: string[] = [];

  // Calculate readiness score (0-100)
  let score = 0;
  
  // Base score on percentage of goal (max 50 points)
  score += Math.min(50, gapAnalysis.percentageOfGoal * 0.5);

  // Bonus for no depletion (20 points)
  if (summary.depletionAge === null) {
    score += 20;
  } else {
    // Partial credit based on how long savings last
    const yearsLasting = summary.depletionAge - data.personal.retirementAge;
    const expectedYears = data.personal.lifeExpectancy - data.personal.retirementAge;
    score += 20 * (yearsLasting / expectedYears);
  }

  // Bonus for employer match utilization (10 points)
  const maxMatchableContribution = data.income.annualSalary * (data.savings.employerMatchLimit / 100);
  const annualContribution = data.savings.monthlyContribution * 12;
  if (annualContribution >= maxMatchableContribution) {
    score += 10;
  } else {
    score += 10 * (annualContribution / maxMatchableContribution);
    recommendations.push(
      `Increase contributions to ${formatCurrency(maxMatchableContribution / 12)}/month to maximize employer match`
    );
  }

  // Bonus for starting early (10 points)
  const yearsToRetirement = data.personal.retirementAge - data.personal.currentAge;
  if (yearsToRetirement >= 25) {
    score += 10;
  } else {
    score += 10 * (yearsToRetirement / 25);
  }

  // Bonus for appropriate savings rate (10 points)
  const savingsRate = (annualContribution / data.income.annualSalary) * 100;
  if (savingsRate >= 15) {
    score += 10;
  } else {
    score += 10 * (savingsRate / 15);
    recommendations.push(
      `Aim to save at least 15% of income (currently ${savingsRate.toFixed(1)}%)`
    );
  }

  score = Math.round(Math.min(100, Math.max(0, score)));

  // Determine status
  let status: RetirementReadiness["status"];
  let message: string;

  if (score >= 80) {
    status = "ahead";
    message = "Excellent! You're ahead of schedule for a comfortable retirement.";
  } else if (score >= 60) {
    status = "on_track";
    message = "Good progress! You're on track for your retirement goals.";
  } else if (score >= 40) {
    status = "needs_attention";
    message = "Your retirement plan needs some adjustments to meet your goals.";
  } else {
    status = "at_risk";
    message = "Your retirement savings are at risk. Consider significant changes.";
  }

  // Add gap-based recommendations
  if (gapAnalysis.gap > 0) {
    if (gapAnalysis.monthlyIncreaseNeeded <= data.income.annualSalary * 0.1 / 12) {
      recommendations.push(
        `Increase monthly contributions by ${formatCurrency(gapAnalysis.monthlyIncreaseNeeded)} to close the gap`
      );
    }
    if (gapAnalysis.alternativeRetirementAge) {
      recommendations.push(
        `Consider retiring at age ${gapAnalysis.alternativeRetirementAge} instead of ${data.personal.retirementAge}`
      );
    }
  }

  // Add depletion warning
  if (summary.depletionAge !== null) {
    recommendations.push(
      `Warning: Savings projected to deplete at age ${summary.depletionAge}`
    );
  }

  return {
    score,
    status,
    message,
    recommendations,
    savingsGap: gapAnalysis.gap,
    monthlyGap: gapAnalysis.monthlyIncreaseNeeded,
    projectedVsNeeded: {
      projected: gapAnalysis.projectedSavings,
      needed: gapAnalysis.neededSavings,
      difference: gapAnalysis.gap,
      percentageOfGoal: gapAnalysis.percentageOfGoal,
    },
  };
}

// ============================================
// Utility Functions
// ============================================

export function formatCompactNumber(value: number): string {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(2)}M`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return `$${value.toFixed(0)}`;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

/**
 * Calculate compound growth over time
 */
export function calculateCompoundGrowth(
  principal: number,
  monthlyContribution: number,
  annualRate: number,
  years: number
): number {
  const monthlyRate = annualRate / 100 / 12;
  const months = years * 12;

  // Future value of initial principal
  const principalFV = principal * Math.pow(1 + monthlyRate, months);

  // Future value of monthly contributions (annuity)
  const contributionsFV =
    monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);

  return principalFV + contributionsFV;
}

/**
 * Adjust a value for inflation
 */
export function adjustForInflation(
  amount: number,
  inflationRate: number,
  years: number
): number {
  return amount / Math.pow(1 + inflationRate / 100, years);
}

/**
 * Calculate present value of future amount
 */
export function calculatePresentValue(
  futureValue: number,
  annualRate: number,
  years: number
): number {
  return futureValue / Math.pow(1 + annualRate / 100, years);
}

/**
 * Calculate years to reach a savings goal
 */
export function calculateYearsToGoal(
  currentSavings: number,
  monthlyContribution: number,
  annualRate: number,
  goalAmount: number
): number {
  const monthlyRate = annualRate / 100 / 12;
  
  // Use iterative approach for accuracy
  let balance = currentSavings;
  let months = 0;
  const maxMonths = 600; // 50 years max

  while (balance < goalAmount && months < maxMonths) {
    balance += monthlyContribution;
    balance *= 1 + monthlyRate;
    months++;
  }

  return Math.round(months / 12 * 10) / 10;
}
