import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DriverAnalysisItem, DriverBucket, DriverKey } from '../types/hr';

interface BusinessAnalysisSectionProps {
  drivers: DriverAnalysisItem[];
}

const RISK_LABEL: Record<DriverAnalysisItem['riskDirection'], { text: string; cls: string }> = {
  high: { text: 'Strong Association', cls: 'text-red-700' },
  moderate: { text: 'Moderate Association', cls: 'text-amber-700' },
  neutral: { text: 'Low Variance', cls: 'text-slate-600' },
};

export const BusinessAnalysisSection: React.FC<BusinessAnalysisSectionProps> = ({
  drivers,
}) => {
  const [selectedKey, setSelectedKey] = useState<DriverKey>('overtime');
  const activeDriver = drivers.find((d) => d.key === selectedKey) ?? drivers[0];

  return (
    <section id="drivers" className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F2447]">
          Business Analysis: Eight Factors Associated with Attrition
        </h2>
        <p className="text-sm text-slate-600">
          Select any factor below to inspect observed cohort attrition rates and departed-versus-retained averages (associative patterns, not causal proof).
        </p>
      </div>

      {/* 8-factor selector grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {drivers.map((driver) => {
          const isSelected = driver.key === activeDriver.key;
          const risk = RISK_LABEL[driver.riskDirection];
          return (
            <button
              key={driver.key}
              type="button"
              onClick={() => setSelectedKey(driver.key)}
              aria-pressed={isSelected}
              className={`text-left rounded-xl p-4 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                isSelected
                  ? 'bg-[#0F2447] text-white border-[#0F2447]'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-[#1E3A8A]/50'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    isSelected ? 'text-blue-200' : 'text-slate-600'
                  }`}
                >
                  {driver.title}
                </span>
                <span
                  className={`text-[11px] font-medium ${
                    isSelected ? 'text-blue-100' : risk.cls
                  }`}
                >
                  {risk.text}
                </span>
              </div>
              <p
                className={`mt-2 font-mono text-lg font-semibold tabular-nums ${
                  isSelected ? 'text-white' : 'text-[#0F2447]'
                }`}
              >
                {driver.headlineMetric}
              </p>
              <p
                className={`mt-1.5 text-xs tabular-nums ${
                  isSelected ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                Left: {driver.avgLeftLabel} · Stayed: {driver.avgStayedLabel}
              </p>
            </button>
          );
        })}
      </div>

      {/* Detailed chart + tabular comparison for selected driver */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F2447]">
                {activeDriver.title} — Observed Attrition Rate
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                {activeDriver.summaryText}
              </p>
            </div>
          </div>

          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeDriver.buckets}
                margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const b = payload[0].payload as DriverBucket;
                    return (
                      <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-1">
                        <p className="font-semibold text-[#0F2447]">{b.label}</p>
                        <p className="tabular-nums text-slate-700">
                          Attrition Rate: <span className="font-semibold">{b.attritionRate.toFixed(1)}%</span>
                        </p>
                        <p className="tabular-nums text-slate-600">
                          Exits: {b.exits} / {b.total} employees
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="attritionRate" radius={[4, 4, 0, 0]} maxBarSize={52}>
                  {activeDriver.buckets.map((bucket) => (
                    <Cell
                      key={bucket.label}
                      fill={
                        bucket.attritionRate >= 32
                          ? '#DC2626'
                          : bucket.attritionRate >= 25
                            ? '#1E3A8A'
                            : '#3B82F6'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-slate-500">Employees Who Left</p>
              <p className="font-mono text-base font-semibold text-red-700 tabular-nums mt-0.5">
                {activeDriver.avgLeftLabel}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Retained Employees</p>
              <p className="font-mono text-base font-semibold text-[#0F2447] tabular-nums mt-0.5">
                {activeDriver.avgStayedLabel}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 text-left font-semibold">Segment</th>
                  <th className="py-2 text-right font-semibold">Headcount</th>
                  <th className="py-2 text-right font-semibold">Exits</th>
                  <th className="py-2 text-right font-semibold">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {activeDriver.buckets.map((b) => (
                  <tr key={b.label} className="hover:bg-slate-50">
                    <td className="py-2.5 font-medium text-slate-800">{b.label}</td>
                    <td className="py-2.5 text-right text-slate-600">{b.total}</td>
                    <td className="py-2.5 text-right text-slate-800 font-medium">{b.exits}</td>
                    <td
                      className={`py-2.5 text-right font-mono font-semibold ${
                        b.attritionRate >= 32
                          ? 'text-red-700'
                          : b.attritionRate >= 25
                            ? 'text-[#0F2447]'
                            : 'text-slate-700'
                      }`}
                    >
                      {b.attritionRate.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
