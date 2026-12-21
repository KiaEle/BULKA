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
export function plan(s: Settings) {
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
