import type {
  BusinessStory,
  DriverAnalysisItem,
  DriverBucket,
  EmployeeRecord,
  ExitReasonMetric,
  FilterState,
  KpiSummary,
  RetentionStrategy,
  SegmentMetric,
} from '../types/hr';

export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export function filterEmployees(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  return records.filter((row) => {
    if (filters.department !== 'All' && row.Department !== filters.department) {
      return false;
    }
    if (filters.jobLevel !== 'All' && row.Job_Level !== filters.jobLevel) {
      return false;
    }
    if (filters.location !== 'All' && row.Location !== filters.location) {
      return false;
    }
    return true;
  });
}

export function extractFilterOptions(records: EmployeeRecord[]) {
  const departments = Array.from(new Set(records.map((r) => r.Department))).sort();
  const jobLevels = Array.from(new Set(records.map((r) => r.Job_Level))).sort();
  const locations = Array.from(new Set(records.map((r) => r.Location))).sort();
  return { departments, jobLevels, locations };
}

function safeAvg(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function pct(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return (numerator / denominator) * 100;
}

export function computeKpis(records: EmployeeRecord[]): KpiSummary {
  const totalHeadcount = records.length;
  const exits = records.filter((r) => r.Attrition === 'Yes');
  const stayed = records.filter((r) => r.Attrition === 'No');
  const totalExits = exits.length;
  const retainedCount = stayed.length;
  const voluntaryExits = exits.filter(
    (r) => r.Exit_Type.toLowerCase() === 'voluntary'
  ).length;
  const involuntaryExits = exits.filter(
    (r) => r.Exit_Type.toLowerCase() === 'involuntary'
  ).length;

  return {
    totalHeadcount,
    totalExits,
    retainedCount,
    voluntaryExits,
    involuntaryExits,
    attritionRate: pct(totalExits, totalHeadcount),
    avgTenureLeft: safeAvg(exits.map((r) => r.Tenure_Years)),
    avgTenureStayed: safeAvg(stayed.map((r) => r.Tenure_Years)),
  };
}

export function groupAttritionByField(
  records: EmployeeRecord[],
  field: 'Department' | 'Job_Level' | 'Location',
  sortBy: 'rate' | 'name' = 'rate'
): SegmentMetric[] {
  const totalExitsAll = records.filter((r) => r.Attrition === 'Yes').length;
  const map = new Map<string, EmployeeRecord[]>();
  for (const row of records) {
    const key = row[field] || 'Unspecified';
    const arr = map.get(key);
    if (arr) {
      arr.push(row);
    } else {
      map.set(key, [row]);
    }
  }

  const result: SegmentMetric[] = [];
  for (const [name, rows] of map.entries()) {
    const total = rows.length;
    const exits = rows.filter((r) => r.Attrition === 'Yes').length;
    const stayed = total - exits;
    result.push({
      name,
      total,
      exits,
      stayed,
      attritionRate: pct(exits, total),
      shareOfExits: pct(exits, totalExitsAll),
    });
  }

  if (sortBy === 'name') {
    return result.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true })
    );
  }
  return result.sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  );
}

export function computeExitReasons(records: EmployeeRecord[]): ExitReasonMetric[] {
  const exits = records.filter((r) => r.Attrition === 'Yes');
  const totalExits = exits.length;
  const map = new Map<string, EmployeeRecord[]>();

  for (const row of exits) {
    const reason = row.Exit_Reason?.trim() || 'Not specified';
    const arr = map.get(reason);
    if (arr) {
      arr.push(row);
    } else {
      map.set(reason, [row]);
    }
  }

  const list: ExitReasonMetric[] = [];
  for (const [reason, rows] of map.entries()) {
    list.push({
      reason,
      count: rows.length,
      shareOfExits: pct(rows.length, totalExits),
      voluntaryCount: rows.filter(
        (r) => r.Exit_Type.toLowerCase() === 'voluntary'
      ).length,
      involuntaryCount: rows.filter(
        (r) => r.Exit_Type.toLowerCase() === 'involuntary'
      ).length,
    });
  }

  return list.sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
}

function buildBuckets(
  records: EmployeeRecord[],
  labels: string[],
  classifier: (r: EmployeeRecord) => string
): DriverBucket[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const l of labels) map.set(l, []);
  for (const r of records) {
    const key = classifier(r);
    const list = map.get(key);
    if (list) {
      list.push(r);
    } else {
      map.set(key, [r]);
    }
  }
  return Array.from(map.entries()).map(([label, rows]) => {
    const exits = rows.filter((x) => x.Attrition === 'Yes').length;
    return {
      label,
      total: rows.length,
      exits,
      stayed: rows.length - exits,
      attritionRate: pct(exits, rows.length),
    };
  });
}

export function analyzeBusinessDrivers(
  records: EmployeeRecord[]
): DriverAnalysisItem[] {
  const exits = records.filter((r) => r.Attrition === 'Yes');
  const stayed = records.filter((r) => r.Attrition === 'No');

  // 1. Overtime
  const otBuckets = buildBuckets(records, ['Yes', 'No'], (r) =>
    r.Overtime === 'Yes' ? 'Yes' : 'No'
  ).map((b) => ({
    ...b,
    label: b.label === 'Yes' ? 'Regular Overtime' : 'No Overtime',
  }));
  const otYes = otBuckets[0];
  const otNo = otBuckets[1];
  const otGap = otYes.attritionRate - otNo.attritionRate;

  // 2. Job Satisfaction (1-5)
  const jsBuckets = buildBuckets(records, ['1', '2', '3', '4', '5'], (r) =>
    String(Math.min(5, Math.max(1, Math.round(r.Job_Satisfaction))))
  ).map((b) => ({ ...b, label: `Score ${b.label}` }));
  const jsLowRows = records.filter((r) => r.Job_Satisfaction <= 2);
  const jsHighRows = records.filter((r) => r.Job_Satisfaction >= 3);
  const jsLowRate = pct(
    jsLowRows.filter((r) => r.Attrition === 'Yes').length,
    jsLowRows.length
  );
  const jsHighRate = pct(
    jsHighRows.filter((r) => r.Attrition === 'Yes').length,
    jsHighRows.length
  );

  // 3. Work-Life Balance (1-5)
  const wlbBuckets = buildBuckets(records, ['1', '2', '3', '4', '5'], (r) =>
    String(Math.min(5, Math.max(1, Math.round(r.Work_Life_Balance))))
  ).map((b) => ({ ...b, label: `Score ${b.label}` }));
  const wlbLowRows = records.filter((r) => r.Work_Life_Balance <= 2);
  const wlbHighRows = records.filter((r) => r.Work_Life_Balance >= 3);
  const wlbLowRate = pct(
    wlbLowRows.filter((r) => r.Attrition === 'Yes').length,
    wlbLowRows.length
  );
  const wlbHighRate = pct(
    wlbHighRows.filter((r) => r.Attrition === 'Yes').length,
    wlbHighRows.length
  );

  // 4. Manager Rating (1-5)
  const mgrBuckets = buildBuckets(records, ['1', '2', '3', '4', '5'], (r) =>
    String(Math.min(5, Math.max(1, Math.round(r.Manager_Rating))))
  ).map((b) => ({ ...b, label: `Rating ${b.label}` }));
  const mgrLowRows = records.filter((r) => r.Manager_Rating <= 2);
  const mgrHighRows = records.filter((r) => r.Manager_Rating >= 4);
  const mgrLowRate = pct(
    mgrLowRows.filter((r) => r.Attrition === 'Yes').length,
    mgrLowRows.length
  );
  const mgrHighRate = pct(
    mgrHighRows.filter((r) => r.Attrition === 'Yes').length,
    mgrHighRows.length
  );

  // 5. Annual Salary (CTC Lakh)
  const salBuckets = buildBuckets(
    records,
    ['< ₹6L', '₹6–10L', '₹10–16L', '₹16L+'],
    (r) =>
      r.Annual_CTC_Lakh < 6
        ? '< ₹6L'
        : r.Annual_CTC_Lakh < 10
          ? '₹6–10L'
          : r.Annual_CTC_Lakh < 16
            ? '₹10–16L'
            : '₹16L+'
  );
  const avgSalLeft = safeAvg(exits.map((r) => r.Annual_CTC_Lakh));
  const avgSalStayed = safeAvg(stayed.map((r) => r.Annual_CTC_Lakh));
  const salGapPct =
    avgSalStayed > 0 ? ((avgSalStayed - avgSalLeft) / avgSalStayed) * 100 : 0;

  // 6. Tenure
  const tenureBuckets = buildBuckets(
    records,
    ['< 1 yr', '1–3 yrs', '3–5 yrs', '5+ yrs'],
    (r) =>
      r.Tenure_Years < 1
        ? '< 1 yr'
        : r.Tenure_Years < 3
          ? '1–3 yrs'
          : r.Tenure_Years < 5
            ? '3–5 yrs'
            : '5+ yrs'
  );
  const avgTenLeft = safeAvg(exits.map((r) => r.Tenure_Years));
  const avgTenStayed = safeAvg(stayed.map((r) => r.Tenure_Years));

  // 7. Years Since Promotion
  const promoBuckets = buildBuckets(
    records,
    ['< 1 yr', '1–2 yrs', '2–4 yrs', '4+ yrs'],
    (r) =>
      r.Years_Since_Promotion < 1
        ? '< 1 yr'
        : r.Years_Since_Promotion < 2
          ? '1–2 yrs'
          : r.Years_Since_Promotion < 4
            ? '2–4 yrs'
            : '4+ yrs'
  );
  const avgPromoLeft = safeAvg(exits.map((r) => r.Years_Since_Promotion));
  const avgPromoStayed = safeAvg(stayed.map((r) => r.Years_Since_Promotion));
  const stagnantRate = promoBuckets[3].attritionRate;

  // 8. Performance Rating
  const perfBuckets = buildBuckets(records, ['1', '2', '3', '4', '5'], (r) =>
    String(Math.min(5, Math.max(1, Math.round(r.Performance_Rating))))
  ).map((b) => ({ ...b, label: `Rating ${b.label}` }));
  const highPerfRows = records.filter((r) => r.Performance_Rating >= 4);
  const highPerfExits = highPerfRows.filter((r) => r.Attrition === 'Yes').length;
  const highPerfStayed = highPerfRows.filter((r) => r.Attrition === 'No').length;
  const highPerfRate = pct(highPerfExits, highPerfRows.length);
  const highPerfRetentionRate = pct(highPerfStayed, highPerfRows.length);
  const highPerfShareOfExits = pct(highPerfExits, exits.length);

  const noExitsLabel = 'N/A (0 exits)';
  const noStayedLabel = 'N/A (0 retained)';

  return [
    {
      key: 'overtime',
      title: 'Overtime Workload',
      headlineMetric:
        records.length === 0
          ? 'N/A (0 staff)'
          : `${otYes.attritionRate.toFixed(1)}% vs ${otNo.attritionRate.toFixed(1)}%`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : `Employees working regular overtime exited at ${otYes.attritionRate.toFixed(1)}% (${otYes.exits}/${otYes.total}) compared to ${otNo.attritionRate.toFixed(1)}% (${otNo.exits}/${otNo.total}) without overtime — a ${otGap >= 0 ? '+' : ''}${otGap.toFixed(1)} pp observed difference.`,
      avgLeftLabel:
        exits.length === 0
          ? noExitsLabel
          : `${pct(exits.filter((r) => r.Overtime === 'Yes').length, exits.length).toFixed(1)}% overtime`,
      avgStayedLabel:
        stayed.length === 0
          ? noStayedLabel
          : `${pct(stayed.filter((r) => r.Overtime === 'Yes').length, stayed.length).toFixed(1)}% overtime`,
      buckets: otBuckets,
      riskDirection: otGap >= 8 ? 'high' : otGap >= 3 ? 'moderate' : 'neutral',
    },
    {
      key: 'jobSatisfaction',
      title: 'Job Satisfaction',
      headlineMetric:
        jsLowRows.length === 0
          ? 'N/A (0 low-score)'
          : `${jsLowRate.toFixed(1)}% low-score rate`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : `Low job satisfaction (scores 1–2) is associated with a ${jsLowRate.toFixed(1)}% attrition rate (${jsLowRows.filter((r) => r.Attrition === 'Yes').length}/${jsLowRows.length}) versus ${jsHighRate.toFixed(1)}% (${jsHighRows.filter((r) => r.Attrition === 'Yes').length}/${jsHighRows.length}) for scores 3–5.${exits.length > 0 ? ` Exited staff averaged ${safeAvg(exits.map((r) => r.Job_Satisfaction)).toFixed(2)}/5.` : ''}`,
      avgLeftLabel:
        exits.length === 0
          ? noExitsLabel
          : `${safeAvg(exits.map((r) => r.Job_Satisfaction)).toFixed(2)} / 5`,
      avgStayedLabel:
        stayed.length === 0
          ? noStayedLabel
          : `${safeAvg(stayed.map((r) => r.Job_Satisfaction)).toFixed(2)} / 5`,
      buckets: jsBuckets,
      riskDirection:
        jsLowRate - jsHighRate >= 8 ? 'high' : jsLowRate > jsHighRate ? 'moderate' : 'neutral',
    },
    {
      key: 'workLifeBalance',
      title: 'Work-Life Balance',
      headlineMetric:
        wlbLowRows.length === 0
          ? 'N/A (0 low-WLB)'
          : `${wlbLowRate.toFixed(1)}% low-WLB rate`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : `Employees reporting low work-life balance (scores 1–2) exited at ${wlbLowRate.toFixed(1)}% (${wlbLowRows.filter((r) => r.Attrition === 'Yes').length}/${wlbLowRows.length}) compared to ${wlbHighRate.toFixed(1)}% (${wlbHighRows.filter((r) => r.Attrition === 'Yes').length}/${wlbHighRows.length}) among scores 3–5.`,
      avgLeftLabel:
        exits.length === 0
          ? noExitsLabel
          : `${safeAvg(exits.map((r) => r.Work_Life_Balance)).toFixed(2)} / 5`,
      avgStayedLabel:
        stayed.length === 0
          ? noStayedLabel
          : `${safeAvg(stayed.map((r) => r.Work_Life_Balance)).toFixed(2)} / 5`,
      buckets: wlbBuckets,
      riskDirection:
        wlbLowRate - wlbHighRate >= 7 ? 'high' : wlbLowRate > wlbHighRate ? 'moderate' : 'neutral',
    },
    {
      key: 'managerRating',
      title: 'Manager Rating',
      headlineMetric:
        mgrLowRows.length === 0
          ? 'N/A (0 low-rating)'
          : `${mgrLowRate.toFixed(1)}% low-rating rate`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : `Employees rating managers 1–2 exited at ${mgrLowRate.toFixed(1)}% (${mgrLowRows.filter((r) => r.Attrition === 'Yes').length}/${mgrLowRows.length}) versus ${mgrHighRate.toFixed(1)}% (${mgrHighRows.filter((r) => r.Attrition === 'Yes').length}/${mgrHighRows.length}) when manager ratings are 4–5.`,
      avgLeftLabel:
        exits.length === 0
          ? noExitsLabel
          : `${safeAvg(exits.map((r) => r.Manager_Rating)).toFixed(2)} / 5`,
      avgStayedLabel:
        stayed.length === 0
          ? noStayedLabel
          : `${safeAvg(stayed.map((r) => r.Manager_Rating)).toFixed(2)} / 5`,
      buckets: mgrBuckets,
      riskDirection:
        mgrLowRate - mgrHighRate >= 7 ? 'high' : mgrLowRate > mgrHighRate ? 'moderate' : 'neutral',
    },
    {
      key: 'annualSalary',
      title: 'Annual Salary (CTC)',
      headlineMetric:
        exits.length === 0 || stayed.length === 0
          ? `Avg ₹${safeAvg(records.map((r) => r.Annual_CTC_Lakh)).toFixed(2)}L`
          : `₹${avgSalLeft.toFixed(2)}L vs ₹${avgSalStayed.toFixed(2)}L`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : exits.length === 0
            ? `Zero exits in selection; retained staff average ₹${avgSalStayed.toFixed(2)}L CTC.`
            : `Exited staff averaged ₹${avgSalLeft.toFixed(2)}L CTC versus ₹${avgSalStayed.toFixed(2)}L for retained staff (${salGapPct >= 0 ? `${salGapPct.toFixed(1)}% lower` : `${Math.abs(salGapPct).toFixed(1)}% higher`}). The <₹6L band shows a ${salBuckets[0].attritionRate.toFixed(1)}% attrition rate (${salBuckets[0].exits}/${salBuckets[0].total}).`,
      avgLeftLabel: exits.length === 0 ? noExitsLabel : `₹${avgSalLeft.toFixed(2)}L`,
      avgStayedLabel: stayed.length === 0 ? noStayedLabel : `₹${avgSalStayed.toFixed(2)}L`,
      buckets: salBuckets,
      riskDirection:
        salBuckets[0].attritionRate - salBuckets[3].attritionRate >= 8
          ? 'high'
          : salBuckets[0].attritionRate > salBuckets[3].attritionRate
            ? 'moderate'
            : 'neutral',
    },
    {
      key: 'tenure',
      title: 'Employee Tenure',
      headlineMetric:
        tenureBuckets[0].total === 0
          ? 'N/A (0 under 1 yr)'
          : `${tenureBuckets[0].attritionRate.toFixed(1)}% under 1 yr`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : `First-year employees (<1 yr tenure) exited at ${tenureBuckets[0].attritionRate.toFixed(1)}% (${tenureBuckets[0].exits}/${tenureBuckets[0].total}), compared to ${tenureBuckets[2].attritionRate.toFixed(1)}% (${tenureBuckets[2].exits}/${tenureBuckets[2].total}) in the 3–5 yr band.${exits.length > 0 ? ` Overall exited-staff tenure averages ${avgTenLeft.toFixed(2)} yrs.` : ''}`,
      avgLeftLabel: exits.length === 0 ? noExitsLabel : `${avgTenLeft.toFixed(2)} yrs`,
      avgStayedLabel: stayed.length === 0 ? noStayedLabel : `${avgTenStayed.toFixed(2)} yrs`,
      buckets: tenureBuckets,
      riskDirection:
        tenureBuckets[0].attritionRate >= 30
          ? 'high'
          : tenureBuckets[0].attritionRate >= 20
            ? 'moderate'
            : 'neutral',
    },
    {
      key: 'yearsSincePromotion',
      title: 'Years Since Promotion',
      headlineMetric:
        promoBuckets[3].total === 0
          ? 'N/A (0 at 4+ yrs)'
          : `${stagnantRate.toFixed(1)}% at 4+ yrs`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : `Employees at 4+ years since promotion exited at ${stagnantRate.toFixed(1)}% (${promoBuckets[3].exits}/${promoBuckets[3].total}), while employees under 1 year since promotion or hire exited at ${promoBuckets[0].attritionRate.toFixed(1)}% (${promoBuckets[0].exits}/${promoBuckets[0].total}).`,
      avgLeftLabel: exits.length === 0 ? noExitsLabel : `${avgPromoLeft.toFixed(2)} yrs`,
      avgStayedLabel: stayed.length === 0 ? noStayedLabel : `${avgPromoStayed.toFixed(2)} yrs`,
      buckets: promoBuckets,
      riskDirection: stagnantRate >= 28 ? 'high' : stagnantRate >= 20 ? 'moderate' : 'neutral',
    },
    {
      key: 'performanceRating',
      title: 'Performance Rating',
      headlineMetric:
        highPerfRows.length === 0
          ? 'N/A (0 rated 4–5)'
          : `${highPerfRate.toFixed(1)}% rate (${highPerfExits}/${highPerfRows.length})`,
      summaryText:
        records.length === 0
          ? 'No employee records in current selection.'
          : highPerfRows.length === 0
            ? 'No employees with performance ratings 4–5 in the current selection.'
            : `High performers (ratings 4–5, n=${highPerfRows.length}) recorded a ${highPerfRate.toFixed(1)}% attrition rate (${highPerfExits}/${highPerfRows.length}; retention rate ${highPerfRetentionRate.toFixed(1)}%, ${highPerfStayed}/${highPerfRows.length})${exits.length > 0 ? ` and accounted for ${highPerfShareOfExits.toFixed(1)}% of all ${exits.length} exits (${highPerfExits}/${exits.length})` : ''}.`,
      avgLeftLabel:
        exits.length === 0
          ? noExitsLabel
          : `${safeAvg(exits.map((r) => r.Performance_Rating)).toFixed(2)} / 5`,
      avgStayedLabel:
        stayed.length === 0
          ? noStayedLabel
          : `${safeAvg(stayed.map((r) => r.Performance_Rating)).toFixed(2)} / 5`,
      buckets: perfBuckets,
      riskDirection:
        highPerfShareOfExits >= 35 || highPerfRate >= 25 ? 'high' : 'neutral',
    },
  ];
}

export function formatScopeLabel(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(filters.department);
  if (filters.jobLevel !== 'All') parts.push(filters.jobLevel);
  if (filters.location !== 'All') parts.push(filters.location);
  return parts.length > 0 ? parts.join(' · ') : 'All Workforce Segments';
}

export function generateBusinessStory(
  records: EmployeeRecord[],
  filters: FilterState
): BusinessStory {
  const scopeLabel = formatScopeLabel(filters);
  const kpis = computeKpis(records);
  const depts = groupAttritionByField(records, 'Department');
  const levels = groupAttritionByField(records, 'Job_Level');
  const locs = groupAttritionByField(records, 'Location');
  const reasons = computeExitReasons(records);
  const drivers = analyzeBusinessDrivers(records);

  if (records.length === 0) {
    return {
      scopeLabel,
      context: {
        headline: 'No matching employee records in the current filter scope.',
        paragraphs: [
          'The selected combination of Department, Job Level, and Location returned 0 employees. Reset one or more filters to view workforce attrition metrics and narrative insights.',
        ],
        highlights: [
          { label: 'Headcount', value: '0' },
          { label: 'Exits', value: '0' },
          { label: 'Attrition Rate', value: '0.0%' },
        ],
      },
      insight: {
        headline: 'Insufficient sample size for statistical insight.',
        paragraphs: ['Broaden the active filters to examine attrition patterns across workforce segments.'],
        highlights: [],
      },
      recommendedAction: {
        headline: 'Reset filters to resume workforce diagnostics.',
        paragraphs: ['Select "All" on one or more dropdowns in the filter bar above.'],
        actionItems: ['Clear active filter constraints to inspect baseline retention risks.'],
      },
    };
  }

  const topDept = depts[0];
  const lowestDept = depts[depts.length - 1];
  const topLevel = levels[0];
  const topLoc = locs[0];
  const volShare = pct(kpis.voluntaryExits, kpis.totalExits);

  const otDriver = drivers.find((d) => d.key === 'overtime')!;
  const salDriver = drivers.find((d) => d.key === 'annualSalary')!;
  const tenDriver = drivers.find((d) => d.key === 'tenure')!;

  const wlbLowRows = records.filter((r) => r.Work_Life_Balance <= 2);
  const wlbLowExits = wlbLowRows.filter((r) => r.Attrition === 'Yes').length;
  const wlbLowRate = pct(wlbLowExits, wlbLowRows.length);
  const mgrLowRows = records.filter((r) => r.Manager_Rating <= 2);
  const mgrLowExits = mgrLowRows.filter((r) => r.Attrition === 'Yes').length;
  const mgrLowRate = pct(mgrLowExits, mgrLowRows.length);
  const jsLowRows = records.filter((r) => r.Job_Satisfaction <= 2);
  const jsLowExits = jsLowRows.filter((r) => r.Attrition === 'Yes').length;
  const jsLowRate = pct(jsLowExits, jsLowRows.length);
  const highPerfRows = records.filter((r) => r.Performance_Rating >= 4);
  const highPerfTotal = highPerfRows.length;
  const highPerfExits = highPerfRows.filter((r) => r.Attrition === 'Yes').length;
  const highPerfRate = pct(highPerfExits, highPerfTotal);
  const highPerfShareOfExits = pct(highPerfExits, kpis.totalExits);

  const otYes = otDriver.buckets[0];
  const otNo = otDriver.buckets[1];
  const otDelta = otYes.attritionRate - otNo.attritionRate;

  const top3Reasons = reasons.slice(0, 3);
  const top3ReasonsShare = top3Reasons.reduce((s, r) => s + r.shareOfExits, 0);

  const contextHeadline =
    kpis.totalExits === 0
      ? `${scopeLabel} recorded zero exits across ${kpis.totalHeadcount.toLocaleString()} employees.`
      : `${kpis.totalExits.toLocaleString()} of ${kpis.totalHeadcount.toLocaleString()} employees exited (${kpis.attritionRate.toFixed(1)}% attrition rate), with voluntary departures accounting for ${volShare.toFixed(1)}% of all exits (${kpis.voluntaryExits}/${kpis.totalExits}).`;

  const contextParagraphs = [
    `Within ${scopeLabel}, ${kpis.totalExits.toLocaleString()} employees left between April 2025 and March 2026 (${kpis.voluntaryExits.toLocaleString()} voluntary, ${kpis.involuntaryExits.toLocaleString()} involuntary), leaving ${kpis.retainedCount.toLocaleString()} active staff.${kpis.totalExits > 0 ? ` Exited staff averaged ${kpis.avgTenureLeft.toFixed(2)} years of tenure compared to ${kpis.avgTenureStayed.toFixed(2)} years among retained staff.` : ` Retained staff average ${kpis.avgTenureStayed.toFixed(2)} years of tenure.`}`,
    kpis.totalExits > 0
      ? `${depts.length > 1 ? `By department, attrition rate is highest in ${topDept.name} at ${topDept.attritionRate.toFixed(1)}% (${topDept.exits}/${topDept.total} staff; ${topDept.shareOfExits.toFixed(1)}% of all exits) versus ${lowestDept.name} at ${lowestDept.attritionRate.toFixed(1)}%. ` : ''}${levels.length > 1 ? `Across seniority bands, ${topLevel.name} records the highest within-level attrition rate (${topLevel.attritionRate.toFixed(1)}%, ${topLevel.exits}/${topLevel.total} staff; ${topLevel.shareOfExits.toFixed(1)}% share of exits). ` : ''}${locs.length > 1 ? `By location, ${topLoc.name} shows the highest attrition rate at ${topLoc.attritionRate.toFixed(1)}% (${topLoc.exits}/${topLoc.total}).` : ''}`
      : 'No attrition occurred inside this filtered segment during the observation window.',
  ];

  const topReasonText =
    top3Reasons.length > 0
      ? `Recorded exit reasons concentrate around ${top3Reasons.map((r) => `${r.reason} (${r.count}, ${r.shareOfExits.toFixed(1)}% of exits)`).join(', ')}, representing ${top3ReasonsShare.toFixed(1)}% of all departures.`
      : 'No exit reason records are present in this selection.';

  const insightHeadline =
    kpis.totalExits === 0
      ? 'Retention is 100% across workload, compensation, and manager rating bands in this selection.'
      : otDelta >= 5
        ? `Regular overtime (+${otDelta.toFixed(1)} pp gap), compensation spread, and lower manager ratings are strongly associated with higher attrition.`
        : `Exit patterns cluster around ${top3Reasons[0]?.reason ?? 'core workplace factors'} and early-tenure cohorts.`;

  const insightParagraphs =
    kpis.totalExits === 0
      ? [
          `Across ${kpis.totalHeadcount} retained employees, regular overtime applies to ${otYes.total} staff (${pct(otYes.total, kpis.totalHeadcount).toFixed(1)}%) and average compensation is ${salDriver.avgStayedLabel}.`,
        ]
      : [
          `Workload intensity shows the clearest observed association with turnover: employees logging regular overtime exited at ${otYes.attritionRate.toFixed(1)}% (${otYes.exits}/${otYes.total}) compared to ${otNo.attritionRate.toFixed(1)}% (${otNo.exits}/${otNo.total}) without overtime. ${topReasonText}`,
          `Engagement and compensation metrics show consistent patterns: low job satisfaction (1–2) is associated with a ${jsLowRate.toFixed(1)}% attrition rate (${jsLowExits}/${jsLowRows.length}), low work-life balance (1–2) with ${wlbLowRate.toFixed(1)}% (${wlbLowExits}/${wlbLowRows.length}), and low manager ratings (1–2) with ${mgrLowRate.toFixed(1)}% (${mgrLowExits}/${mgrLowRows.length}). Departed staff averaged ${salDriver.avgLeftLabel} CTC vs ${salDriver.avgStayedLabel} retained, first-year staff (<1 yr) exited at ${tenDriver.buckets[0].attritionRate.toFixed(1)}% (${tenDriver.buckets[0].exits}/${tenDriver.buckets[0].total}), and high performers (ratings 4–5, n=${highPerfTotal}) recorded a ${highPerfRate.toFixed(1)}% attrition rate (${highPerfExits}/${highPerfTotal}), representing ${highPerfShareOfExits.toFixed(1)}% of all exits (${highPerfExits}/${kpis.totalExits}).`,
        ];

  const actionItems: string[] = [];
  if (kpis.totalExits === 0) {
    actionItems.push(
      `Document management and scheduling practices in ${scopeLabel} as an internal reference for higher-turnover teams.`,
      `Continue quarterly pulse checks on overtime and promotion velocity to monitor retention stability.`
    );
  } else {
    if (otDelta >= 5) {
      actionItems.push(
        `Review overtime scheduling in ${topDept.name} and ${topLevel.name}, focusing on the ${otYes.total} overtime-exposed employees currently exhibiting a ${otYes.attritionRate.toFixed(1)}% attrition rate.`
      );
    }
    actionItems.push(
      `Provide targeted manager coaching for teams with 1–2 Manager Ratings (${mgrLowRate.toFixed(1)}% attrition rate) and structured 30-60-90 day check-ins aimed at reducing early-tenure exits (<1 yr: ${tenDriver.buckets[0].attritionRate.toFixed(1)}%).`
    );
    actionItems.push(
      `Benchmark compensation bands for ${topLevel.name} and sub-₹6L roles (${salDriver.buckets[0].attritionRate.toFixed(1)}% attrition rate) alongside high performers (ratings 4–5: ${highPerfRate.toFixed(1)}% attrition, ${highPerfExits}/${highPerfTotal}) and staff at 4+ years without promotion.`
    );
  }

  return {
    scopeLabel,
    context: {
      headline: contextHeadline,
      paragraphs: contextParagraphs,
      highlights: [
        { label: 'Scope Headcount', value: kpis.totalHeadcount.toLocaleString() },
        { label: 'Exits (Attrition Rate)', value: `${kpis.totalExits.toLocaleString()} (${kpis.attritionRate.toFixed(1)}%)` },
        {
          label: 'Voluntary Share of Exits',
          value: kpis.totalExits > 0 ? `${volShare.toFixed(1)}% (${kpis.voluntaryExits}/${kpis.totalExits})` : '0.0% (0/0)',
        },
        {
          label: 'Avg Exit Tenure',
          value: kpis.totalExits > 0 ? `${kpis.avgTenureLeft.toFixed(2)} yrs` : 'N/A (0 exits)',
        },
      ],
    },
    insight: {
      headline: insightHeadline,
      paragraphs: insightParagraphs,
      highlights: [
        { label: 'Overtime vs. No-OT Rate', value: `${otYes.attritionRate.toFixed(1)}% vs ${otNo.attritionRate.toFixed(1)}%` },
        { label: 'Top Exit Reason (Share)', value: top3Reasons[0] ? `${top3Reasons[0].reason} (${top3Reasons[0].shareOfExits.toFixed(1)}%)` : 'None' },
        { label: 'CTC Avg (Left vs Stayed)', value: `${salDriver.avgLeftLabel} vs ${salDriver.avgStayedLabel}` },
        {
          label: 'High-Perf Attrition Rate (4–5)',
          value: highPerfTotal > 0 ? `${highPerfRate.toFixed(1)}% (${highPerfExits}/${highPerfTotal})` : 'N/A (0 rated 4–5)',
        },
      ],
    },
    recommendedAction: {
      headline:
        kpis.totalExits === 0
          ? 'Maintain current scheduling and manager practices while monitoring higher-turnover segments.'
          : 'Focus retention initiatives on overtime relief, manager coaching, and early-career pay progression.',
      paragraphs: [
        kpis.totalExits === 0
          ? `Use observed practices in ${scopeLabel}—especially workload balance and manager cadence—as a benchmark for units experiencing higher turnover.`
          : `Prioritizing interventions aligned with the leading exit reasons (${top3Reasons.map((r) => r.reason).join(', ') || 'workload & compensation'}) in ${topDept.name} and ${topLevel.name} targets the highest-concentration turnover segments in ${scopeLabel}.`,
      ],
      actionItems,
    },
  };
}

function proposedMaxRateTarget(baselineRate: number, cohortSize: number, desiredTarget: number): string {
  if (cohortSize === 0) return 'N/A (0 staff)';
  if (baselineRate <= desiredTarget) {
    return `Maintain ≤ ${Math.max(5, Math.min(desiredTarget, Math.ceil(baselineRate))).toFixed(1)}%`;
  }
  return `≤ ${desiredTarget.toFixed(1)}%`;
}

function proposedMinShareTarget(baselineShare: number, cohortSize: number, desiredTarget: number): string {
  if (cohortSize === 0) return 'N/A (0 staff)';
  if (baselineShare >= desiredTarget) {
    return `Maintain ≥ ${desiredTarget.toFixed(1)}%`;
  }
  return `≥ ${desiredTarget.toFixed(1)}%`;
}

export function generateRecommendations(
  records: EmployeeRecord[],
  filters: FilterState
): RetentionStrategy[] {
  const kpis = computeKpis(records);
  const drivers = analyzeBusinessDrivers(records);
  const depts = groupAttritionByField(records, 'Department');
  const levels = groupAttritionByField(records, 'Job_Level');

  const otDriver = drivers.find((d) => d.key === 'overtime')!;
  const tenDriver = drivers.find((d) => d.key === 'tenure')!;
  const salDriver = drivers.find((d) => d.key === 'annualSalary')!;
  const promoDriver = drivers.find((d) => d.key === 'yearsSincePromotion')!;

  const otYesTotal = otDriver.buckets[0].total;
  const otYesExits = otDriver.buckets[0].exits;
  const otYesRate = otDriver.buckets[0].attritionRate;
  const otNoRate = otDriver.buckets[1].attritionRate;

  const wlbLowRows = records.filter((r) => r.Work_Life_Balance <= 2);
  const wlbLowExits = wlbLowRows.filter((r) => r.Attrition === 'Yes').length;
  const wlbLowRate = pct(wlbLowExits, wlbLowRows.length);
  const wlbOkCount = records.filter((r) => r.Work_Life_Balance >= 3).length;
  const wlbOkShare = pct(wlbOkCount, records.length);

  const mgrLowRows = records.filter((r) => r.Manager_Rating <= 2);
  const mgrLowExits = mgrLowRows.filter((r) => r.Attrition === 'Yes').length;
  const mgrLowRate = pct(mgrLowExits, mgrLowRows.length);
  const mgrHighCount = records.filter((r) => r.Manager_Rating >= 4).length;
  const mgrHighShare = pct(mgrHighCount, records.length);

  const under1YrTotal = tenDriver.buckets[0].total;
  const under1YrExits = tenDriver.buckets[0].exits;
  const under1YrRate = tenDriver.buckets[0].attritionRate;

  const highPerfRows = records.filter((r) => r.Performance_Rating >= 4);
  const highPerfTotal = highPerfRows.length;
  const highPerfExits = highPerfRows.filter((r) => r.Attrition === 'Yes').length;
  const highPerfStayed = highPerfRows.filter((r) => r.Attrition === 'No').length;
  const highPerfRate = pct(highPerfExits, highPerfTotal);
  const highPerfRetentionRate = pct(highPerfStayed, highPerfTotal);
  const highPerfShareOfExits = pct(highPerfExits, kpis.totalExits);

  const topDept = depts[0]?.name ?? 'Core Operations';
  const topLevel = levels[0]?.name ?? 'Entry & Executive Bands';
  const scope = formatScopeLabel(filters);
  const overtimeDeptSuffix = filters.department === 'All' && records.length > 0 ? ` (${topDept})` : '';

  const otTargetVal = Math.max(otNoRate + 3, otYesRate - 10);
  const firstYearTargetVal = Math.max(12, under1YrRate - 10);
  const overallTargetVal = Math.max(10, kpis.attritionRate - 6);

  return [
    {
      id: 'overtime-workload-redesign',
      title: '1. Overtime Load Balancing & Shift Recovery Protocol',
      targetSegment: `${scope} · ${otYesTotal} Overtime Staff${overtimeDeptSuffix}`,
      rationale:
        'Regular overtime exhibits the largest positive attrition gap in the dataset and co-occurs with Work-life balance departures. Introducing rotating shift caps, workload redistribution thresholds, and comp-off recovery windows is intended to alleviate workload strain associated with elevated turnover.',
      baselineEvidence:
        records.length === 0
          ? 'No records in current filter selection.'
          : `Overtime staff exited at ${otYesRate.toFixed(1)}% (${otYesExits}/${otYesTotal}) vs ${otNoRate.toFixed(1)}% (${otDriver.buckets[1].exits}/${otDriver.buckets[1].total}) without overtime; low work-life balance (1–2) shows a ${wlbLowRate.toFixed(1)}% attrition rate (${wlbLowExits}/${wlbLowRows.length}).`,
      successIndicators: [
        {
          metric: 'Overtime Cohort Attrition Rate',
          baseline: otYesTotal > 0 ? `${otYesRate.toFixed(1)}%` : 'N/A (0 staff)',
          target: proposedMaxRateTarget(otYesRate, otYesTotal, otTargetVal),
          horizon: `${otYesExits}/${otYesTotal} overtime staff · 2 Quarters`,
        },
        {
          metric: 'Work-Life Balance Score ≥ 3 Share',
          baseline: records.length > 0 ? `${wlbOkShare.toFixed(1)}%` : 'N/A (0 staff)',
          target: proposedMinShareTarget(wlbOkShare, records.length, 85),
          horizon: `${wlbOkCount}/${records.length} staff · 6 Months`,
        },
      ],
    },
    {
      id: 'manager-coaching-onboarding',
      title: '2. Manager Capability Coaching & 90-Day Early-Tenure Shield',
      targetSegment: `${scope} · Low Manager-Rating Teams & <1 Yr New Hires`,
      rationale:
        'Manager relationship is tied as a leading recorded exit reason alongside elevated <1 year early-tenure attrition. Pairing upward-feedback coaching for managers rated 1–2 with structured 30-60-90 day onboarding check-ins aims to support early-tenure adjustment and team engagement.',
      baselineEvidence:
        records.length === 0
          ? 'No records in current filter selection.'
          : `Manager rating 1–2 cohort exited at ${mgrLowRate.toFixed(1)}% (${mgrLowExits}/${mgrLowRows.length}); <1 yr tenure exited at ${under1YrRate.toFixed(1)}% (${under1YrExits}/${under1YrTotal}).`,
      successIndicators: [
        {
          metric: 'First-Year (<1 yr) Attrition Rate',
          baseline: under1YrTotal > 0 ? `${under1YrRate.toFixed(1)}%` : 'N/A (0 staff)',
          target: proposedMaxRateTarget(under1YrRate, under1YrTotal, firstYearTargetVal),
          horizon: `${under1YrExits}/${under1YrTotal} <1 yr staff · 2 Quarters`,
        },
        {
          metric: 'Manager Rating ≥ 4 Share',
          baseline: records.length > 0 ? `${mgrHighShare.toFixed(1)}%` : 'N/A (0 staff)',
          target: proposedMinShareTarget(mgrHighShare, records.length, 65),
          horizon: `${mgrHighCount}/${records.length} staff · 2 Appraisal Cycles`,
        },
      ],
    },
    {
      id: 'pay-benchmarking-career-gates',
      title: '3. Market Pay Re-Banding & Transparent Career Progression Gates',
      targetSegment: `${scope} · ${topLevel}, Sub-₹6L & 4+ Yr Unpromoted Staff`,
      rationale:
        'Better pay and Career growth together represent a substantial share of voluntary exits, and attrition is also observed among high performers (Ratings 4–5). Semi-annual market pay benchmarking for sub-₹6L bands and transparent 18–24 month skill-based promotion criteria are designed to address pay and progression concerns associated with departures.',
      baselineEvidence:
        records.length === 0
          ? 'No records in current filter selection.'
          : `Exited CTC averaged ${salDriver.avgLeftLabel} vs ${salDriver.avgStayedLabel} stayed; 4+ yr unpromoted exited at ${promoDriver.buckets[3].attritionRate.toFixed(1)}% (${promoDriver.buckets[3].exits}/${promoDriver.buckets[3].total}); high performers (ratings 4–5) exited at ${highPerfRate.toFixed(1)}% (${highPerfExits}/${highPerfTotal}; ${highPerfShareOfExits.toFixed(1)}% of exits).`,
      successIndicators: [
        {
          metric: 'Overall Attrition Rate',
          baseline: records.length > 0 ? `${kpis.attritionRate.toFixed(1)}%` : 'N/A (0 staff)',
          target: proposedMaxRateTarget(kpis.attritionRate, records.length, overallTargetVal),
          horizon: `${kpis.totalExits}/${records.length} total staff · 12 Months`,
        },
        {
          metric: 'High-Performer (4–5) Retention Rate',
          baseline: highPerfTotal > 0 ? `${highPerfRetentionRate.toFixed(1)}%` : 'N/A (0 rated 4–5)',
          target: proposedMinShareTarget(highPerfRetentionRate, highPerfTotal, 86),
          horizon: `${highPerfStayed}/${highPerfTotal} rated 4–5 · 12 Months`,
        },
      ],
    },
  ];
}
