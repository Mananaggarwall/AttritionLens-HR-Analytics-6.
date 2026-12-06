export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No' | string;
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface KpiSummary {
  totalHeadcount: number;
  totalExits: number;
  retainedCount: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  avgTenureLeft: number;
  avgTenureStayed: number;
}

export interface SegmentMetric {
  name: string;
  total: number;
  exits: number;
  stayed: number;
  attritionRate: number;
  shareOfExits: number;
}

export interface ExitReasonMetric {
  reason: string;
  count: number;
  shareOfExits: number;
  voluntaryCount: number;
  involuntaryCount: number;
}

export interface DriverBucket {
  label: string;
  total: number;
  exits: number;
  stayed: number;
  attritionRate: number;
}

export type DriverKey =
  | 'overtime'
  | 'jobSatisfaction'
  | 'workLifeBalance'
  | 'managerRating'
  | 'annualSalary'
  | 'tenure'
  | 'yearsSincePromotion'
  | 'performanceRating';

export interface DriverAnalysisItem {
  key: DriverKey;
  title: string;
  headlineMetric: string;
  summaryText: string;
  avgLeftLabel: string;
  avgStayedLabel: string;
  buckets: DriverBucket[];
  riskDirection: 'high' | 'moderate' | 'neutral';
}

export interface BusinessStory {
  scopeLabel: string;
  context: {
    headline: string;
    paragraphs: string[];
    highlights: { label: string; value: string }[];
  };
  insight: {
    headline: string;
    paragraphs: string[];
    highlights: { label: string; value: string }[];
  };
  recommendedAction: {
    headline: string;
    paragraphs: string[];
    actionItems: string[];
  };
}

export interface RetentionStrategy {
  id: string;
  title: string;
  targetSegment: string;
  rationale: string;
  baselineEvidence: string;
  successIndicators: {
    metric: string;
    baseline: string;
    target: string;
    horizon: string;
  }[];
}
