import type { Profile } from "./profile/model";
export type Equation = "male" | "female";
export type Inputs = Pick<
  Profile,
  "age" | "weight" | "height" | "activity" | "goal"
>;
export type Plan = {
  equation: Equation | null;
  manual: boolean;
  kcal: number;
  proteinPct: number;
  fatPct: number;
  protein: number;
  fat: number;
  carbs: number;
};
// Health Canada DRI EER: constant, age (years), height (cm), weight (kg).
// The age-18 constants include 20 kcal for growth. See docs/NUTRITION.md.
const coefficients = {
  adult: {
    male: {
      low: [753.07, -10.83, 6.5, 14.1],
      medium: [581.47, -10.83, 8.3, 14.94],
      high: [1004.82, -10.83, 6.52, 15.91],
    },
    female: {
      low: [584.9, -7.01, 5.72, 11.71],
      medium: [575.77, -7.01, 6.6, 12.14],
      high: [710.25, -7.01, 6.54, 12.34],
    },
  },
  young: {
    male: {
      low: [-427.51, 3.68, 13.01, 13.15],
      medium: [39.12, 3.68, 8.62, 20.28],
      high: [-368.19, 3.68, 12.66, 20.46],
    },
    female: {
      low: [75.59, -22.25, 8.43, 17.07],
      medium: [-277.54, -22.25, 12.77, 14.73],
      high: [-169.55, -22.25, 11.74, 18.34],
    },
  },
} as const;
export function estimate(
  { age, height, weight, activity, goal }: Inputs,
  eq: Equation | null,
) {
  if (!eq || !activity || height === null || weight === null)
    return { error: "needInputs" } as const;
  if (
    !Number.isInteger(age) ||
    age < 18 ||
    age > 100 ||
    !Number.isFinite(height) ||
    height < 120 ||
    height > 230 ||
    !Number.isFinite(weight) ||
    weight < 35 ||
    weight > 220
  )
    return { error: "outside" } as const;
  const [base, a, h, w] =
    coefficients[age === 18 ? "young" : "adult"][eq][activity];
  const maintenance = Math.round(base + a * age + h * height + w * weight);
  const surplus = goal === "regular" ? 0 : 300;
  return { maintenance, surplus, kcal: maintenance + surplus };
}
export function calculate(
  input: Inputs,
  equation: Equation | null,
  manualKcal: number | null,
  proteinPct = 20,
  fatPct = 30,
) {
  const estimateResult = estimate(input, equation);
  const manual = manualKcal !== null;
  if (!Number.isInteger(input.age) || input.age < 18)
    return { error: "outside" } as const;
  if (!manual && estimateResult.error)
    return { error: estimateResult.error } as const;
  const kcal = manualKcal ?? estimateResult.kcal;
  if (!kcal || !Number.isInteger(kcal) || kcal < 1500 || kcal > 4500)
    return { error: "energyError" } as const;
  const base = estimateResult.maintenance;
  if (manual && base !== undefined && (kcal < base || kcal > base + 500))
    return { error: "surplusError" } as const;
  const carbsPct = 100 - proteinPct - fatPct;
  if (
    !Number.isInteger(proteinPct) ||
    !Number.isInteger(fatPct) ||
    proteinPct < 10 ||
    proteinPct > 30 ||
    fatPct < 25 ||
    fatPct > 35 ||
    carbsPct < 45 ||
    carbsPct > 65
  )
    return { error: "macroError" } as const;
  const plan: Plan = {
    manual,
    equation,
    kcal,
    proteinPct,
    fatPct,
    protein: Math.round((kcal * proteinPct) / 400),
    fat: Math.round((kcal * fatPct) / 900),
    carbs: Math.round((kcal * carbsPct) / 400),
  };
  return { plan };
}
