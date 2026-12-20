import type { Profile } from "./profile/model";
import type ru from "./i18n/motivation.ru.json";
export type Tone = Pick<Profile, "mode" | "rough">;
export type Scenario = keyof typeof ru.calm;
export function scenario(
  balance: number | null,
  count: number,
  day: string,
  now: Date,
  next?: { day: string; time: string } | null,
): Scenario {
  if (balance !== null && balance <= 0) return "complete";
  if (next?.day === day) {
    const [h, m] = next.time.split(":").map(Number);
    const minutes = (h - now.getHours()) * 60 + m - now.getMinutes();
    if (minutes >= 0 && minutes <= 30) return "soon";
  }
  if (now.getHours() >= 20) return "evening";
  return count ? "logged" : "start";
}
export function phrases(
  lib: typeof ru,
  { mode, rough }: Tone,
  event: Scenario,
): string[] {
  if (mode === "silent") return [];
  return lib[mode === "rage" && rough ? "rough" : mode][event];
}
export function draw(size: number, previous?: number) {
  if (size <= 1) return 0;
  if (previous === undefined) return Math.floor(Math.random() * size);
  const i = Math.floor(Math.random() * (size - 1));
  return i >= previous ? i + 1 : i;
}
