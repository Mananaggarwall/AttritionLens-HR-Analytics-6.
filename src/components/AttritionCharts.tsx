import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ExitReasonMetric, SegmentMetric } from '../types/hr';

interface AttritionChartsProps {
  byDepartment: SegmentMetric[];
  byJobLevel: SegmentMetric[];
  byLocation: SegmentMetric[];
  exitReasons: ExitReasonMetric[];
  totalExits: number;
}

const DONUT_COLORS = ['#0F2447', '#1E40AF', '#3B82F6', '#93C5FD', '#CBD5E1'];

function EmptyChartMessage({ text }: { text: string }) {
  return (
    <div className="h-[280px] flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg bg-slate-50/50 px-4 text-center">
      {text}
    </div>
  );
}

export const AttritionCharts: React.FC<AttritionChartsProps> = ({
  byDepartment,
  byJobLevel,
  byLocation,
  exitReasons,
  totalExits,
}) => {
  const [deptMetric, setDeptMetric] = useState<'rate' | 'exits'>('rate');
  const [locMetric, setLocMetric] = useState<'rate' | 'exits'>('rate');

  return (
    <section id="charts" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2447]">
            Attrition Breakdown Visualizations
          </h2>
          <p className="text-sm text-slate-600">
            Distribution of employee exits across departments, job levels, office locations, and recorded exit reasons.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Attrition by Department (Bar Chart) */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F2447]">
                Attrition by Department
              </h3>
              <p className="text-xs text-slate-500">
                Bar chart comparing department {deptMetric === 'rate' ? 'attrition rate (%)' : 'exit headcount'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setDeptMetric('rate')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  deptMetric === 'rate'
                    ? 'bg-white text-[#0F2447] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Rate %
              </button>
              <button
                type="button"
                onClick={() => setDeptMetric('exits')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  deptMetric === 'exits'
                    ? 'bg-white text-[#0F2447] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Exits
              </button>
            </div>
          </div>

          {byDepartment.length === 0 ? (
            <EmptyChartMessage text="No department data matches the active filters." />
          ) : (
            <div className="h-[290px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={byDepartment}
                  margin={{ top: 10, right: 12, left: -12, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={54}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                    unit={deptMetric === 'rate' ? '%' : ''}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as SegmentMetric;
                      return (
                        <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-1">
                          <p className="font-semibold text-[#0F2447]">{d.name}</p>
                          <p className="tabular-nums text-slate-700">
                            Dept Attrition Rate: <span className="font-semibold">{d.attritionRate.toFixed(1)}%</span> ({d.exits}/{d.total} staff)
                          </p>
                          <p className="tabular-nums text-slate-600">
                            Share of Total Exits: {d.shareOfExits.toFixed(1)}% ({d.exits}/{totalExits} exits)
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey={deptMetric === 'rate' ? 'attritionRate' : 'exits'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                  >
                    {byDepartment.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.attritionRate >= 30
                            ? '#DC2626'
                            : idx === 0
                              ? '#1E3A8A'
                              : '#1D4ED8'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        {/* 2. Attrition by Job Level (Donut Chart) */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0F2447]">
              Attrition by Job Level
            </h3>
              <p className="text-xs text-slate-500">
                Donut slices show share of total exits (n={totalExits}); legend also lists each band&apos;s within-level attrition rate
              </p>
            </div>

            {totalExits === 0 ? (
              <EmptyChartMessage text="Zero employee exits in the current selection to segment by job level." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 h-[270px] w-full min-w-0 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={byJobLevel}
                        dataKey="exits"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={2}
                      >
                        {byJobLevel.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={DONUT_COLORS[index % DONUT_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload as SegmentMetric;
                          return (
                            <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-1">
                              <p className="font-semibold text-[#0F2447]">{d.name}</p>
                              <p className="tabular-nums text-slate-700">
                                Share of Total Exits: <span className="font-semibold">{d.shareOfExits.toFixed(1)}%</span> ({d.exits}/{totalExits} exits)
                              </p>
                              <p className="tabular-nums text-slate-600">
                                Level Attrition Rate: {d.attritionRate.toFixed(1)}% ({d.exits}/{d.total} staff)
                              </p>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-2xl font-bold text-[#0F2447] tabular-nums">
                      {totalExits}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      Total Exits
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-2">
                  {byJobLevel.map((lvl, idx) => (
                    <div
                      key={lvl.name}
                      className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 last:border-b-0 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-xs shrink-0"
                          style={{
                            backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                          }}
                          aria-hidden="true"
                        />
                        <span className="font-medium text-slate-800 truncate">
                          {lvl.name}
                        </span>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <p className="font-semibold text-[#0F2447]">
                          {lvl.exits} exits ({lvl.shareOfExits.toFixed(1)}% of exits)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Level rate: {lvl.attritionRate.toFixed(1)}% ({lvl.exits}/{lvl.total})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </article>

        {/* 3. Attrition by Location (Column Chart) */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F2447]">
                Attrition by Location
              </h3>
              <p className="text-xs text-slate-500">
                Column comparison across office hubs ({locMetric === 'rate' ? 'attrition rate %' : 'exit volume'})
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setLocMetric('rate')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  locMetric === 'rate'
                    ? 'bg-white text-[#0F2447] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Rate %
              </button>
              <button
                type="button"
                onClick={() => setLocMetric('exits')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  locMetric === 'exits'
                    ? 'bg-white text-[#0F2447] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Exits
              </button>
            </div>
          </div>

          {byLocation.length === 0 ? (
            <EmptyChartMessage text="No location data matches the active filters." />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={byLocation}
                  margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                    unit={locMetric === 'rate' ? '%' : ''}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as SegmentMetric;
                      return (
                        <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-1">
                          <p className="font-semibold text-[#0F2447]">{d.name}</p>
                          <p className="tabular-nums text-slate-700">
                            Location Attrition Rate: <span className="font-semibold">{d.attritionRate.toFixed(1)}%</span> ({d.exits}/{d.total} staff)
                          </p>
                          <p className="tabular-nums text-slate-600">
                            Share of Total Exits: {d.shareOfExits.toFixed(1)}% ({d.exits}/{totalExits} exits)
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey={locMetric === 'rate' ? 'attritionRate' : 'exits'}
                    fill="#0F2447"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        {/* 4. Exit Reasons (Horizontal Bar Chart) */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0F2447]">
              Exit Reasons
            </h3>
            <p className="text-xs text-slate-500">
              Count and share of total exits by recorded departure reason (n={totalExits} exits)
            </p>
          </div>

          {exitReasons.length === 0 ? (
            <EmptyChartMessage text="No recorded exits in the current selection." />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={exitReasons}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="reason"
                    width={176}
                    tick={{ fontSize: 11, fill: '#334155' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as ExitReasonMetric;
                      return (
                        <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-1">
                          <p className="font-semibold text-[#0F2447]">{d.reason}</p>
                          <p className="tabular-nums text-slate-700">
                            Share of Total Exits: <span className="font-semibold">{d.shareOfExits.toFixed(1)}%</span> ({d.count}/{totalExits} exits)
                          </p>
                          <p className="tabular-nums text-slate-600">
                            Voluntary: {d.voluntaryCount} · Involuntary: {d.involuntaryCount}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill="#1E3A8A"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </div>
    </section>
  );
};
