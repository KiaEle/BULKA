import { createContext, useContext, useState, type ReactNode } from "react";
export const meals = [
  { key: "toast", time: "08:30", icon: "🥪", kcal: 560, p: 26, f: 20, c: 69 },
  { key: "pasta", time: "13:00", icon: "🍝", kcal: 840, p: 40, f: 32, c: 98 },
  { key: "shake", time: "16:30", icon: "🥤", kcal: 480, p: 20, f: 16, c: 64 },
  { key: "burger", time: "19:30", icon: "🍔", kcal: 920, p: 44, f: 32, c: 114 },
] as const;
function useSession() {
  const [eaten, set] = useState<number[]>([0, 1]);
  function toggle(i: number) {
    set((prev) =>
      prev.includes(i) ? prev.filter((n) => n !== i) : [...prev, i],
    );
  }
  const totals = { kcal: 0, p: 0, f: 0, c: 0 };
  for (const i of eaten)
    for (const k of Object.keys(totals) as (keyof typeof totals)[])
      totals[k] += meals[i][k];
  return {
    eaten,
    toggle,
    totals,
    next: meals.find((_, i) => !eaten.includes(i)),
  };
}
const Demo = createContext<ReturnType<typeof useSession> | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  return <Demo.Provider value={useSession()}>{children}</Demo.Provider>;
}
export function useDemo() {
  const session = useContext(Demo);
  if (!session) throw Error("Missing DemoProvider");
  return session;
}
export const goal = 2800;
export const weights = [65.4, 65.8, 65.6, 66, 66.1, 65.9, 66.3];
