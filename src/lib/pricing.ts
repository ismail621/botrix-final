import type { Material3D, MaterialLaser, PricingSettings } from '../types';

export interface Quote3DInput {
  volumeCm3: number;
  dimensionsMm: { x: number; y: number; z: number };
  material: Material3D;
  infillPercent: number; // 10 - 100
  layerHeight: 0.12 | 0.2 | 0.28;
  supports: boolean;
  quantity: number;
  settings: PricingSettings;
}

export interface Quote3DResult {
  weightGramsPerUnit: number;
  printTimeMinutesPerUnit: number;
  materialCostPerUnit: number;
  machineCostPerUnit: number;
  supportCostPerUnit: number;
  unitPrice: number;
  discountPercent: number;
  totalPrice: number;
  fitsPrinter: boolean;
  effectiveVolumeCm3: number;
}

export function calculate3DQuote(input: Quote3DInput): Quote3DResult {
  const {
    volumeCm3,
    dimensionsMm,
    material,
    infillPercent,
    layerHeight,
    supports,
    quantity,
    settings,
  } = input;

  const clampedInfill = Math.min(100, Math.max(10, infillPercent)) / 100;
  // Realistic shell + top/bottom + infill fraction: even at 10% infill, walls consume ~28% of volume
  const shellRatio = Math.min(0.6, Math.max(0.15, settings.infillBaseShellRatio));
  const fillFraction = Math.min(1, shellRatio + (1 - shellRatio) * clampedInfill);
  const supportMultiplier = supports ? 1.12 : 1.0;

  const effectiveVolumeCm3 = Math.max(0.5, volumeCm3 * fillFraction * supportMultiplier);
  const weightGramsPerUnit = effectiveVolumeCm3 * material.densityGCm3;

  const layerMult =
    layerHeight === 0.12
      ? settings.layer012Multiplier
      : layerHeight === 0.28
        ? settings.layer028Multiplier
        : settings.layer020Multiplier;

  const baseHours = weightGramsPerUnit / Math.max(3, settings.gramsPerHourSpeed);
  const printTimeMinutesPerUnit = Math.max(18, baseHours * 60 * layerMult);

  const materialCostPerUnit = weightGramsPerUnit * material.pricePerGram;
  const machineCostPerUnit = (printTimeMinutesPerUnit / 60) * settings.machineCostPerHour;
  const supportCostPerUnit = supports
    ? (materialCostPerUnit + machineCostPerUnit) * (settings.supportFeePercent / 100)
    : 0;

  const rawUnitPrice =
    settings.setupFee3D + materialCostPerUnit + machineCostPerUnit + supportCostPerUnit;
  const unitPrice = Math.max(settings.minOrder3D, Math.round(rawUnitPrice * 100) / 100);

  const qty = Math.max(1, Math.floor(quantity));
  let discountPercent = 0;
  if (qty >= 10) discountPercent = settings.bulkDiscount10Percent;
  else if (qty >= 5) discountPercent = settings.bulkDiscount5Percent;

  const totalPrice = Math.round(unitPrice * qty * (1 - discountPercent / 100));

  const sortedDims = [dimensionsMm.x, dimensionsMm.y, dimensionsMm.z].sort((a, b) => a - b);
  const sortedBed = [
    settings.printerMaxXMm,
    settings.printerMaxYMm,
    settings.printerMaxZMm,
  ].sort((a, b) => a - b);
  const fitsPrinter =
    sortedDims[0] <= sortedBed[0] &&
    sortedDims[1] <= sortedBed[1] &&
    sortedDims[2] <= sortedBed[2];

  return {
    weightGramsPerUnit: Math.round(weightGramsPerUnit * 10) / 10,
    printTimeMinutesPerUnit: Math.round(printTimeMinutesPerUnit),
    materialCostPerUnit: Math.round(materialCostPerUnit * 100) / 100,
    machineCostPerUnit: Math.round(machineCostPerUnit * 100) / 100,
    supportCostPerUnit: Math.round(supportCostPerUnit * 100) / 100,
    unitPrice,
    discountPercent,
    totalPrice,
    fitsPrinter,
    effectiveVolumeCm3: Math.round(effectiveVolumeCm3 * 10) / 10,
  };
}

export interface QuoteLaserInput {
  dimensionsMm: { width: number; height: number };
  cutLengthMm: number;
  material: MaterialLaser;
  operation: 'cut' | 'engrave' | 'both';
  engraveAreaPercent: number; // 0 - 100
  includeMaterialSheet: boolean;
  quantity: number;
  settings: PricingSettings;
}

export interface QuoteLaserResult {
  cutTimeMinutes: number;
  engraveTimeMinutes: number;
  totalTimeMinutes: number;
  areaCm2: number;
  cuttingCost: number;
  engravingCost: number;
  materialCost: number;
  unitPrice: number;
  discountPercent: number;
  totalPrice: number;
  fitsBed: boolean;
}

export function calculateLaserQuote(input: QuoteLaserInput): QuoteLaserResult {
  const {
    dimensionsMm,
    cutLengthMm,
    material,
    operation,
    engraveAreaPercent,
    includeMaterialSheet,
    quantity,
    settings,
  } = input;

  const areaCm2 = Math.max(1, (dimensionsMm.width * dimensionsMm.height) / 100);
  const engraveAreaCm2 =
    operation === 'cut' ? 0 : areaCm2 * (Math.min(100, Math.max(5, engraveAreaPercent)) / 100);

  const cutLengthEff = operation === 'engrave' ? 0 : Math.max(10, cutLengthMm);
  const cutTimeMinutes = cutLengthEff / Math.max(50, material.cutSpeedMmPerMin);
  // Rough laser raster engraving time: ~12 cm² per minute
  const engraveTimeMinutes = engraveAreaCm2 / 12;
  const totalTimeMinutes = Math.max(1, cutTimeMinutes + engraveTimeMinutes);

  const cuttingCost = cutTimeMinutes * material.pricePerMinute;
  const engravingCost = engraveAreaCm2 * material.engravePricePerCm2;
  const materialCost = includeMaterialSheet ? areaCm2 * material.materialCostPerCm2 : 0;

  const rawUnitPrice = settings.setupFeeLaser + cuttingCost + engravingCost + materialCost;
  const unitPrice = Math.max(settings.minOrderLaser, Math.round(rawUnitPrice * 100) / 100);

  const qty = Math.max(1, Math.floor(quantity));
  let discountPercent = 0;
  if (qty >= 10) discountPercent = settings.bulkDiscount10Percent;
  else if (qty >= 5) discountPercent = settings.bulkDiscount5Percent;

  const totalPrice = Math.round(unitPrice * qty * (1 - discountPercent / 100));

  const fitsBed =
    (dimensionsMm.width <= settings.laserMaxXMm && dimensionsMm.height <= settings.laserMaxYMm) ||
    (dimensionsMm.width <= settings.laserMaxYMm && dimensionsMm.height <= settings.laserMaxXMm);

  return {
    cutTimeMinutes: Math.round(cutTimeMinutes * 10) / 10,
    engraveTimeMinutes: Math.round(engraveTimeMinutes * 10) / 10,
    totalTimeMinutes: Math.round(totalTimeMinutes * 10) / 10,
    areaCm2: Math.round(areaCm2 * 10) / 10,
    cuttingCost: Math.round(cuttingCost * 100) / 100,
    engravingCost: Math.round(engravingCost * 100) / 100,
    materialCost: Math.round(materialCost * 100) / 100,
    unitPrice,
    discountPercent,
    totalPrice,
    fitsBed,
  };
}
