/**
 * Secondary Water Usage Suitability Classifier
 * Evaluates a water sample across 4 practical engineering usage tiers:
 *  1. Drinking Water (BIS IS 10500:2012)
 *  2. Domestic Utility (Bathing, Laundry & Household Cleaning)
 *  3. Agricultural Irrigation (FAO / BIS IS 11624 Salinity Guidelines)
 *  4. Industrial Cooling & Construction
 */

export function evaluateWaterSuitability(sample = {}) {
  const ph = Number(sample.ph ?? 7.0);
  const turbidity = Number(sample.turbidity ?? 0);
  const tds = Number(sample.totalDissolvedSolids ?? sample.tds ?? 0);
  const ec = Number(sample.conductivity ?? sample.ec ?? tds * 2.0);

  // 1. Drinking Water (BIS IS 10500:2012)
  let drinking;
  if (ph >= 6.5 && ph <= 8.5 && turbidity <= 1.0 && tds <= 500) {
    drinking = {
      status: "Suitable",
      level: "safe",
      reason: "Meets BIS IS 10500:2012 acceptable limits for safe drinking."
    };
  } else if (ph >= 6.5 && ph <= 8.5 && turbidity <= 5.0 && tds <= 2000) {
    drinking = {
      status: "Conditional",
      level: "caution",
      reason: "Within BIS permissible bounds; filtration or RO recommended before drinking."
    };
  } else {
    const breaches = [];
    if (ph < 6.5 || ph > 8.5) breaches.push(`pH (${ph.toFixed(2)})`);
    if (turbidity > 5.0) breaches.push(`Turbidity (${turbidity.toFixed(1)} NTU)`);
    if (tds > 2000) breaches.push(`TDS (${Math.round(tds)} mg/L)`);
    drinking = {
      status: "Unsuitable",
      level: "unsafe",
      reason: `Unsafe for direct drinking (${breaches.join(", ")} out of BIS limits).`
    };
  }

  // 2. Domestic Utility (Bathing, Laundry & Cleaning)
  let domestic;
  if (ph >= 6.0 && ph <= 9.0 && turbidity <= 10.0 && tds <= 1000) {
    domestic = {
      status: "Suitable",
      level: "safe",
      reason: "Safe for bathing, laundry, and household cleaning."
    };
  } else if (ph >= 5.5 && ph <= 9.5 && turbidity <= 25.0 && tds <= 1500) {
    domestic = {
      status: "Conditional",
      level: "caution",
      reason: "Usable for flushing/washing; moderate hardness or cloudiness present."
    };
  } else {
    domestic = {
      status: "Unsuitable",
      level: "unsafe",
      reason: "Corrosive pH, high turbidity, or excessive salt content for domestic fixtures."
    };
  }

  // 3. Agricultural Irrigation (FAO / BIS IS 11624)
  let irrigation;
  if (ph >= 6.0 && ph <= 8.5 && tds <= 500 && ec <= 1000) {
    irrigation = {
      status: "Suitable",
      level: "safe",
      reason: "Low salinity hazard (EC ≤ 1000 µS/cm); safe for all crops and gardening."
    };
  } else if (ph >= 5.5 && ph <= 8.5 && tds <= 2000 && ec <= 3000) {
    irrigation = {
      status: "Conditional",
      level: "caution",
      reason: "Moderate salinity (TDS ≤ 2000 mg/L); suitable for salt-tolerant crops."
    };
  } else {
    irrigation = {
      status: "Unsuitable",
      level: "unsafe",
      reason: "Severe salinity or extreme pH hazard; risks soil and root damage."
    };
  }

  // 4. Industrial Cooling & Construction
  let industrial;
  if (ph >= 6.0 && ph <= 9.0 && turbidity <= 25.0 && tds <= 2000) {
    industrial = {
      status: "Suitable",
      level: "safe",
      reason: "Acceptable for cooling towers, concrete curing, and industrial washdown."
    };
  } else if (ph >= 5.5 && ph <= 9.5 && turbidity <= 50.0 && tds <= 3000) {
    industrial = {
      status: "Conditional",
      level: "caution",
      reason: "Usable after sediment pre-filtration or scale inhibitor dosing."
    };
  } else {
    industrial = {
      status: "Unsuitable",
      level: "unsafe",
      reason: "High scaling/corrosion potential; requires effluent pre-treatment."
    };
  }

  const categories = [
    { id: "drinking", label: "Drinking Water", standard: "BIS IS 10500:2012", ...drinking },
    { id: "domestic", label: "Domestic Utility", standard: "Bathing & Cleaning", ...domestic },
    { id: "irrigation", label: "Agricultural Irrigation", standard: "FAO / IS 11624", ...irrigation },
    { id: "industrial", label: "Industrial & Construction", standard: "Cooling / Process", ...industrial }
  ];

  // Primary recommended best use summary
  const bestSuitability =
    drinking.status === "Suitable"
      ? "Safe for Drinking"
      : domestic.status === "Suitable"
      ? "Domestic Utility / Irrigation"
      : irrigation.status !== "Unsuitable"
      ? "Irrigation (Restricted)"
      : industrial.status !== "Unsuitable"
      ? "Industrial Process Only"
      : "Treatment Required";

  return { categories, bestSuitability };
}
