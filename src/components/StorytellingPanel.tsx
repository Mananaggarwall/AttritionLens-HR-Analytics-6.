import React, { useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import type { BusinessStory } from '../types/hr';

interface StorytellingPanelProps {
  story: BusinessStory;
  onExportStory: () => void;
  onCopyStory: () => Promise<void>;
}

export const StorytellingPanel: React.FC<StorytellingPanelProps> = ({
  story,
  onExportStory,
  onCopyStory,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopyStory();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      id="story-desk"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#1E3A8A] tracking-wide">
            Executive Business Storytelling · {story.scopeLabel}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2447] mt-1">
            HR Attrition Narrative Brief
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied Brief' : 'Copy Brief'}</span>
          </button>
          <button
            type="button"
            onClick={onExportStory}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0F2447] text-white text-xs font-semibold hover:bg-[#1A3668] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Export Business Story</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. CONTEXT */}
        <article className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#1E3A8A]">
              01. Context — What is happening?
            </p>
            <h3 className="font-display text-base font-bold text-[#0F2447] leading-snug">
              {story.context.headline}
            </h3>
            <div className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
              {story.context.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200">
            {story.context.highlights.map((h) => (
              <div key={h.label}>
                <dt className="text-[11px] font-medium text-slate-500">{h.label}</dt>
                <dd className="font-mono text-xs font-semibold text-[#0F2447] tabular-nums mt-0.5">
                  {h.value}
                </dd>
              </div>
            ))}
          </dl>
        </article>

        {/* 2. INSIGHT */}
        <article className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#1E3A8A]">
              02. Insight — What does the data reveal?
            </p>
            <h3 className="font-display text-base font-bold text-[#0F2447] leading-snug">
              {story.insight.headline}
            </h3>
            <div className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
              {story.insight.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>

          {story.insight.highlights.length > 0 && (
            <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200">
              {story.insight.highlights.map((h) => (
                <div key={h.label}>
                  <dt className="text-[11px] font-medium text-slate-500">{h.label}</dt>
                  <dd className="font-mono text-xs font-semibold text-[#0F2447] tabular-nums mt-0.5">
                    {h.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </article>

        {/* 3. RECOMMENDED ACTION */}
        <article className="bg-[#0F2447] text-white rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-blue-200">
              03. Recommended Action — What should HR do?
            </p>
            <h3 className="font-display text-base font-bold text-white leading-snug">
              {story.recommendedAction.headline}
            </h3>
            <div className="space-y-2 text-sm text-slate-200 leading-relaxed">
              {story.recommendedAction.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>

          <ul className="space-y-2.5 pt-4 border-t border-white/15 text-xs text-slate-100 leading-relaxed">
            {story.recommendedAction.actionItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-blue-300 font-semibold shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
};
