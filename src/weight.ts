import type { SQLiteDatabase } from "expo-sqlite";
type Db = Pick<
  SQLiteDatabase,
  "execSync" | "getFirstSync" | "getAllSync" | "runSync"
>;
export type Measurement = { id: number; day: string; kg: number };
export const periods = [
  "sevenDays",
  "oneMonth",
  "threeMonths",
  "allTime",
] as const;
export type Period = (typeof periods)[number];
const ms = 86400000;
export function isDate(day: string) {
  const time = Date.parse(day);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(time) &&
    new Date(time).toISOString().slice(0, 10) === day
  );
}
export function startOf(today: string, period: Period) {
  if (period === "allTime") return "";
  const d = new Date(today);
  if (period === "sevenDays") d.setUTCDate(d.getUTCDate() - 6);
  else {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - (period === "oneMonth" ? 1 : 3));
    const last = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
    ).getUTCDate();
    d.setUTCDate(Math.min(day, last) + 1);
  }
  return d.toISOString().slice(0, 10);
}
export function series(rows: Measurement[], today: string, period: Period) {
  const start = startOf(today, period);
  const points = rows.filter((r) => r.day >= start && r.day <= today);
  if (!points.length) return null;
  const first = points[0],
    last = points[points.length - 1];
  const x = points.map((p) => (Date.parse(p.day) - Date.parse(first.day)) / ms);
  const mean = x.reduce((s, n) => s + n, 0) / points.length;
  const variance = x.reduce((s, n) => s + (n - mean) ** 2, 0);
  const slope = variance
    ? points.reduce((s, p, i) => s + (x[i] - mean) * (p.kg - first.kg), 0) /
      variance
    : null;
  const min = Math.min(...points.map((p) => p.kg)),
    max = Math.max(...points.map((p) => p.kg));
  const span = x[x.length - 1];
  return {
    points,
    delta: span ? last.kg - first.kg : null,
    weekly: slope === null ? null : slope * 7,
    min,
    max,
    locations: points.map((p, i) => ({
      x: span ? x[i] / span : 0.5,
      y: max === min ? 0.5 : (p.kg - min) / (max - min),
    })),
  };
}
export function goalProgress(
  start: number,
  current: number,
  target: number,
  gaining = false,
) {
  if (gaining && current >= target) return 100;
  if (gaining && start >= target) return null;
  if (start === target) return null;
  return Math.min(
    100,
    Math.max(
      0,
      Math.floor(((current - start) / (target - start)) * 100 + 1e-9),
    ),
  );
}
export function weightLog(db: Db) {
  const latest = () =>
    db.getFirstSync<{ kg: number }>(
      "SELECT kg FROM weight_entry ORDER BY measured_at DESC,id DESC LIMIT 1",
    )?.kg ??
    db.getFirstSync<{ kg: number }>(
      "SELECT current_kg kg FROM user_profile WHERE id=1",
    )?.kg;
  function write(change: () => void) {
    db.execSync("BEGIN IMMEDIATE");
    try {
      const previous = latest();
      change();
      if (previous !== latest())
        db.runSync("UPDATE nutrition_targets SET stale=1 WHERE id=1");
      db.execSync("COMMIT");
    } catch (e) {
      db.execSync("ROLLBACK");
      throw e;
    }
  }
  return {
    all: () =>
      db.getAllSync<Measurement>(
        "SELECT id,measured_at day,kg FROM weight_entry ORDER BY measured_at,id",
      ),
    save(day: string, kg: number, today: string, id?: number) {
      if (
        !isDate(day) ||
        day > today ||
        !Number.isFinite(kg) ||
        kg <= 0 ||
        kg > 1000
      )
        throw Error("Invalid weight entry");
      write(() => {
        if (
          db.getFirstSync(
            "SELECT id FROM weight_entry WHERE measured_at=? AND id<>?",
            day,
            id ?? -1,
          )
        )
          throw Error("Duplicate day");
        if (id === undefined)
          db.runSync(
            "INSERT INTO weight_entry(measured_at,kg) VALUES(?,?)",
            day,
            kg,
          );
        else if (
          !db.runSync(
            "UPDATE weight_entry SET measured_at=?,kg=? WHERE id=?",
            day,
            kg,
            id,
          ).changes
        )
          throw Error("Missing weight entry");
      });
    },
    remove(id: number) {
      write(() => {
        if (!db.runSync("DELETE FROM weight_entry WHERE id=?", id).changes)
          throw Error("Missing weight entry");
      });
    },
  };
}
