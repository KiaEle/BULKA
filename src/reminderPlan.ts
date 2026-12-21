export const slots = [
  "breakfast",
  "snack",
  "lunch",
  "snack",
  "dinner",
  "snack",
  "logWeight",
] as const;
export type Settings = {
  enabled: boolean;
  smart?: boolean;
  days: number[];
  times: string[];
  from: string;
  until: string;
};
export function defaults(meals = 3): Settings {
  return {
    enabled: false,
    days: [2, 3, 4, 5, 6, 7, 1],
    times: [
      "08:00",
      meals >= 4 ? "11:00" : "",
      meals >= 3 ? "13:00" : "",
      meals >= 5 ? "16:00" : "",
      meals >= 2 ? "19:00" : "",
      meals >= 6 ? "21:00" : "",
      "",
    ],
    from: "22:00",
    until: "07:00",
  };
}
export function quiet(time: string, from: string, until: string) {
  return from <= until
    ? time >= from && time < until
    : time >= from || time < until;
}
function hasShape(s: Settings) {
  return (
    s != null &&
    typeof s.enabled === "boolean" &&
    (s.smart === undefined || typeof s.smart === "boolean") &&
    typeof s.from === "string" &&
    typeof s.until === "string" &&
    Array.isArray(s.times) &&
    s.times.length === slots.length &&
    s.times.every((t) => typeof t === "string") &&
    Array.isArray(s.days) &&
    s.days.every((n) => Number.isInteger(n) && n >= 1 && n <= 7) &&
    new Set(s.days).size === s.days.length
  );
}
export function decodeSettings(value: string): Settings | null {
  try {
    const s: Settings = JSON.parse(value);
    if (!hasShape(s)) return null;
    plan(s);
    return s;
  } catch {
    return null;
  }
}
export function plan(s: Settings) {
  if (!hasShape(s)) throw Error("invalid");
  if (!s.enabled) return [];
  const times = s.times.filter(Boolean);
  if (
    !s.days.length ||
    !times.length ||
    times.length !== new Set(times).size ||
    [s.from, s.until, ...times].some(
      (t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t),
    )
  )
    throw Error("invalid");
  const result = s.days.flatMap((weekday) =>
    s.times.flatMap((time, index) => {
      if (!time || quiet(time, s.from, s.until)) return [];
      const [hour, minute] = time.split(":").map(Number);
      return [{ weekday, hour, minute, index, slot: slots[index] }];
    }),
  );
  if (!result.length) throw Error("quiet");
  return result;
}

type Slot = ReturnType<typeof plan>[number];
type Dish = {
  day: string;
  meal: string;
  dish: string;
  time: string;
  entry_id: number | null;
  skipped: number;
};
export type Reminder = Slot & { at?: number; dish?: string };
export function upcoming(
  items: Slot[],
  now: Date,
  logged: { meal: string; entryId: number }[],
  dishes: Dish[],
): Reminder[] {
  const result: Reminder[] = items.filter((i) => i.slot === "logWeight");
  const meals = items
    .filter((i) => i.slot !== "logWeight")
    .sort((a, b) => a.hour - b.hour || a.minute - b.minute);
  if (!meals.length) return result;
  for (let n = 0; n < 56 && result.length < 56; n++) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + n,
      12,
    );
    const day = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    const rows = meals.filter((i) => i.weekday === date.getDay() + 1);
    const planned = dishes.filter((p) => p.day === day);
    const assigned = new Map<Slot, Dish[]>();
    for (const p of planned) {
      const [h, m] = p.time.split(":").map(Number);
      const distance = (i: Slot) => Math.abs((i.hour - h) * 60 + i.minute - m);
      const nearest = rows
        .filter((i) => i.slot === p.meal)
        .sort((a, b) => distance(a) - distance(b))[0];
      if (nearest) assigned.set(nearest, [...(assigned.get(nearest) ?? []), p]);
    }
    const done = new Set<Slot>();
    for (const row of rows) {
      const group = assigned.get(row);
      if (
        group &&
        (group.some((p) => p.entry_id !== null) ||
          group.every((p) => p.skipped))
      )
        done.add(row);
    }
    if (n === 0) {
      for (const meal of new Set(
        logged
          .filter((e) => !planned.some((p) => p.entry_id === e.entryId))
          .map((e) => e.meal),
      )) {
        const choices = rows.filter((i) => i.slot === meal && !done.has(i));
        // Manual snack entries share a single meal group. Do not suppress all snacks.
        const first = choices[0];
        if (first) done.add(first);
      }
    }
    for (const i of rows) {
      if (done.has(i)) continue;
      const when = new Date(date);
      when.setHours(i.hour, i.minute, 0, 0);
      if (when <= now || when.getHours() !== i.hour) continue;
      const dish = assigned.get(i)?.find((p) => !p.skipped)?.dish;
      result.push({ ...i, at: when.getTime(), dish });
      if (result.length >= 56) break;
    }
  }
  return result;
}
