export const goals = ["gain", "muscle", "regular"] as const;
export const activities = ["low", "medium", "high"] as const;
export const modes = ["silent", "calm", "coach", "rage"] as const;
export type Profile = {
  nickname: string;
  age: number;
  height: number | null;
  weight: number | null;
  target: number | null;
  activity: (typeof activities)[number] | null;
  goal: (typeof goals)[number];
  meals: number | null;
  units: "metric" | "imperial";
  mode: (typeof modes)[number];
  rough: boolean;
};
export type Draft = Omit<
  Profile,
  "age" | "height" | "weight" | "target" | "meals"
> &
  Record<"age" | "height" | "weight" | "target" | "meals", string>;
export function display(value: number | null, factor: number) {
  return value === null ? "" : String(Number((value / factor).toFixed(3)));
}
export function factors(units: Profile["units"]) {
  return units === "metric"
    ? { height: 1, weight: 1 }
    : { height: 2.54, weight: 0.45359237 };
}
export function draft(p: Profile | null): Draft {
  if (!p)
    return {
      nickname: "",
      age: "",
      height: "",
      weight: "",
      target: "",
      activity: null,
      goal: "gain",
      meals: "",
      units: "metric",
      mode: "silent",
      rough: false,
    };
  const f = factors(p.units);
  return {
    ...p,
    age: String(p.age),
    height: display(p.height, f.height),
    weight: display(p.weight, f.weight),
    target: display(p.target, f.weight),
    meals: String(p.meals ?? ""),
  };
}
function parse(raw: string) {
  const text = raw.trim().replace(",", ".");
  return !text ? null : /^\d+(\.\d{1,3})?$/.test(text) ? Number(text) : NaN;
}
export function validate(d: Draft, original?: Profile | null) {
  const age = parse(d.age);
  if (age === null || !Number.isInteger(age) || age < 18 || age > 120)
    return { error: "ageError" } as const;
  const f = factors(d.units);
  function convert(key: "weight" | "height" | "target") {
    const factor = key === "height" ? f.height : f.weight;
    const n = parse(d[key]);
    if (n === null) return null;
    if (
      original &&
      original[key] !== null &&
      n === Number(display(original[key], factor))
    )
      return original[key];
    return n * factor;
  }
  const height = convert("height"),
    weight = convert("weight"),
    target = convert("target");
  if (height !== null && !(height > 0 && height <= 300))
    return { error: "heightError" } as const;
  if ([weight, target].some((v) => v !== null && !(v > 0 && v <= 1000)))
    return { error: "weightError" } as const;
  if (
    weight !== null &&
    target !== null &&
    d.goal !== "regular" &&
    target <= weight &&
    !(
      original?.goal !== "regular" &&
      original?.target === target &&
      original.weight === weight
    )
  )
    return { error: "targetError" } as const;
  const meals = parse(d.meals);
  if (meals !== null && (!Number.isInteger(meals) || meals < 1 || meals > 24))
    return { error: "mealError" } as const;
  const profile: Profile = {
    ...d,
    nickname: d.nickname.trim(),
    age,
    height,
    weight,
    target,
    meals,
    rough: d.mode === "rage" && d.rough,
  };
  return { profile };
}
