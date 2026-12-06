import * as XLSX from 'xlsx';
import type {
  BusinessStory,
  DriverAnalysisItem,
  EmployeeRecord,
  FilterState,
  KpiSummary,
  RetentionStrategy,
} from '../types/hr';
import { REQUIRED_COLUMNS } from './analytics';

export interface ParseResult {
  records: EmployeeRecord[];
  fileName: string;
}

function toNumber(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[₹,\s]/g, '').trim();
    if (cleaned === '') return fallback;
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function toStringClean(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

export function parseWorkbookBuffer(
  buffer: ArrayBuffer,
  fileName: string
): ParseResult {
  const lower = fileName.toLowerCase();
  if (
    !lower.endsWith('.xlsx') &&
    !lower.endsWith('.xls') &&
    !lower.endsWith('.csv')
  ) {
    throw new Error(
      'Unsupported file format. Please upload an .xlsx, .xls, or .csv file.'
    );
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array' });
  } catch {
    throw new Error(
      'Could not read the uploaded spreadsheet. Please check that the file is not corrupted.'
    );
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded workbook does not contain any sheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (rawRows.length === 0) {
    throw new Error('The uploaded file contains 0 employee data rows.');
  }

  const firstRowKeys = new Set(Object.keys(rawRows[0]).map((k) => k.trim()));
  const missingCols = REQUIRED_COLUMNS.filter((col) => !firstRowKeys.has(col));
  if (missingCols.length > 0) {
    throw new Error(
      `Missing required column(s): ${missingCols.join(', ')}. Ensure your file matches the 21-column HR Attrition schema.`
    );
  }

  const records: EmployeeRecord[] = rawRows.map((raw, idx) => {
    // Normalize trimmed keys just in case headers had trailing whitespace
    const row: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) {
      row[k.trim()] = v;
    }

    const empId = toStringClean(row.Employee_ID) || `ROW-${idx + 1}`;
    const dept = toStringClean(row.Department);
    const jobLevel = toStringClean(row.Job_Level);
    const location = toStringClean(row.Location);
    const attritionRaw = toStringClean(row.Attrition).toLowerCase();
    const attrition: 'Yes' | 'No' =
      attritionRaw === 'yes' || attritionRaw === '1' || attritionRaw === 'true'
        ? 'Yes'
        : 'No';

    if (!dept || !jobLevel || !location) {
      throw new Error(
        `Row ${idx + 2} (${empId}) is missing Department, Job_Level, or Location.`
      );
    }

    const overtimeRaw = toStringClean(row.Overtime).toLowerCase();
    const overtime =
      overtimeRaw === 'yes' || overtimeRaw === '1' || overtimeRaw === 'true'
        ? 'Yes'
        : 'No';

    return {
      Employee_ID: empId,
      Department: dept,
      Job_Level: jobLevel,
      Location: location,
      Gender: toStringClean(row.Gender) || 'Unspecified',
      Age: toNumber(row.Age, 30),
      Tenure_Years: toNumber(row.Tenure_Years, 0),
      Annual_CTC_Lakh: toNumber(row.Annual_CTC_Lakh, 0),
      Work_Mode: toStringClean(row.Work_Mode) || 'Office',
      Commute_Minutes: toNumber(row.Commute_Minutes, 0),
      Overtime: overtime,
      Job_Satisfaction: toNumber(row.Job_Satisfaction, 3),
      Work_Life_Balance: toNumber(row.Work_Life_Balance, 3),
      Manager_Rating: toNumber(row.Manager_Rating, 3),
      Performance_Rating: toNumber(row.Performance_Rating, 3),
      Years_Since_Promotion: toNumber(row.Years_Since_Promotion, 0),
      Training_Hours: toNumber(row.Training_Hours, 0),
      Attrition: attrition,
      Exit_Date: attrition === 'Yes' ? toStringClean(row.Exit_Date) : '',
      Exit_Type:
        attrition === 'Yes' ? toStringClean(row.Exit_Type) || 'Voluntary' : '',
      Exit_Reason:
        attrition === 'Yes'
          ? toStringClean(row.Exit_Reason) || 'Not specified'
          : '',
    };
  });

  return { records, fileName };
}

function escapeCsvField(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateFilteredCsv(records: EmployeeRecord[]): string {
  const header = REQUIRED_COLUMNS.join(',');
  const lines = records.map((row) =>
    REQUIRED_COLUMNS.map((col) => escapeCsvField(row[col])).join(',')
  );
  return [header, ...lines].join('\n');
}

export function generateStoryReport(params: {
  datasetName: string;
  filters: FilterState;
  kpis: KpiSummary;
  story: BusinessStory;
  drivers: DriverAnalysisItem[];
  strategies: RetentionStrategy[];
}): string {
  const { datasetName, filters, kpis, story, drivers, strategies } = params;
  const lines: string[] = [
    'ATTRITIONLENS – HR ATTRITION STORY DESK',
    'Executive Workforce Attrition Brief',
    '====================================================================',
    `Source Dataset: ${datasetName}`,
    `Filter Scope: Department=${filters.department} | Job Level=${filters.jobLevel} | Location=${filters.location}`,
    `Generated: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '1. KEY PERFORMANCE INDICATORS',
    `- Total Headcount: ${kpis.totalHeadcount.toLocaleString()}`,
    `- Total Employee Exits: ${kpis.totalExits.toLocaleString()} (${kpis.voluntaryExits} Voluntary / ${kpis.involuntaryExits} Involuntary)`,
    `- Overall Attrition Rate: ${kpis.attritionRate.toFixed(2)}%`,
    `- Average Tenure (Employees Who Left): ${kpis.avgTenureLeft.toFixed(2)} yrs (Retained: ${kpis.avgTenureStayed.toFixed(2)} yrs)`,
    '',
    '2. BUSINESS STORYTELLING',
    `[CONTEXT – What is happening?]`,
    story.context.headline,
    ...story.context.paragraphs,
    '',
    `[INSIGHT – What does the data reveal?]`,
    story.insight.headline,
    ...story.insight.paragraphs,
    '',
    `[RECOMMENDED ACTION – What should HR do?]`,
    story.recommendedAction.headline,
    ...story.recommendedAction.paragraphs,
    ...story.recommendedAction.actionItems.map((item) => `  * ${item}`),
    '',
    '3. BUSINESS ANALYSIS SUMMARY (8 WORKFORCE FACTORS)',
    ...drivers.map(
      (d) =>
        `- ${d.title}: ${d.headlineMetric} (Left: ${d.avgLeftLabel} | Stayed: ${d.avgStayedLabel}) — ${d.summaryText}`
    ),
    '',
    '4. RECOMMENDED HR RETENTION STRATEGIES (OBSERVED BASELINES VS. PROPOSED HR TARGETS)',
    'Note: Baselines reflect observed metrics in the active dataset; targets are proposed HR goals for future tracking, not measured outcomes.',
    ...strategies.flatMap((s) => [
      `${s.title}`,
      `  Target Segment: ${s.targetSegment}`,
      `  Observed Evidence: ${s.baselineEvidence}`,
      `  Rationale: ${s.rationale}`,
      ...s.successIndicators.map(
        (kpi) =>
          `  KPI -> ${kpi.metric}: Observed Baseline ${kpi.baseline} -> Proposed HR Target ${kpi.target} (${kpi.horizon})`
      ),
      '',
    ]),
  ];

  return lines.join('\n');
}
