import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, TrendingDown, TrendingUp } from 'lucide-react';
import { computeReportSummary } from '../shared/stats.ts';
import type { ActivityCategory, ActivityRecord } from '../shared/types.ts';

interface ReportsViewProps {
  activities: ActivityRecord[];
  theme: 'light' | 'dark';
  onExportCsv: (rows: ActivityRecord[]) => Promise<void>;
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  activities,
  theme,
  onExportCsv,
}) => {
  const [startDate, setStartDate] = useState(() => daysAgoIso(29));
  const [endDate, setEndDate] = useState(() => daysAgoIso(0));
  const [category, setCategory] = useState<'all' | ActivityCategory>('all');
  const [exporting, setExporting] = useState(false);

  const report = useMemo(
    () => computeReportSummary(activities, startDate, endDate, category),
    [activities, startDate, endDate, category],
  );

  // Build comparison dataset for previous equal-length period
  const comparisonData = useMemo(() => {
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T23:59:59`);
    const spanDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));
    const prevEnd = new Date(start);
    prevEnd.setDate(start.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevEnd.getDate() - (spanDays - 1));
    const prevReport = computeReportSummary(
      activities,
      prevStart.toISOString().slice(0, 10),
      prevEnd.toISOString().slice(0, 10),
      category,
    );

    return [
      {
        category: 'Transportation',
        current: report.byCategory.transportation,
        previous: prevReport.byCategory.transportation,
      },
      {
        category: 'Food',
        current: report.byCategory.food,
        previous: prevReport.byCategory.food,
      },
      {
        category: 'Energy',
        current: report.byCategory.energy,
        previous: prevReport.byCategory.energy,
      },
    ];
  }, [activities, startDate, endDate, category, report.byCategory]);

  const applyPreset = (days: number) => {
    setStartDate(daysAgoIso(days - 1));
    setEndDate(daysAgoIso(0));
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await onExportCsv(report.activities);
    } finally {
      setExporting(false);
    }
  };

  const gridStroke = theme === 'dark' ? '#26332A' : '#E4E8E0';
  const tickColor = theme === 'dark' ? '#98A99D' : '#58665C';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
            Reports & exports
          </h1>
          <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
            Compare periods, inspect estimated emissions by category, and download CSV records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting || report.activities.length === 0}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] disabled:opacity-50 dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? 'Preparing...' : 'Export CSV'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E8E0] bg-white p-4 dark:border-[#26332A] dark:bg-[#151E18] xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#F6F7F4] p-1 dark:bg-[#0E1410]">
            {[7, 30, 60].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => applyPreset(d)}
                className="rounded-md px-3 py-1.5 text-xs font-semibold text-[#58665C] hover:bg-white hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:bg-[#1E2C23] dark:hover:text-[#EEF2ED] transition-colors whitespace-nowrap"
              >
                Last {d}d
              </button>
            ))}
          </div>

          <input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-[#D5DFD7] bg-white px-3 py-1.5 text-xs text-[#1B241E] dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
          />
          <span className="text-xs text-[#58665C] dark:text-[#98A99D]">to</span>
          <input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-[#D5DFD7] bg-white px-3 py-1.5 text-xs text-[#1B241E] dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
          />
        </div>

        <select
          aria-label="Filter category"
          value={category}
          onChange={(e) => setCategory(e.target.value as 'all' | ActivityCategory)}
          className="rounded-lg border border-[#D5DFD7] bg-white px-3 py-2 text-sm text-[#1B241E] dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
        >
          <option value="all">All categories</option>
          <option value="transportation">Transportation</option>
          <option value="food">Food</option>
          <option value="energy">Household Energy</option>
        </select>
      </div>

      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Selected period (est.)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
            {report.totalKg.toFixed(1)} kg CO₂e
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Prior period (est.)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
            {report.previousPeriodKg.toFixed(1)} kg CO₂e
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Period change</p>
          {report.deltaPercent === null ? (
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#58665C] dark:text-[#98A99D]">
              —
            </p>
          ) : (
            <p
              className={`mt-1.5 inline-flex items-center gap-1.5 font-mono text-2xl font-semibold tabular-nums ${
                report.deltaPercent <= 0
                  ? 'text-[#1B5E3F] dark:text-[#3FA372]'
                  : 'text-[#B42318] dark:text-[#F97066]'
              }`}
            >
              {report.deltaPercent <= 0 ? (
                <TrendingDown className="h-5 w-5" />
              ) : (
                <TrendingUp className="h-5 w-5" />
              )}
              {report.deltaPercent > 0 ? '+' : ''}
              {report.deltaPercent}%
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Daily average</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
            {report.dailyAverageKg.toFixed(1)} kg/day
          </p>
        </div>
      </div>

      {/* Period Comparison Bar Chart */}
      <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18]">
        <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
          Period comparison by category
        </h2>
        <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
          Current selection ({startDate} to {endDate}) compared with the preceding period of equal length
        </p>

        <div className="mt-5 h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="category" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit=" kg" />
              <Tooltip
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#151E18' : '#FFFFFF',
                  borderColor: theme === 'dark' ? '#26332A' : '#E4E8E0',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: theme === 'dark' ? '#EEF2ED' : '#1B241E',
                }}
                formatter={(val: unknown) => [`${Number(val).toFixed(1)} kg CO₂e`, '']}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="current"
                name="Selected period"
                fill={theme === 'dark' ? '#3FA372' : '#1B5E3F'}
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="previous"
                name="Prior period"
                fill={theme === 'dark' ? '#495B4E' : '#C5D1C8'}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="mt-4 border-t border-[#E4E8E0] pt-3 text-xs text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
          Disclosure: Values represent estimated emissions calculated from recorded activity quantities and documented emission factors (DEFRA 2024, EPA eGRID 2024, Poore & Nemecek / OWID, IPCC AR6), or Carbon Interface API when configured.
        </p>
      </section>
    </div>
  );
};
