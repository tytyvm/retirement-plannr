// Retirement projection types

export interface UserProfile {
  name: string;
  email: string;
}

export interface PersonalInfo {
  currentAge: number;
  retirementAge: number;
  lifeExpectancy: number;
}

export interface IncomeInfo {
  annualSalary: number;
  expectedRaisePercent: number;
}

export interface SavingsInfo {
  currentSavings: number;
  monthlyContribution: number;
  employerMatch: number; // percentage
  employerMatchLimit: number; // percentage of salary
}

export interface InvestmentInfo {
  expectedReturnRate: number;
  inflationRate: number;
  riskTolerance: "conservative" | "moderate" | "aggressive";
}

export interface RetirementData {
  personal: PersonalInfo;
  income: IncomeInfo;
  savings: SavingsInfo;
  investments: InvestmentInfo;
  profile: UserProfile;
}

export interface ProjectionResult {
  year: number;
  age: number;
  balance: number;
  contributions: number;
  returns: number;
  inflationAdjustedBalance: number;
}

export interface RetirementSummary {
  totalSavingsAtRetirement: number;
  totalContributions: number;
  totalReturns: number;
  yearsToRetirement: number;
  yearsInRetirement: number;
  monthlyIncomeAtRetirement: number;
  savingsDepletionAge: number | null;
  isOnTrack: boolean;
}

export type EditableField = 
  | "currentSavings"
  | "monthlyContribution"
  | "retirementAge"
  | "currentAge"
  | "expectedReturnRate"
  | "annualSalary";

export interface FieldConfig {
  key: EditableField;
  label: string;
  description: string;
  type: "currency" | "percent" | "number";
  min?: number;
  max?: number;
  step?: number;
}

// ============================================
// Advanced Calculation Types
// ============================================

/** Phase of the retirement journey */
export type LifePhase = "working" | "retired";

/** Yearly breakdown of finances */
export interface YearlyData {
  year: number;
  age: number;
  phase: LifePhase;
  // Income
  salary: number;
  salaryGrowth: number;
  // Contributions
  personalContribution: number;
  employerMatch: number;
  totalContribution: number;
  // Portfolio
  startingBalance: number;
  investmentReturns: number;
  endingBalance: number;
  // Withdrawals (retirement phase)
  withdrawal: number;
  // Inflation adjusted values
  inflationFactor: number;
  realBalance: number; // inflation-adjusted balance
  realWithdrawal: number; // inflation-adjusted withdrawal
  // Running totals
  cumulativeContributions: number;
  cumulativeReturns: number;
  cumulativeWithdrawals: number;
}

/** Complete projection result with all phases */
export interface FullProjectionResult {
  yearlyData: YearlyData[];
  summary: ProjectionSummary;
  milestones: Milestone[];
  retirementReadiness: RetirementReadiness;
}

/** Summary statistics for the projection */
export interface ProjectionSummary {
  // At retirement
  balanceAtRetirement: number;
  realBalanceAtRetirement: number;
  ageAtRetirement: number;
  // Contributions
  totalPersonalContributions: number;
  totalEmployerContributions: number;
  totalContributions: number;
  // Returns
  totalInvestmentReturns: number;
  averageAnnualReturn: number;
  // Retirement phase
  totalWithdrawals: number;
  yearsOfRetirement: number;
  finalBalance: number;
  depletionAge: number | null;
  // Income
  initialMonthlyIncome: number;
  inflationAdjustedMonthlyIncome: number;
}

/** Financial milestones */
export interface Milestone {
  type: MilestoneType;
  label: string;
  description: string;
  age: number;
  year: number;
  value: number;
  achieved: boolean;
}

export type MilestoneType = 
  | "savings_100k"
  | "savings_250k"
  | "savings_500k"
  | "savings_750k"
  | "savings_1m"
  | "savings_2m"
  | "savings_5m"
  | "coast_fire"
  | "lean_fire"
  | "fire"
  | "fat_fire"
  | "retirement";

/** Retirement readiness assessment */
export interface RetirementReadiness {
  score: number; // 0-100
  status: "on_track" | "needs_attention" | "at_risk" | "ahead";
  message: string;
  recommendations: string[];
  savingsGap: number;
  monthlyGap: number;
  projectedVsNeeded: {
    projected: number;
    needed: number;
    difference: number;
    percentageOfGoal: number;
  };
}

/** Withdrawal strategy options */
export interface WithdrawalStrategy {
  type: "fixed_percent" | "fixed_amount" | "dynamic";
  rate: number; // percentage for fixed_percent, amount for fixed_amount
  adjustForInflation: boolean;
}

/** Configuration options for calculations */
export interface CalculationConfig {
  withdrawalStrategy: WithdrawalStrategy;
  inflationRate: number;
  taxRate: number; // Optional: for after-tax calculations
  socialSecurityAge?: number;
  socialSecurityAmount?: number;
}

/** Savings gap analysis result */
export interface SavingsGapAnalysis {
  currentSavings: number;
  projectedSavings: number;
  neededSavings: number;
  gap: number;
  percentageOfGoal: number;
  monthlyIncreaseNeeded: number;
  additionalYearsNeeded: number;
  alternativeRetirementAge: number | null;
}

/** FIRE (Financial Independence Retire Early) numbers */
export interface FireNumbers {
  coastFire: {
    amount: number;
    age: number | null;
    description: string;
  };
  leanFire: {
    amount: number;
    age: number | null;
    description: string;
  };
  fire: {
    amount: number;
    age: number | null;
    description: string;
  };
  fatFire: {
    amount: number;
    age: number | null;
    description: string;
  };
}
