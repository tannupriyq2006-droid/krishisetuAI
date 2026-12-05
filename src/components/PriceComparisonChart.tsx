import { Award } from 'lucide-react';
import { useState } from 'react';

export interface ChartOfferBar {
  id: string;
  label: string;
  sublabel: string;
  ratePerQuintal: number;
  grossValue: number;
  transportAndExpenses: number;
  netEarnings: number;
}

interface PriceComparisonChartProps {
  items: ChartOfferBar[];
  sampleMandiModal?: number;
  sampleMandiLabel?: string;
}

export function PriceComparisonChart({
  items,
  sampleMandiModal,
  sampleMandiLabel,
}: PriceComparisonChartProps) {
  const [metricMode, setMetricMode] = useState<'net' | 'rate'>('net');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (items.length === 0) return null;

  const maxNetGross = Math.max(
    ...items.map((item) => item.grossValue),
    sampleMandiModal ? sampleMandiModal * 50 : 0,
    1,
  );
  const maxRate = Math.max(...items.map((item) => item.ratePerQuintal), sampleMandiModal || 0, 1);
  const bestNet = Math.max(...items.map((i) => i.netEarnings));
  const bestRate = Math.max(...items.map((i) => i.ratePerQuintal));
  const selectedItem = items.find((i) => i.id === selectedId) || items[0];

  return (
    <div className="bg-white border border-[#DCE3D8] rounded-xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#112118]">
            Interactive Price &amp; Net Earnings Comparison Chart
          </h3>
          <p className="text-xs text-[#4E6155]">
            Switch views or click any buyer bar to inspect freight deductions and net earnings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[#FAF8F3] border border-[#DCE3D8]">
            <button
              type="button"
              onClick={() => setMetricMode('net')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                metricMode === 'net'
                  ? 'bg-[#14452F] text-white'
                  : 'text-[#3F5247] hover:text-[#112118]'
              }`}
            >
              Net Earnings (₹)
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('rate')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                metricMode === 'rate'
                  ? 'bg-[#14452F] text-white'
                  : 'text-[#3F5247] hover:text-[#112118]'
              }`}
            >
              Rate / Quintal
            </button>
          </div>

          {metricMode === 'net' && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#4E6155]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#14452F] inline-block" />
                <span>Net</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#DC2626]/70 inline-block" />
                <span>Freight &amp; Deductions</span>
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const isBest =
            metricMode === 'net' ? item.netEarnings === bestNet : item.ratePerQuintal === bestRate;
          const isSelected = selectedItem?.id === item.id;
          const netPct = Math.max(4, Math.round((item.netEarnings / maxNetGross) * 100));
          const dedPct = Math.max(0, Math.round((item.transportAndExpenses / maxNetGross) * 100));
          const ratePct = Math.max(6, Math.round((item.ratePerQuintal / maxRate) * 100));

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`w-full text-left p-4 rounded-xl border transition-all ${
                isSelected
                  ? 'bg-[#F3F8F4] border-[#14452F] ring-1 ring-[#14452F]/20'
                  : isBest
                    ? 'bg-[#F6FAF7] border-[#2D7A4D]'
                    : 'bg-[#FAF8F3] border-[#E2E6DC] hover:border-[#2D7A4D]/60'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5">
                <div className="flex items-center gap-2">
                  {isBest && <Award className="w-4 h-4 text-[#2D7A4D] shrink-0" />}
                  <span className="font-bold text-sm text-[#112118]">{item.label}</span>
                  <span className="text-xs text-[#4E6155]">· {item.sublabel}</span>
                </div>
                <div className="text-xs sm:text-sm font-mono tabular-nums">
                  <span className="text-[#4E6155]">₹{item.ratePerQuintal}/qtl · </span>
                  <span className="font-bold text-[#14452F]">
                    Net ₹{item.netEarnings.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {metricMode === 'net' ? (
                <div className="w-full h-5 rounded-md bg-[#E6ECE4] overflow-hidden flex">
                  <div
                    style={{ width: `${netPct}%` }}
                    className="h-full bg-[#14452F] transition-all duration-300"
                    title={`Net Earnings: ₹${item.netEarnings.toLocaleString('en-IN')}`}
                  />
                  {dedPct > 0 && (
                    <div
                      style={{ width: `${dedPct}%` }}
                      className="h-full bg-[#DC2626]/75 transition-all duration-300"
                      title={`Freight & Expenses: ₹${item.transportAndExpenses.toLocaleString('en-IN')}`}
                    />
                  )}
                </div>
              ) : (
                <div className="w-full h-5 rounded-md bg-[#E6ECE4] overflow-hidden">
                  <div
                    style={{ width: `${ratePct}%` }}
                    className="h-full bg-[#2D7A4D] transition-all duration-300"
                    title={`Offered Rate: ₹${item.ratePerQuintal.toLocaleString('en-IN')}/qtl`}
                  />
                </div>
              )}

              <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#4E6155]">
                <span>Gross: ₹{item.grossValue.toLocaleString('en-IN')}</span>
                <span>Deductions: −₹{item.transportAndExpenses.toLocaleString('en-IN')}</span>
              </div>
            </button>
          );
        })}
      </div>

      {selectedItem && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-semibold text-[#112118]">Selected Buyer: {selectedItem.label}</span>
            <span className="text-[#4E6155] ml-2">({selectedItem.sublabel})</span>
          </div>
          <div className="font-mono tabular-nums text-[#14452F] font-semibold">
            Rate ₹{selectedItem.ratePerQuintal.toLocaleString('en-IN')}/qtl · Take-home ₹
            {selectedItem.netEarnings.toLocaleString('en-IN')}
          </div>
        </div>
      )}

      {sampleMandiModal && (
        <div className="pt-3 border-t border-[#EEF2EC] text-xs text-[#4E6155] flex flex-wrap items-center justify-between gap-2">
          <span>
            Sample Reference Mandi Rate ({sampleMandiLabel}):{' '}
            <strong className="font-mono tabular-nums text-[#112118]">
              ₹{sampleMandiModal.toLocaleString('en-IN')}/qtl
            </strong>
          </span>
          <span className="text-[#7C5A10] font-medium">Sample Demonstration Data</span>
        </div>
      )}
    </div>
  );
}
