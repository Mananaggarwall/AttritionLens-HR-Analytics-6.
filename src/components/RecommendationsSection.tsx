import React from 'react';
import type { RetentionStrategy } from '../types/hr';

interface RecommendationsSectionProps {
  strategies: RetentionStrategy[];
}

export const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({
  strategies,
}) => {
  return (
    <section id="recommendations" className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F2447]">
          HR Retention Strategies &amp; Proposed Success Indicators
        </h2>
        <p className="text-sm text-slate-600">
          Three interventions aligned with the active dataset slice; baselines are observed values while targets represent proposed HR goals for future tracking, not measured results.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {strategies.map((strategy) => (
          <article
            key={strategy.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500">
                {strategy.targetSegment}
              </p>
              <h3 className="font-display text-base font-bold text-[#0F2447] leading-snug">
                {strategy.title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {strategy.rationale}
              </p>
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                <span className="font-semibold text-[#0F2447]">Dataset Evidence: </span>
                {strategy.baselineEvidence}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-600 mb-2">
                Observed Baseline vs. Proposed HR Target
              </p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-100">
                    <th className="py-1.5 pr-2 text-left font-medium">KPI (Denominator)</th>
                    <th className="py-1.5 px-2 text-right font-medium whitespace-nowrap">Observed</th>
                    <th className="py-1.5 pl-3 text-right font-medium whitespace-nowrap">Proposed Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {strategy.successIndicators.map((kpi) => (
                    <tr key={kpi.metric}>
                      <td className="py-2 text-slate-700 pr-2">
                        <span className="block font-medium text-slate-800">{kpi.metric}</span>
                        <span className="text-[11px] text-slate-500">{kpi.horizon}</span>
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-600 whitespace-nowrap">
                        {kpi.baseline}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono font-semibold text-emerald-700 whitespace-nowrap">
                        {kpi.target}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
