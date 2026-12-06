import React from 'react';
import type { KpiSummary } from '../types/hr';

interface KpiStripProps {
  kpis: KpiSummary;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ kpis }) => {
  const rateSeverity =
    kpis.attritionRate >= 25
      ? { label: 'Critical Attrition', color: 'text-red-700' }
      : kpis.attritionRate >= 15
        ? { label: 'Elevated Attrition', color: 'text-amber-700' }
        : { label: 'Controlled Attrition', color: 'text-emerald-700' };

  const cards = [
    {
      id: 'kpi-headcount',
      label: 'Total Headcount',
      value: kpis.totalHeadcount.toLocaleString(),
      subtext: `${kpis.retainedCount.toLocaleString()} retained · ${kpis.totalExits.toLocaleString()} exited`,
      accent: 'text-[#0F2447]',
    },
    {
      id: 'kpi-exits',
      label: 'Total Employee Exits',
      value: kpis.totalExits.toLocaleString(),
      subtext: `${kpis.voluntaryExits.toLocaleString()} voluntary · ${kpis.involuntaryExits.toLocaleString()} involuntary`,
      accent: 'text-[#0F2447]',
    },
    {
      id: 'kpi-rate',
      label: 'Overall Attrition Rate',
      value: `${kpis.attritionRate.toFixed(1)}%`,
      subtext:
        kpis.totalHeadcount === 0
          ? 'No records in filter'
          : `${rateSeverity.label} · Proposed HR Target ≤ 15.0%`,
      accent: kpis.totalHeadcount === 0 ? 'text-slate-900' : rateSeverity.color,
    },
    {
      id: 'kpi-tenure',
      label: 'Avg Tenure of Exited Staff',
      value: kpis.totalExits === 0 ? 'N/A' : `${kpis.avgTenureLeft.toFixed(2)} yrs`,
      subtext:
        kpis.totalExits === 0
          ? `0 exits · Retained avg: ${kpis.avgTenureStayed.toFixed(2)} yrs`
          : `Retained avg: ${kpis.avgTenureStayed.toFixed(2)} yrs`,
      accent: 'text-[#0F2447]',
    },
  ];

  return (
    <section aria-label="Key workforce metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.id}
          data-testid={card.id}
          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
        >
          <p className="text-xs font-semibold text-slate-500 tracking-wide">
            {card.label}
          </p>
          <p
            className={`font-mono text-3xl font-semibold tracking-tight tabular-nums ${card.accent}`}
          >
            {card.value}
          </p>
          <p className="text-xs text-slate-600 tabular-nums">{card.subtext}</p>
        </div>
      ))}
    </section>
  );
};
