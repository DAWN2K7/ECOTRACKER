import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  Car,
  Utensils,
  Zap,
} from 'lucide-react';
import type { ActivityCategory, ActivityRecord } from '../shared/types.ts';

interface ActivityTrackerViewProps {
  activities: ActivityRecord[];
  onOpenAdd: () => void;
  onEdit: (act: ActivityRecord) => void;
  onDelete: (act: ActivityRecord) => void;
}

const CAT_META: Record<ActivityCategory, { label: string; Icon: React.ElementType }> = {
  transportation: { label: 'Transportation', Icon: Car },
  food: { label: 'Food', Icon: Utensils },
  energy: { label: 'Household Energy', Icon: Zap },
};

export const ActivityTrackerView: React.FC<ActivityTrackerViewProps> = ({
  activities,
  onOpenAdd,
  onEdit,
  onDelete,
}) => {
  const [filter, setFilter] = useState<'all' | ActivityCategory>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'co2e'>('date');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activities
      .filter((a) => {
        if (filter !== 'all' && a.category !== filter) return false;
        if (!q) return true;
        return (
          a.title.toLowerCase().includes(q) ||
          a.subtype.toLowerCase().includes(q) ||
          a.calculation.source.toLowerCase().includes(q) ||
          (a.notes ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortBy === 'co2e' ? b.co2eKg - a.co2eKg : b.date.localeCompare(a.date),
      );
  }, [activities, filter, query, sortBy]);

  const totalFilteredKg = useMemo(
    () => filtered.reduce((sum, a) => sum + a.co2eKg, 0),
    [filtered],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
            Activity tracker
          </h1>
          <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
            {filtered.length} records ·{' '}
            <span className="font-mono tabular-nums font-medium text-[#1B241E] dark:text-[#EEF2ED]">
              {totalFilteredKg.toFixed(1)} kg CO₂e
            </span>{' '}
            estimated total
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Activity</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E8E0] bg-white p-4 dark:border-[#26332A] dark:bg-[#151E18] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F6F7F4] p-1 dark:bg-[#0E1410]">
          {(['all', 'transportation', 'food', 'energy'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-[#1B241E] shadow-sm dark:bg-[#1E2C23] dark:text-[#EEF2ED]'
                  : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D]'
              }`}
            >
              {tab === 'all' ? 'All Categories' : CAT_META[tab].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8FA194]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search activities..."
              className="w-full rounded-lg border border-[#D5DFD7] bg-white py-2 pl-9 pr-3 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
            />
          </div>
          <select
            aria-label="Sort activities"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'co2e')}
            className="rounded-lg border border-[#D5DFD7] bg-white px-3 py-2 text-sm text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
          >
            <option value="date">Sort: Newest date</option>
            <option value="co2e">Sort: Highest CO₂e</option>
          </select>
        </div>
      </div>

      {/* Activity Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E8E0] bg-white dark:border-[#26332A] dark:bg-[#151E18]">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-lg font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
              No matching activities
            </p>
            <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
              {activities.length === 0
                ? 'Start tracking your trips, meals, and energy use to see itemized calculations.'
                : 'Try adjusting your search query or category filter.'}
            </p>
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1B5E3F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#154B32] dark:bg-[#3FA372] dark:text-[#0E1410]"
            >
              <Plus className="h-4 w-4" />
              Log Activity
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E8E0] text-xs font-medium text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
                  <th className="px-6 py-3.5">Activity</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5 text-right">Quantity</th>
                  <th className="px-4 py-3.5 text-right">Est. CO₂e</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8E0] dark:divide-[#26332A]">
                {filtered.map((act) => {
                  const meta = CAT_META[act.category];
                  const Icon = meta.Icon;
                  const isOpen = expandedId === act.id;
                  return (
                    <React.Fragment key={act.id}>
                      <tr className="hover:bg-[#F6F7F4]/70 dark:hover:bg-[#1E2C23]/40 transition-colors">
                        <td className="px-6 py-3.5">
                          <div className="flex items-start gap-2.5">
                            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#58665C] dark:text-[#98A99D]" />
                            <div>
                              <p className="font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                                {act.title}
                              </p>
                              <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
                                {act.vehicleOrFuel ? `${act.vehicleOrFuel} · ` : ''}
                                {act.calculation.source}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#58665C] dark:text-[#98A99D] whitespace-nowrap">
                          {meta.label}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#58665C] dark:text-[#98A99D] whitespace-nowrap">
                          {act.date}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#1B241E] dark:text-[#EEF2ED] whitespace-nowrap">
                          {act.quantity} {act.unit}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED] whitespace-nowrap">
                          {act.co2eKg.toFixed(2)} kg
                        </td>
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : act.id)}
                            aria-label="Toggle calculation details"
                            className="mr-1 rounded-md p-1.5 text-[#58665C] hover:bg-[#EAF1EC] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:bg-[#1E2C23] transition-colors"
                          >
                            {isOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(act)}
                            aria-label={`Edit ${act.title}`}
                            className="mr-1 rounded-md p-1.5 text-[#58665C] hover:bg-[#EAF1EC] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:bg-[#1E2C23] transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(act)}
                            aria-label={`Delete ${act.title}`}
                            className="rounded-md p-1.5 text-[#58665C] hover:bg-[#FEF3F2] hover:text-[#B42318] dark:text-[#98A99D] dark:hover:bg-[#2A1614] dark:hover:text-[#F97066] transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-[#F6F7F4]/80 dark:bg-[#0E1410]/60">
                          <td colSpan={6} className="px-6 py-3.5 text-xs text-[#58665C] dark:text-[#98A99D]">
                            <div className="grid gap-3 sm:grid-cols-3">
                              <div>
                                <p className="font-semibold text-[#1B241E] dark:text-[#EEF2ED]">Formula</p>
                                <p className="mt-0.5 font-mono tabular-nums">
                                  {act.calculation.quantityNormalized} {act.calculation.normalizedUnit} ×{' '}
                                  {act.calculation.factorValue} kg/{act.calculation.factorUnit} ={' '}
                                  {act.co2eKg.toFixed(2)} kg CO₂e
                                </p>
                              </div>
                              <div>
                                <p className="font-semibold text-[#1B241E] dark:text-[#EEF2ED]">Method & Source</p>
                                <p className="mt-0.5">
                                  {act.calculation.method === 'carbon_interface_api'
                                    ? 'Carbon Interface API'
                                    : 'Local documented factor'}{' '}
                                  · {act.calculation.source}
                                </p>
                              </div>
                              <div>
                                <p className="font-semibold text-[#1B241E] dark:text-[#EEF2ED]">Assumption</p>
                                <p className="mt-0.5">{act.calculation.assumption}</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
