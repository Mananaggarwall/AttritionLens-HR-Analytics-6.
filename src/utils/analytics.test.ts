import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from 'xlsx';
import type { EmployeeRecord } from '../types/hr';
import {
  analyzeBusinessDrivers,
  computeExitReasons,
  computeKpis,
  extractFilterOptions,
  filterEmployees,
  generateBusinessStory,
  generateRecommendations,
  groupAttritionByField,
} from './analytics';
import {
  generateFilteredCsv,
  generateStoryReport,
  parseWorkbookBuffer,
} from './dataIo';

const datasetPath = path.resolve(process.cwd(), 'src/data/hrDataset.json');
const records: EmployeeRecord[] = JSON.parse(
  fs.readFileSync(datasetPath, 'utf-8')
);

test('built-in dataset matches exact 1,200 employee figures', () => {
  assert.equal(records.length, 1200);
  const kpis = computeKpis(records);
  assert.equal(kpis.totalHeadcount, 1200);
  assert.equal(kpis.totalExits, 317);
  assert.equal(kpis.voluntaryExits, 278);
  assert.equal(kpis.involuntaryExits, 39);
  assert.equal(Number(kpis.attritionRate.toFixed(2)), 26.42);
  assert.equal(Number(kpis.avgTenureLeft.toFixed(2)), 3.22);
  assert.equal(Number(kpis.avgTenureStayed.toFixed(2)), 3.41);
});

test('interactive filtering updates KPIs, charts, and stories deterministically', () => {
  const options = extractFilterOptions(records);
  assert.equal(options.departments.length, 7);
  assert.equal(options.jobLevels.length, 4);
  assert.equal(options.locations.length, 5);

  const csOnly = filterEmployees(records, {
    department: 'Customer Support',
    jobLevel: 'All',
    location: 'All',
  });
  const csKpis = computeKpis(csOnly);
  assert.equal(csKpis.totalHeadcount, 170);
  assert.equal(csKpis.totalExits, 62);
  assert.equal(Number(csKpis.attritionRate.toFixed(1)), 36.5);

  const story = generateBusinessStory(csOnly, {
    department: 'Customer Support',
    jobLevel: 'All',
    location: 'All',
  });
  assert.match(story.context.headline, /170/);
  assert.match(story.context.headline, /62/);
  assert.doesNotMatch(story.insight.paragraphs.join(' '), /low-rating exit|poor-WLB exit|high-perf exits/);

  const csRecs = generateRecommendations(csOnly, {
    department: 'Customer Support',
    jobLevel: 'All',
    location: 'All',
  });
  assert.doesNotMatch(csRecs[0].targetSegment, /\(Customer Support\)/);
  assert.match(csRecs[2].baselineEvidence, /27\/69/);

  // Test Job Level and Location filters update KPIs, charts, analysis, story, and recommendations
  const l1Bengaluru = filterEmployees(records, {
    department: 'All',
    jobLevel: 'L1 Entry',
    location: 'Bengaluru',
  });
  const l1bKpis = computeKpis(l1Bengaluru);
  assert.ok(l1bKpis.totalHeadcount > 0 && l1bKpis.totalHeadcount < 1200);
  const l1bRecs = generateRecommendations(l1Bengaluru, {
    department: 'All',
    jobLevel: 'L1 Entry',
    location: 'Bengaluru',
  });
  assert.match(l1bRecs[0].targetSegment, /L1 Entry · Bengaluru/);
  assert.notEqual(l1bRecs[2].successIndicators[0].baseline, '26.4%');
});

test('chart aggregations and all 8 business factors distinguish rates from exit shares accurately', () => {
  const byDept = groupAttritionByField(records, 'Department');
  assert.equal(byDept[0].name, 'Customer Support');
  assert.equal(byDept[byDept.length - 1].name, 'Technology');

  const byLevel = groupAttritionByField(records, 'Job_Level');
  assert.equal(byLevel[0].name, 'L1 Entry');
  assert.equal(byLevel[0].exits, 133);
  assert.equal(Number(byLevel[0].attritionRate.toFixed(1)), 29.8);
  assert.equal(Number(byLevel[0].shareOfExits.toFixed(1)), 42.0);
  const totalLevelShare = byLevel.reduce((s, x) => s + x.shareOfExits, 0);
  assert.ok(Math.abs(totalLevelShare - 100) < 0.01);

  const byLoc = groupAttritionByField(records, 'Location');
  assert.equal(byLoc[0].name, 'Bengaluru');

  const reasons = computeExitReasons(records);
  assert.equal(reasons.reduce((s, r) => s + r.count, 0), 317);

  const drivers = analyzeBusinessDrivers(records);
  assert.equal(drivers.length, 8);
  const overtime = drivers.find((d) => d.key === 'overtime')!;
  assert.equal(Number(overtime.buckets[0].attritionRate.toFixed(1)), 37.8);
  assert.equal(Number(overtime.buckets[1].attritionRate.toFixed(1)), 21.5);

  const perf = drivers.find((d) => d.key === 'performanceRating')!;
  assert.match(perf.headlineMetric, /27\.5% rate \(137\/498\)/);
  assert.match(perf.summaryText, /retention rate 72\.5%, 361\/498/);
  assert.match(perf.summaryText, /43\.2% of all 317 exits \(137\/317\)/);

  const strategies = generateRecommendations(records, {
    department: 'All',
    jobLevel: 'All',
    location: 'All',
  });
  assert.equal(strategies.length, 3);
  assert.ok(strategies.every((s) => s.successIndicators.length >= 2));
  assert.equal(strategies[2].successIndicators[1].baseline, '72.5%');
  assert.match(strategies[2].successIndicators[1].horizon, /361\/498 rated 4–5/);

  // Ensure no causal language remains in generated analysis, story, or recommendations
  const story = generateBusinessStory(records, {
    department: 'All',
    jobLevel: 'All',
    location: 'All',
  });
  const combinedCopy = [
    ...drivers.map((d) => `${d.headlineMetric} ${d.summaryText}`),
    story.context.headline,
    ...story.context.paragraphs,
    story.insight.headline,
    ...story.insight.paragraphs,
    story.recommendedAction.headline,
    ...story.recommendedAction.paragraphs,
    ...story.recommendedAction.actionItems,
    ...strategies.map((s) => `${s.rationale} ${s.baselineEvidence}`),
  ].join(' ');
  assert.doesNotMatch(combinedCopy, /\b(drive|drives|caused|causes|prevent|prevents|fuels)\b/i);
});

test('empty and sparse zero-high-performer selections avoid NaN and 0/0=100% bugs', () => {
  const empty = filterEmployees(records, {
    department: 'NonExistent',
    jobLevel: 'All',
    location: 'All',
  });
  assert.equal(empty.length, 0);
  const kpis = computeKpis(empty);
  assert.equal(kpis.attritionRate, 0);
  assert.equal(kpis.avgTenureLeft, 0);
  const drivers = analyzeBusinessDrivers(empty);
  assert.equal(drivers.length, 8);
  assert.equal(drivers[7].headlineMetric, 'N/A (0 rated 4–5)');
  const story = generateBusinessStory(empty, {
    department: 'NonExistent',
    jobLevel: 'All',
    location: 'All',
  });
  assert.match(story.context.headline, /No matching employee records/i);
  const emptyRecs = generateRecommendations(empty, {
    department: 'NonExistent',
    jobLevel: 'All',
    location: 'All',
  });
  assert.equal(emptyRecs[2].successIndicators[1].baseline, 'N/A (0 rated 4–5)');
  assert.equal(emptyRecs[2].successIndicators[1].target, 'N/A (0 staff)');
});

test('CSV export, story export, and spreadsheet upload validation work end-to-end', () => {
  const subset = records.slice(0, 15);
  const csv = generateFilteredCsv(subset);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 16); // header + 15 rows

  const buf = new TextEncoder().encode(csv).buffer;
  const parsed = parseWorkbookBuffer(buf, 'subset.csv');
  assert.equal(parsed.records.length, 15);
  assert.equal(parsed.records[0].Employee_ID, 'EMP0001');

  // Also test XLSX round-trip
  const ws = XLSX.utils.json_to_sheet(subset);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'HR');
  const xlsxOut = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const parsedXlsx = parseWorkbookBuffer(xlsxOut, 'subset.xlsx');
  assert.equal(parsedXlsx.records.length, 15);

  // Reject missing columns
  const badCsv = 'Employee_ID,Department\nEMP1,Sales';
  assert.throws(
    () => parseWorkbookBuffer(new TextEncoder().encode(badCsv).buffer, 'bad.csv'),
    /Missing required column/i
  );

  // Reject unsupported extension
  assert.throws(
    () => parseWorkbookBuffer(buf, 'bad.pdf'),
    /Unsupported file format/i
  );

  const report = generateStoryReport({
    datasetName: 'HR_Attrition_Dataset.xlsx',
    filters: { department: 'All', jobLevel: 'All', location: 'All' },
    kpis: computeKpis(records),
    story: generateBusinessStory(records, {
      department: 'All',
      jobLevel: 'All',
      location: 'All',
    }),
    drivers: analyzeBusinessDrivers(records),
    strategies: generateRecommendations(records, {
      department: 'All',
      jobLevel: 'All',
      location: 'All',
    }),
  });
  assert.match(report, /1,200/);
  assert.match(report, /26\.42%/);
  assert.match(report, /Proposed HR Target/i);
});
