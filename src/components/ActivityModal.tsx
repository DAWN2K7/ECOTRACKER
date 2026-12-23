import React, { useEffect, useMemo, useState } from 'react';
import { X, Car, Utensils, Zap, Calculator, Loader2 } from 'lucide-react';
import {
  calculateLocalEmissions,
  getAllowedUnitsForFactor,
  getFactorsByCategory,
} from '../shared/emissionFactors.ts';
import type { ActivityCategory, ActivityRecord, UnitSystem } from '../shared/types.ts';
import type { ActivityFormPayload } from '../hooks/useEcoTrackStore.ts';

interface ActivityModalProps {
  open: boolean;
  editingActivity: ActivityRecord | null;
  unitSystem: UnitSystem;
  onClose: () => void;
  onSave: (payload: ActivityFormPayload, editingId?: string) => Promise<void>;
}

const CATEGORIES: Array<{ id: ActivityCategory; label: string; icon: React.ElementType }> = [
  { id: 'transportation', label: 'Transportation', icon: Car },
  { id: 'food', label: 'Food', icon: Utensils },
  { id: 'energy', label: 'Household Energy', icon: Zap },
];

function todayIso(): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  open,
  editingActivity,
  unitSystem,
  onClose,
  onSave,
}) => {
  const [category, setCategory] = useState<ActivityCategory>('transportation');
  const [subtype, setSubtype] = useState<string>('car_petrol');
  const [title, setTitle] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('15');
  const [unit, setUnit] = useState<string>('km');
  const [date, setDate] = useState<string>(todayIso());
  const [vehicleOrFuel, setVehicleOrFuel] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const factors = useMemo(() => getFactorsByCategory(category), [category]);
  const selectedFactor = useMemo(
    () => factors.find((f) => f.subtype === subtype) ?? factors[0],
    [factors, subtype],
  );
  const allowedUnits = useMemo(
    () => (selectedFactor ? getAllowedUnitsForFactor(selectedFactor) : []),
    [selectedFactor],
  );

  // Reset form on open or edit target change
  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingActivity) {
      setCategory(editingActivity.category);
      setSubtype(editingActivity.subtype);
      setTitle(editingActivity.title);
      setQuantity(String(editingActivity.quantity));
      setUnit(editingActivity.unit);
      setDate(editingActivity.date);
      setVehicleOrFuel(editingActivity.vehicleOrFuel ?? '');
      setNotes(editingActivity.notes ?? '');
    } else {
      setCategory('transportation');
      setSubtype('car_petrol');
      setTitle('');
      setQuantity('15');
      setUnit(unitSystem === 'imperial' ? 'mi' : 'km');
      setDate(todayIso());
      setVehicleOrFuel('');
      setNotes('');
    }
  }, [open, editingActivity, unitSystem]);

  // Adjust default subtype/unit when user switches category manually
  const handleCategoryChange = (next: ActivityCategory) => {
    setCategory(next);
    const list = getFactorsByCategory(next);
    const first = list[0];
    if (first) {
      setSubtype(first.subtype);
      if (next === 'transportation') {
        setUnit(unitSystem === 'imperial' ? 'mi' : 'km');
        setQuantity('15');
      } else if (next === 'food') {
        setUnit(unitSystem === 'imperial' && first.unit === 'kg' ? 'lb' : first.unit);
        setQuantity(first.unit === 'serving' ? '1' : '0.5');
      } else {
        setUnit(first.unit);
        setQuantity('12');
      }
      setVehicleOrFuel(first.fuelOrVariant ?? '');
    }
  };

  const handleSubtypeChange = (nextSubtype: string) => {
    setSubtype(nextSubtype);
    const found = factors.find((f) => f.subtype === nextSubtype);
    if (found) {
      const units = getAllowedUnitsForFactor(found);
      if (!units.includes(unit)) {
        if (found.unit === 'km' && unitSystem === 'imperial') setUnit('mi');
        else if (found.unit === 'kg' && unitSystem === 'imperial') setUnit('lb');
        else setUnit(found.unit);
      }
      if (found.fuelOrVariant) {
        setVehicleOrFuel(found.fuelOrVariant);
      }
    }
  };

  const livePreview = useMemo(() => {
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0 || !selectedFactor) return null;
    try {
      return calculateLocalEmissions(category, selectedFactor.subtype, qtyNum, unit);
    } catch {
      return null;
    }
  }, [category, selectedFactor, quantity, unit]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Enter a positive quantity.');
      return;
    }
    const cleanTitle =
      title.trim() || `${selectedFactor?.label ?? 'Activity'} (${qtyNum} ${unit})`;

    setSubmitting(true);
    try {
      await onSave(
        {
          category,
          subtype: selectedFactor.subtype,
          title: cleanTitle,
          quantity: qtyNum,
          unit,
          date,
          vehicleOrFuel: category === 'transportation' ? vehicleOrFuel.trim() || undefined : undefined,
          notes: notes.trim() || undefined,
        },
        editingActivity?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save activity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E4E8E0] bg-white p-6 shadow-xl dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="activity-modal-title"
              className="font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]"
            >
              {editingActivity ? 'Edit Activity' : 'Log Activity'}
            </h2>
            <p className="mt-0.5 text-xs text-[#58665C] dark:text-[#98A99D]">
              Emissions are calculated from quantity multiplied by the documented factor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#58665C] hover:bg-[#EAF1EC] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:bg-[#1E2C23] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[#B42318]/30 bg-[#FEF3F2] px-3.5 py-2.5 text-sm text-[#7A271A] dark:border-[#F97066]/30 dark:bg-[#2A1614] dark:text-[#FDA29B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Category Segmented Control */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F6F7F4] p-1 dark:bg-[#0E1410]">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1B5E3F] shadow-sm dark:bg-[#1E2C23] dark:text-[#3FA372]'
                      : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:text-[#EEF2ED]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                {category === 'transportation'
                  ? 'Travel mode'
                  : category === 'food'
                    ? 'Food category'
                    : 'Energy source'}
              </label>
              <select
                value={selectedFactor?.subtype ?? subtype}
                onChange={(e) => handleSubtypeChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              >
                {factors.map((f) => (
                  <option key={f.id} value={f.subtype}>
                    {f.label} ({f.factorKgCo2ePerUnit} kg CO₂e / {f.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Description
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  category === 'transportation'
                    ? 'e.g., Morning commute to office'
                    : category === 'food'
                      ? 'e.g., Home-cooked lentil curry'
                      : 'e.g., Weekly home electricity reading'
                }
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Quantity
              </label>
              <div className="mt-1.5 flex">
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-l-lg border border-r-0 border-[#D5DFD7] bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
                />
                <select
                  aria-label="Unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="rounded-r-lg border border-[#D5DFD7] bg-[#F6F7F4] px-3 py-2.5 text-sm font-medium text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#1E2C23] dark:text-[#EEF2ED]"
                >
                  {allowedUnits.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>

            {category === 'transportation' && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                  Vehicle or fuel detail (optional)
                </label>
                <input
                  type="text"
                  value={vehicleOrFuel}
                  onChange={(e) => setVehicleOrFuel(e.target.value)}
                  placeholder="e.g., Compact hatchback, Petrol"
                  className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any context or assumption notes"
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>
          </div>

          {/* Live Calculation Preview */}
          <div className="rounded-xl border border-[#D5DFD7] bg-[#F6F7F4] p-4 dark:border-[#26332A] dark:bg-[#0E1410]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#58665C] dark:text-[#98A99D]">
                <Calculator className="h-4 w-4 text-[#1B5E3F] dark:text-[#3FA372]" />
                <span>Estimated emissions</span>
              </div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
                {livePreview ? `${livePreview.co2eKg.toFixed(2)} kg CO₂e` : '—'}
              </p>
            </div>
            {livePreview && (
              <div className="mt-2.5 space-y-1 border-t border-[#E4E8E0] pt-2.5 text-xs text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
                <p className="font-mono tabular-nums">
                  {livePreview.quantityNormalized} {livePreview.normalizedUnit} ×{' '}
                  {livePreview.factor.factorKgCo2ePerUnit} kg CO₂e/{livePreview.factor.unit} ={' '}
                  {livePreview.co2eKg.toFixed(2)} kg CO₂e
                </p>
                <p>
                  <span className="font-medium text-[#1B241E] dark:text-[#EEF2ED]">Source:</span>{' '}
                  {livePreview.factor.source}
                </p>
                <p>{livePreview.factor.assumption}</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D5DFD7] px-4 py-2.5 text-sm font-medium text-[#1B241E] hover:bg-[#F6F7F4] dark:border-[#2C3B31] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B5E3F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] disabled:opacity-60 dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{editingActivity ? 'Save Changes' : 'Save Activity'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
