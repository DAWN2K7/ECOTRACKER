import type { ActivityCategory, EmissionFactor } from './types.ts';

/**
 * Documented local emission factors used when external Carbon Interface API
 * credentials are unavailable or for unsupported food/transit categories.
 *
 * Units are standardized to kg CO2e per base unit.
 */
export const EMISSION_FACTORS: EmissionFactor[] = [
  // Transportation
  {
    id: 'trans_car_petrol',
    category: 'transportation',
    subtype: 'car_petrol',
    label: 'Gasoline Car',
    unit: 'km',
    factorKgCo2ePerUnit: 0.171,
    source: 'DEFRA 2024 Conversion Factors',
    assumption: 'Average passenger car (medium petrol), single occupancy, tank-to-wheel + well-to-tank.',
    fuelOrVariant: 'Petrol / Gasoline',
    carbonInterfaceSupported: true,
  },
  {
    id: 'trans_car_diesel',
    category: 'transportation',
    subtype: 'car_diesel',
    label: 'Diesel Car',
    unit: 'km',
    factorKgCo2ePerUnit: 0.168,
    source: 'DEFRA 2024 Conversion Factors',
    assumption: 'Average medium diesel passenger car, single occupancy.',
    fuelOrVariant: 'Diesel',
    carbonInterfaceSupported: true,
  },
  {
    id: 'trans_car_hybrid',
    category: 'transportation',
    subtype: 'car_hybrid',
    label: 'Hybrid Car',
    unit: 'km',
    factorKgCo2ePerUnit: 0.112,
    source: 'DEFRA 2024 Conversion Factors',
    assumption: 'Average full hybrid passenger vehicle under mixed city/highway driving.',
    fuelOrVariant: 'Petrol Hybrid',
  },
  {
    id: 'trans_car_ev',
    category: 'transportation',
    subtype: 'car_ev',
    label: 'Electric Vehicle (EV)',
    unit: 'km',
    factorKgCo2ePerUnit: 0.047,
    source: 'IEA / EPA 2024 Grid Average',
    assumption: 'Battery electric car using average grid electricity mix (~0.28 kg CO2e/kWh, 0.17 kWh/km).',
    fuelOrVariant: 'Electric (Grid Mix)',
  },
  {
    id: 'trans_bus',
    category: 'transportation',
    subtype: 'bus',
    label: 'City Bus',
    unit: 'km',
    factorKgCo2ePerUnit: 0.089,
    source: 'DEFRA 2024 Conversion Factors',
    assumption: 'Average local bus per passenger-kilometer at typical occupancy.',
    fuelOrVariant: 'Public Transit',
  },
  {
    id: 'trans_train',
    category: 'transportation',
    subtype: 'train',
    label: 'Commuter Rail / Subway',
    unit: 'km',
    factorKgCo2ePerUnit: 0.035,
    source: 'DEFRA 2024 Conversion Factors',
    assumption: 'Electric/national rail average per passenger-kilometer.',
    fuelOrVariant: 'Electric Rail',
  },
  {
    id: 'trans_flight_short',
    category: 'transportation',
    subtype: 'flight_short',
    label: 'Short-Haul Flight',
    unit: 'km',
    factorKgCo2ePerUnit: 0.255,
    source: 'DEFRA 2024 (with RF)',
    assumption: 'Economy class domestic/short-haul flight including radiative forcing factor.',
    fuelOrVariant: 'Jet Fuel (Economy)',
    carbonInterfaceSupported: true,
  },
  {
    id: 'trans_flight_long',
    category: 'transportation',
    subtype: 'flight_long',
    label: 'Long-Haul Flight',
    unit: 'km',
    factorKgCo2ePerUnit: 0.195,
    source: 'DEFRA 2024 (with RF)',
    assumption: 'Economy class international long-haul flight including radiative forcing factor.',
    fuelOrVariant: 'Jet Fuel (Economy)',
    carbonInterfaceSupported: true,
  },
  {
    id: 'trans_bike_walk',
    category: 'transportation',
    subtype: 'bike_walk',
    label: 'Bicycle / Walking',
    unit: 'km',
    factorKgCo2ePerUnit: 0,
    source: 'Zero Direct Operational Emissions',
    assumption: 'Human-powered active mobility; excludes negligible food calorie increment.',
    fuelOrVariant: 'Human Powered',
  },
  {
    id: 'trans_rideshare',
    category: 'transportation',
    subtype: 'rideshare',
    label: 'Rideshare / Taxi',
    unit: 'km',
    factorKgCo2ePerUnit: 0.208,
    source: 'DEFRA 2024 Conversion Factors',
    assumption: 'Regular taxi passenger-kilometer including deadhead travel allowance.',
    fuelOrVariant: 'Petrol / Hybrid',
  },

  // Food (kg CO2e per kg of food product, or per serving via converter)
  {
    id: 'food_beef',
    category: 'food',
    subtype: 'beef',
    label: 'Beef',
    unit: 'kg',
    factorKgCo2ePerUnit: 27.0,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Global average lifecycle emissions from feed, land use, and enteric fermentation per kg retail weight.',
  },
  {
    id: 'food_lamb',
    category: 'food',
    subtype: 'lamb',
    label: 'Lamb & Mutton',
    unit: 'kg',
    factorKgCo2ePerUnit: 24.5,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Global average cradle-to-retail footprint per kg.',
  },
  {
    id: 'food_pork',
    category: 'food',
    subtype: 'pork',
    label: 'Pork',
    unit: 'kg',
    factorKgCo2ePerUnit: 7.2,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Global average cradle-to-retail footprint per kg.',
  },
  {
    id: 'food_poultry',
    category: 'food',
    subtype: 'poultry',
    label: 'Chicken & Poultry',
    unit: 'kg',
    factorKgCo2ePerUnit: 6.1,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Global average cradle-to-retail footprint per kg.',
  },
  {
    id: 'food_fish',
    category: 'food',
    subtype: 'fish',
    label: 'Fish & Seafood',
    unit: 'kg',
    factorKgCo2ePerUnit: 5.4,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Average farmed and wild-caught seafood lifecycle emissions per kg.',
  },
  {
    id: 'food_dairy',
    category: 'food',
    subtype: 'dairy',
    label: 'Cheese & Dairy',
    unit: 'kg',
    factorKgCo2ePerUnit: 13.5,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Weighted average for hard cheese and concentrated dairy products per kg.',
  },
  {
    id: 'food_eggs',
    category: 'food',
    subtype: 'eggs',
    label: 'Eggs',
    unit: 'kg',
    factorKgCo2ePerUnit: 4.5,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Approximately 16 large eggs per kg.',
  },
  {
    id: 'food_plant_protein',
    category: 'food',
    subtype: 'plant_protein',
    label: 'Tofu, Beans & Legumes',
    unit: 'kg',
    factorKgCo2ePerUnit: 1.6,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Average plant-based protein (tofu, lentils, chickpeas) cradle-to-retail.',
  },
  {
    id: 'food_grains',
    category: 'food',
    subtype: 'grains',
    label: 'Rice, Pasta & Grains',
    unit: 'kg',
    factorKgCo2ePerUnit: 2.1,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Blended grain average (wheat, oats, rice).',
  },
  {
    id: 'food_produce',
    category: 'food',
    subtype: 'produce',
    label: 'Seasonal Fruits & Vegetables',
    unit: 'kg',
    factorKgCo2ePerUnit: 0.7,
    source: 'Poore & Nemecek (2018) / OWID',
    assumption: 'Field-grown seasonal produce with minimal air freight.',
  },
  {
    id: 'food_plant_meal',
    category: 'food',
    subtype: 'plant_meal',
    label: 'Plant-Based Meal',
    unit: 'serving',
    factorKgCo2ePerUnit: 0.9,
    source: 'IPCC AR6 Diet Synthesis',
    assumption: 'Standard 400g–500g home-cooked vegan or vegetarian meal.',
  },
  {
    id: 'food_mixed_meal',
    category: 'food',
    subtype: 'mixed_meal',
    label: 'Mixed Restaurant Meal',
    unit: 'serving',
    factorKgCo2ePerUnit: 2.8,
    source: 'IPCC AR6 Diet Synthesis',
    assumption: 'Typical restaurant meal containing poultry, dairy, or moderate meat.',
  },

  // Household Energy
  {
    id: 'energy_electricity_grid',
    category: 'energy',
    subtype: 'electricity_grid',
    label: 'Grid Electricity',
    unit: 'kWh',
    factorKgCo2ePerUnit: 0.386,
    source: 'EPA eGRID 2024 National Average',
    assumption: 'Average grid electricity intensity including transmission & distribution losses.',
    carbonInterfaceSupported: true,
  },
  {
    id: 'energy_electricity_renewable',
    category: 'energy',
    subtype: 'electricity_renewable',
    label: 'Renewable Electricity Plan',
    unit: 'kWh',
    factorKgCo2ePerUnit: 0.028,
    source: 'IPCC AR6 Lifecycle Median',
    assumption: 'Utility wind/solar plan including upstream hardware lifecycle emissions.',
  },
  {
    id: 'energy_natural_gas',
    category: 'energy',
    subtype: 'natural_gas',
    label: 'Natural Gas (Heating/Cooking)',
    unit: 'kWh',
    factorKgCo2ePerUnit: 0.183,
    source: 'DEFRA / EPA 2024 Factors',
    assumption: 'Combustion emissions per kWh thermal energy (1 therm ≈ 29.3 kWh, 1 m³ ≈ 10.55 kWh).',
  },
  {
    id: 'energy_heating_oil',
    category: 'energy',
    subtype: 'heating_oil',
    label: 'Heating Oil',
    unit: 'L',
    factorKgCo2ePerUnit: 2.54,
    source: 'DEFRA 2024 Conversion Factors',
    assumption: 'Direct combustion emissions per liter of domestic burning oil.',
  },
  {
    id: 'energy_lpg',
    category: 'energy',
    subtype: 'lpg',
    label: 'LPG / Propane',
    unit: 'L',
    factorKgCo2ePerUnit: 1.56,
    source: 'EPA 2024 Emission Factors',
    assumption: 'Liquefied petroleum gas combustion per liter.',
  },
];

export function getFactorsByCategory(category: ActivityCategory): EmissionFactor[] {
  return EMISSION_FACTORS.filter((f) => f.category === category);
}

export function getFactorBySubtype(
  category: ActivityCategory,
  subtype: string,
): EmissionFactor | undefined {
  return EMISSION_FACTORS.find((f) => f.category === category && f.subtype === subtype);
}

/**
 * Converts user-entered quantities into the emission factor's base unit.
 */
export function normalizeQuantityToFactorUnit(
  quantity: number,
  inputUnit: string,
  targetUnit: string,
): number {
  const q = Number(quantity);
  if (!Number.isFinite(q) || q < 0) return 0;

  const from = inputUnit.toLowerCase().trim();
  const to = targetUnit.toLowerCase().trim();

  if (from === to) return q;

  // Distance
  if (to === 'km') {
    if (from === 'mi' || from === 'miles') return q * 1.60934;
    if (from === 'm') return q / 1000;
  }

  // Mass
  if (to === 'kg') {
    if (from === 'g') return q / 1000;
    if (from === 'lb' || from === 'lbs') return q * 0.453592;
    if (from === 'oz') return q * 0.0283495;
    if (from === 'serving') return q * 0.22; // ~220g primary ingredient equivalent
  }

  // Servings
  if (to === 'serving') {
    if (from === 'meal' || from === 'servings') return q;
    if (from === 'kg') return q / 0.45;
  }

  // Energy
  if (to === 'kwh') {
    if (from === 'mwh') return q * 1000;
    if (from === 'therm' || from === 'therms') return q * 29.3001;
    if (from === 'm3' || from === 'm³' || from === 'cubic meter') return q * 10.55;
    if (from === 'ccf') return q * 29.9;
  }

  // Volume
  if (to === 'l' || to === 'liter') {
    if (from === 'gal' || from === 'gallon' || from === 'gallons') return q * 3.78541;
    if (from === 'ml') return q / 1000;
  }

  return q;
}

export function getAllowedUnitsForFactor(factor: EmissionFactor): string[] {
  if (factor.unit === 'km') return ['km', 'mi'];
  if (factor.unit === 'kg') return ['kg', 'g', 'lb', 'serving'];
  if (factor.unit === 'serving') return ['serving'];
  if (factor.unit === 'kWh') {
    if (factor.subtype === 'natural_gas') return ['kWh', 'therm', 'm³'];
    return ['kWh', 'MWh'];
  }
  if (factor.unit === 'L') return ['L', 'gal'];
  return [factor.unit];
}

export interface LocalCalculationResult {
  co2eKg: number;
  factor: EmissionFactor;
  quantityNormalized: number;
  normalizedUnit: string;
}

export function calculateLocalEmissions(
  category: ActivityCategory,
  subtype: string,
  quantity: number,
  unit: string,
): LocalCalculationResult {
  const factor = getFactorBySubtype(category, subtype);
  if (!factor) {
    throw new Error(`Unknown emission factor for ${category}/${subtype}`);
  }
  const normalized = normalizeQuantityToFactorUnit(quantity, unit, factor.unit);
  const co2eKg = Math.round(normalized * factor.factorKgCo2ePerUnit * 100) / 100;
  return {
    co2eKg: Math.max(0, co2eKg),
    factor,
    quantityNormalized: Math.round(normalized * 1000) / 1000,
    normalizedUnit: factor.unit,
  };
}

export function formatCo2e(kg: number, decimals = 1): string {
  const safe = Number.isFinite(kg) ? kg : 0;
  return `${safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} kg CO₂e`;
}
