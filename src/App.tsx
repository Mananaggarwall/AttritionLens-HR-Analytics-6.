import { useMemo, useRef, useState } from 'react';
import rawDataset from './data/hrDataset.json';
import type { EmployeeRecord, FilterState } from './types/hr';
import {
  analyzeBusinessDrivers,
  computeExitReasons,
  computeKpis,
  extractFilterOptions,
  filterEmployees,
  generateBusinessStory,
  generateRecommendations,
  groupAttritionByField,
} from './utils/analytics';
import {
  generateFilteredCsv,
  generateStoryReport,
  parseWorkbookBuffer,
} from './utils/dataIo';
import { TopNav } from './components/TopNav';
import { HeroAndFilters } from './components/HeroAndFilters';
import { KpiStrip } from './components/KpiStrip';
import { AttritionCharts } from './components/AttritionCharts';
import { BusinessAnalysisSection } from './components/BusinessAnalysisSection';
import { StorytellingPanel } from './components/StorytellingPanel';
import { RecommendationsSection } from './components/RecommendationsSection';
import { DataControlDesk } from './components/DataControlDesk';

const BUILT_IN_RECORDS = rawDataset as EmployeeRecord[];
const BUILT_IN_NAME = 'HR_Attrition_Dataset.xlsx (Built-in)';
const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
};

function triggerTextDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>(BUILT_IN_RECORDS);
  const [datasetName, setDatasetName] = useState<string>(BUILT_IN_NAME);
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filterOptions = useMemo(() => extractFilterOptions(records), [records]);

  const filteredRecords = useMemo(
    () => filterEmployees(records, filters),
    [records, filters]
  );

  const kpis = useMemo(() => computeKpis(filteredRecords), [filteredRecords]);
  const byDepartment = useMemo(
    () => groupAttritionByField(filteredRecords, 'Department', 'rate'),
    [filteredRecords]
  );
  const byJobLevel = useMemo(
    () => groupAttritionByField(filteredRecords, 'Job_Level', 'name'),
    [filteredRecords]
  );
  const byLocation = useMemo(
    () => groupAttritionByField(filteredRecords, 'Location', 'rate'),
    [filteredRecords]
  );
  const exitReasons = useMemo(
    () => computeExitReasons(filteredRecords),
    [filteredRecords]
  );
  const drivers = useMemo(
    () => analyzeBusinessDrivers(filteredRecords),
    [filteredRecords]
  );
  const story = useMemo(
    () => generateBusinessStory(filteredRecords, filters),
    [filteredRecords, filters]
  );
  const strategies = useMemo(
    () => generateRecommendations(filteredRecords, filters),
    [filteredRecords, filters]
  );

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleDownloadCsv = () => {
    const csv = generateFilteredCsv(filteredRecords);
    const slug = [filters.department, filters.jobLevel, filters.location]
      .filter((v) => v !== 'All')
      .join('_')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');
    const filename = slug
      ? `attritionlens_filtered_${slug}.csv`
      : 'attritionlens_filtered_all.csv';
    triggerTextDownload(csv, filename, 'text/csv;charset=utf-8;');
  };

  const buildStoryText = () =>
    generateStoryReport({
      datasetName,
      filters,
      kpis,
      story,
      drivers,
      strategies,
    });

  const handleExportStory = () => {
    const report = buildStoryText();
    triggerTextDownload(
      report,
      'attritionlens_business_story.txt',
      'text/plain;charset=utf-8;'
    );
  };

  const handleCopyStory = async () => {
    const report = buildStoryText();
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(report);
    }
  };

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    setUploadSuccess(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseWorkbookBuffer(buffer, file.name);
      setRecords(parsed.records);
      setDatasetName(parsed.fileName);
      setIsCustomDataset(true);
      setFilters(DEFAULT_FILTERS);
      setUploadSuccess(
        `Loaded ${parsed.records.length.toLocaleString()} employee records from "${parsed.fileName}". All dashboard KPIs, charts, and stories updated.`
      );
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Failed to parse the uploaded file.'
      );
    }
  };

  const handleRestoreBuiltIn = () => {
    setRecords(BUILT_IN_RECORDS);
    setDatasetName(BUILT_IN_NAME);
    setIsCustomDataset(false);
    setFilters(DEFAULT_FILTERS);
    setUploadError(null);
    setUploadSuccess(
      'Restored built-in HR_Attrition_Dataset.xlsx (1,200 employee records).'
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav onExportStory={handleExportStory} />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        <HeroAndFilters
          datasetName={datasetName}
          isCustomDataset={isCustomDataset}
          totalRecords={records.length}
          filteredCount={filteredRecords.length}
          filters={filters}
          departments={filterOptions.departments}
          jobLevels={filterOptions.jobLevels}
          locations={filterOptions.locations}
          onFilterChange={setFilters}
          onResetFilters={handleResetFilters}
          onDownloadCsv={handleDownloadCsv}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onRestoreBuiltIn={handleRestoreBuiltIn}
        />

        <KpiStrip kpis={kpis} />

        <AttritionCharts
          byDepartment={byDepartment}
          byJobLevel={byJobLevel}
          byLocation={byLocation}
          exitReasons={exitReasons}
          totalExits={kpis.totalExits}
        />

        <BusinessAnalysisSection drivers={drivers} />

        <StorytellingPanel
          story={story}
          onExportStory={handleExportStory}
          onCopyStory={handleCopyStory}
        />

        <RecommendationsSection strategies={strategies} />

        <DataControlDesk
          datasetName={datasetName}
          isCustomDataset={isCustomDataset}
          filteredRecords={filteredRecords}
          uploadError={uploadError}
          uploadSuccess={uploadSuccess}
          fileInputRef={fileInputRef}
          onFileSelected={handleFileSelected}
          onRestoreBuiltIn={handleRestoreBuiltIn}
          onDownloadCsv={handleDownloadCsv}
          onExportStory={handleExportStory}
        />
      </main>

      <footer className="bg-white border-t border-slate-200 mt-8">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p className="font-medium text-slate-700">
            AttritionLens – HR Attrition Story Desk
          </p>
          <p>
            Workforce Analytics &amp; Retention Decision Support · All metrics computed directly from active dataset
          </p>
        </div>
      </footer>
    </div>
  );
}
