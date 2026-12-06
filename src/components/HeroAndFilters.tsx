import React from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import type { FilterState } from '../types/hr';

interface HeroAndFiltersProps {
  datasetName: string;
  isCustomDataset: boolean;
  totalRecords: number;
  filteredCount: number;
  filters: FilterState;
  departments: string[];
  jobLevels: string[];
  locations: string[];
  onFilterChange: (next: FilterState) => void;
  onResetFilters: () => void;
  onDownloadCsv: () => void;
  onTriggerUpload: () => void;
  onRestoreBuiltIn: () => void;
}

export const HeroAndFilters: React.FC<HeroAndFiltersProps> = ({
  datasetName,
  isCustomDataset,
  totalRecords,
  filteredCount,
  filters,
  departments,
  jobLevels,
  locations,
  onFilterChange,
  onResetFilters,
  onDownloadCsv,
  onTriggerUpload,
  onRestoreBuiltIn,
}) => {
  const hasActiveFilter =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  return (
    <section id="overview" className="space-y-6">
      <div className="bg-[#0F2447] text-white rounded-xl px-6 py-7 sm:px-8 sm:py-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-blue-200 tracking-wide">
              HR Attrition Story Desk
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
              Workforce Attrition Diagnostics & Retention Storytelling
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-300 pt-1">
              <span>Dataset: {datasetName}</span>
              <span className="tabular-nums">
                Showing {filteredCount.toLocaleString()} of {totalRecords.toLocaleString()} employees
              </span>
              <span>Observation Window: Apr 2025 – Mar 2026</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onDownloadCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white text-[#0F2447] text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download Filtered CSV</span>
            </button>
            <button
              type="button"
              onClick={onTriggerUpload}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-blue-300/40 bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Upload Excel / CSV</span>
            </button>
            {isCustomDataset && (
              <button
                type="button"
                onClick={onRestoreBuiltIn}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-blue-300/30 text-blue-100 text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Restore Default</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Interactive Filters */}
      <div
        aria-label="Workforce filters"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5">
            <label
              htmlFor="filter-department"
              className="block text-xs font-semibold text-slate-700"
            >
              Department
            </label>
            <select
              id="filter-department"
              value={filters.department}
              onChange={(e) =>
                onFilterChange({ ...filters, department: e.target.value })
              }
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filter-job-level"
              className="block text-xs font-semibold text-slate-700"
            >
              Job Level
            </label>
            <select
              id="filter-job-level"
              value={filters.jobLevel}
              onChange={(e) =>
                onFilterChange({ ...filters, jobLevel: e.target.value })
              }
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
            >
              <option value="All">All Job Levels</option>
              {jobLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filter-location"
              className="block text-xs font-semibold text-slate-700"
            >
              Location
            </label>
            <select
              id="filter-location"
              value={filters.location}
              onChange={(e) =>
                onFilterChange({ ...filters, location: e.target.value })
              }
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20"
            >
              <option value="All">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onResetFilters}
              disabled={!hasActiveFilter}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
