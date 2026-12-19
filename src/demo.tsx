import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { useSQLiteContext } from "expo-sqlite";
import { storage } from "./db/storage";
import { Alert, AppState } from "react-native";
import { useTranslation } from "react-i18next";
export const meals = [
  { key: "toast", time: "08:30", icon: "🥪", kcal: 560, p: 26, f: 20, c: 69 },
  { key: "pasta", time: "13:00", icon: "🍝", kcal: 840, p: 40, f: 32, c: 98 },
  { key: "shake", time: "16:30", icon: "🥤", kcal: 480, p: 20, f: 16, c: 64 },
  { key: "burger", time: "19:30", icon: "🍔", kcal: 920, p: 44, f: 32, c: 114 },
] as const;
function useSession(day: string) {
  const repo = storage(useSQLiteContext());
  const { t } = useTranslation();
  const [eaten, set] = useState<number[]>(() => {
    const keys = repo.demo(day);
    return keys
      ? meals.flatMap((m, i) => (keys.includes(m.key) ? [i] : []))
      : [0, 1];
  });
  const latest = useRef(eaten);
  function toggle(i: number) {
    const prev = latest.current;
    const next = prev.includes(i) ? prev.filter((n) => n !== i) : [...prev, i];
    try {
      repo.saveDemo(
        day,
        next.map((n) => meals[n].key),
      );
      latest.current = next;
      set(next);
    } catch {
      Alert.alert(t("saveError"));
    }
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
  const [day, setDay] = useState(() => new Date().toDateString());
  useEffect(() => {
    function refresh() {
      setDay(new Date().toDateString());
    }
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timer = setTimeout(refresh, midnight.getTime() - Date.now() + 100);
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [day]);
  return (
    <DailySession key={day} day={day}>
      {children}
    </DailySession>
  );
}
function DailySession({ day, children }: { day: string; children: ReactNode }) {
  return <Demo.Provider value={useSession(day)}>{children}</Demo.Provider>;
}
export function useDemo() {
  const session = useContext(Demo);
  if (!session) throw Error("Missing DemoProvider");
  return session;
}
export const goal = 2800;
export const weights = [65.4, 65.8, 65.6, 66, 66.1, 65.9, 66.3];
