import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import type { EmployeeRecord } from '../types/hr';

interface DataControlDeskProps {
  datasetName: string;
  isCustomDataset: boolean;
  filteredRecords: EmployeeRecord[];
  uploadError: string | null;
  uploadSuccess: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelected: (file: File) => void;
  onRestoreBuiltIn: () => void;
  onDownloadCsv: () => void;
  onExportStory: () => void;
}

export const DataControlDesk: React.FC<DataControlDeskProps> = ({
  datasetName,
  isCustomDataset,
  filteredRecords,
  uploadError,
  uploadSuccess,
  fileInputRef,
  onFileSelected,
  onRestoreBuiltIn,
  onDownloadCsv,
  onExportStory,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [showSampleRows, setShowSampleRows] = useState(false);
  const localDropRef = useRef<HTMLDivElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const previewRows = filteredRecords.slice(0, 8);

  return (
    <section id="data-desk" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section 7: Data Upload */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2447]">
                Upload Workforce Dataset
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Replace the built-in 1,200-row dataset with another Excel (.xlsx/.xls) or CSV file using the 21-column HR schema.
              </p>
            </div>
            {isCustomDataset && (
              <button
                type="button"
                onClick={onRestoreBuiltIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restore Built-in Data</span>
              </button>
            )}
          </div>

          <div
            ref={localDropRef}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
              isDragging
                ? 'border-[#1E3A8A] bg-blue-50/50'
                : 'border-slate-300 bg-slate-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              aria-label="Upload Excel or CSV dataset"
              className="sr-only"
              id="dataset-upload-input"
            />
            <FileSpreadsheet
              className="w-8 h-8 text-[#1E3A8A] mx-auto mb-2.5"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-slate-800">
              Drag and drop an Excel or CSV file here, or select from your computer
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Active source: <span className="font-medium text-slate-700">{datasetName}</span>
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0F2447] text-white text-xs font-semibold hover:bg-[#1A3668] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Choose Excel / CSV File</span>
              </button>
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
              <span>{uploadError}</span>
            </div>
          )}

          {uploadSuccess && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              <span>{uploadSuccess}</span>
            </div>
          )}
        </div>

        {/* Section 8: Export & Download Desk */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0F2447]">
              Export Data & Story Brief
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Download the exact employee slice matching your active filters as a clean CSV spreadsheet, or export the complete executive storytelling brief (KPIs, Context, Insight, Action, and Retention KPIs).
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onDownloadCsv}
              className="w-full min-h-[44px] inline-flex items-center justify-between px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-left transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-[#0F2447]">
                  Download Filtered Data (CSV)
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {filteredRecords.length.toLocaleString()} records · 21 columns
                </p>
              </div>
              <Download className="w-4 h-4 text-[#1E3A8A] shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onExportStory}
              className="w-full min-h-[44px] inline-flex items-center justify-between px-4 py-3 rounded-lg bg-[#0F2447] hover:bg-[#1A3668] text-white text-left transition-colors cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold">Export Business Story (.txt)</p>
                <p className="text-xs text-blue-200">
                  Executive brief with current filter statistics
                </p>
              </div>
              <Download className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowSampleRows((v) => !v)}
            aria-expanded={showSampleRows}
            className="text-xs font-semibold text-[#1E3A8A] hover:underline self-start cursor-pointer"
          >
            {showSampleRows
              ? 'Hide Filtered Employee Preview'
              : `Inspect Filtered Employee Records (${filteredRecords.length.toLocaleString()})`}
          </button>
        </div>
      </div>

      {showSampleRows && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#0F2447]">
              Filtered Employee Sample (First {previewRows.length} of {filteredRecords.length.toLocaleString()} Records)
            </h3>
          </div>
          {previewRows.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No records match the current filter selection.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 text-left font-semibold">ID</th>
                    <th className="py-2 pr-3 text-left font-semibold">Department</th>
                    <th className="py-2 pr-3 text-left font-semibold">Job Level</th>
                    <th className="py-2 pr-3 text-left font-semibold">Location</th>
                    <th className="py-2 pr-3 text-right font-semibold">Tenure</th>
                    <th className="py-2 pr-3 text-right font-semibold">CTC (L)</th>
                    <th className="py-2 pr-3 text-left font-semibold">Overtime</th>
                    <th className="py-2 pr-3 text-left font-semibold">Attrition</th>
                    <th className="py-2 text-left font-semibold">Exit Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {previewRows.map((row) => (
                    <tr key={row.Employee_ID} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-mono text-slate-800">{row.Employee_ID}</td>
                      <td className="py-2 pr-3 text-slate-700">{row.Department}</td>
                      <td className="py-2 pr-3 text-slate-700">{row.Job_Level}</td>
                      <td className="py-2 pr-3 text-slate-700">{row.Location}</td>
                      <td className="py-2 pr-3 text-right text-slate-700">
                        {row.Tenure_Years.toFixed(1)} yrs
                      </td>
                      <td className="py-2 pr-3 text-right text-slate-700">
                        ₹{row.Annual_CTC_Lakh.toFixed(2)}L
                      </td>
                      <td className="py-2 pr-3 text-slate-700">{row.Overtime}</td>
                      <td
                        className={`py-2 pr-3 font-semibold ${
                          row.Attrition === 'Yes' ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {row.Attrition}
                      </td>
                      <td className="py-2 text-slate-600">
                        {row.Exit_Reason || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
