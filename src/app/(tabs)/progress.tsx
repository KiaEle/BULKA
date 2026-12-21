import { useState } from "react";
import { Alert, Pressable, View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { EmptyState, Disclosure, Page, s } from "../../dashboard";
import { Button, Label } from "../../ui";
import { Chip, Field, useDiaryLabels } from "../../diaryUI";
import { useToday } from "../../useToday";
import { useProfile } from "../../profile/context";
import { display, factors } from "../../profile/model";
import { colors, space } from "../../theme";
import { decimal, shift, barWidth } from "../../db/diary";
import {
  weightLog,
  series,
  periods,
  goalProgress,
  isDate,
  type Period,
  type Measurement,
} from "../../weight";

export default function Progress() {
  const { profile, reload } = useProfile();
  const router = useRouter();
  const { t, date, fmt } = useDiaryLabels();
  const today = useToday();
  const log = weightLog(useSQLiteContext());
  const [period, choose] = useState<Period>("oneMonth");
  const [picked, pick] = useState<number | null>(null);
  const [limit, more] = useState(15);
  const [edit, setEdit] = useState<{
    row?: Measurement;
    day: string;
    value: string;
  } | null>(null);
  const [width, measure] = useState(0);
  if (!profile) return null;
  const rows = log.all();
  const last = rows.at(-1);
  const unit = t(profile.units === "metric" ? "kg" : "lb");
  const factor = factors(profile.units).weight;
  const weight = (kg: number) => fmt(kg / factor) + " " + unit;
  const signed = (kg: number) =>
    (kg >= 0.005 * factor ? "+" : "") +
    weight(Math.abs(kg) < 0.005 * factor ? 0 : kg);
  const begin = (row?: Measurement) =>
    setEdit({
      row,
      day: row?.day ?? today,
      value: display(row?.kg ?? profile.weight, factor),
    });
  function write(fn: () => void) {
    try {
      fn();
      reload();
      setEdit(null);
      pick(null);
    } catch {
      Alert.alert(t("saveError"));
    }
  }
  if (edit) {
    const { day, row, value } = edit;
    function save() {
      if (!isDate(day) || day > today) return Alert.alert(t("badWeightDate"));
      if (rows.some((r) => r.day === day && r.id !== row?.id))
        return Alert.alert(t("sameWeightDate"));
      const kg =
        row && value === display(row.kg, factor)
          ? row.kg
          : decimal(value) * factor;
      if (!(kg > 0 && kg <= 1000)) return Alert.alert(t("weightError"));
      write(() => log.save(day, kg, today, row?.id));
    }
    return (
      <Page key="form" title={t(row ? "editWeight" : "logWeight")} demo={false}>
        <Field
          title={t("weightDay")}
          value={day}
          change={(day) => setEdit({ ...edit, day })}
        />
        <View style={[s.row, s.wrap]}>
          {isDate(day) && (
            <Chip
              title="‹"
              label={t("previousDay")}
              onPress={() => setEdit({ ...edit, day: shift(day, -1) })}
            />
          )}
          <Chip
            title={t("today")}
            selected={day === today}
            onPress={() => setEdit({ ...edit, day: today })}
          />
          {isDate(day) && day < today && (
            <Chip
              title="›"
              label={t("followingDay")}
              onPress={() => setEdit({ ...edit, day: shift(day, 1) })}
            />
          )}
        </View>
        <Field
          title={t("weight") + " · " + unit}
          value={value}
          numeric
          change={(value) => setEdit({ ...edit, value })}
        />
        <Label variant="caption">{t("weightUnitsHint")}</Label>
        <Button title={t("saveWeight")} onPress={save} />
        <Button
          variant="text"
          title={t("cancel")}
          selected={false}
          onPress={() => setEdit(null)}
        />
        {row && (
          <Chip
            title={t("deleteEntry")}
            onPress={() =>
              Alert.alert(
                t("removeWeight"),
                date(row.day) + " · " + weight(row.kg),
                [
                  { text: t("cancel"), style: "cancel" },
                  {
                    text: t("deleteEntry"),
                    style: "destructive",
                    onPress: () => write(() => log.remove(row.id)),
                  },
                ],
              )
            }
          />
        )}
      </Page>
    );
  }
  const data = series(rows, today, period);
  const found = data?.points.findIndex((p) => p.id === picked) ?? -1;
  const index = found < 0 ? (data?.points.length ?? 1) - 1 : found;
  const point = data?.points[index];
  const current = profile.weight,
    target = profile.target;
  const pct =
    last && target !== null
      ? goalProgress(rows[0].kg, last.kg, target, profile.goal !== "regular")
      : null;
  const todayEntry = last?.day === today ? last : undefined;
  return (
    <Page key="history" title={t("progress")} demo={false}>
      <View style={s.hero}>
        <Label variant="label" style={s.ink}>
          {last
            ? date(last.day)
            : current === null
              ? t("weight")
              : t("fromProfile")}
        </Label>
        <Label variant={current === null ? "heading" : "stat"} style={s.ink}>
          {current === null ? t("noWeight") : weight(current)}
        </Label>
        {target !== null && (
          <Label style={s.ink}>
            {t("target")} · {weight(target)}
            {pct !== null ? " · " + pct + "%" : ""}
          </Label>
        )}
        {pct !== null && (
          <>
            <View style={[s.track, { backgroundColor: colors.limeTrack }]}>
              <View
                style={[
                  s.fill,
                  { width: barWidth(pct, 100), backgroundColor: colors.ink },
                ]}
              />
            </View>
            <Label variant="caption" style={s.ink}>
              {t("firstWeight")} · {weight(rows[0].kg)}
            </Label>
          </>
        )}
      </View>
      <Button
        title={t(todayEntry ? "editWeight" : "logWeight")}
        onPress={() => begin(todayEntry)}
      />
      {todayEntry && (
        <Chip
          title={t("pastWeight")}
          onPress={() => setEdit({ day: shift(today, -1), value: "" })}
        />
      )}
      <Chip title={t("edit")} onPress={() => router.push("/setup")} />
      <View style={[s.row, s.wrap]}>
        {periods.map((p) => (
          <Chip
            key={p}
            title={t(p)}
            selected={period === p}
            onPress={() => {
              choose(p);
              pick(null);
            }}
          />
        ))}
      </View>
      {data && point ? (
        <View style={s.card}>
          <Label variant="caption">{date(point.day)}</Label>
          <Label variant="heading" style={s.lime}>
            {weight(point.kg)}
          </Label>
          {data.points.length > 1 && (
            <>
              <Label variant="caption">{weight(data.max)}</Label>
              <Pressable
                style={styles.plot}
                onLayout={(e) => measure(e.nativeEvent.layout.width)}
                accessibilityRole="adjustable"
                accessibilityLabel={t("choosePoint")}
                accessibilityValue={{
                  text: date(point.day) + " " + weight(point.kg),
                }}
                accessibilityActions={[
                  { name: "increment" },
                  { name: "decrement" },
                ]}
                onAccessibilityAction={(e) =>
                  pick(
                    data.points[
                      Math.min(
                        data.points.length - 1,
                        Math.max(
                          0,
                          index +
                            (e.nativeEvent.actionName === "increment" ? 1 : -1),
                        ),
                      )
                    ].id,
                  )
                }
                onPress={(e) => {
                  const x = e.nativeEvent.locationX;
                  const nearest = data.locations.reduce(
                    (best, p, i) =>
                      Math.abs(p.x * width - x) <
                      Math.abs(data.locations[best].x * width - x)
                        ? i
                        : best,
                    0,
                  );
                  pick(data.points[nearest].id);
                }}
              >
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  {data.locations.map(({ x, y }, i) => {
                    const prev = data.locations[i - 1];
                    const dx = prev ? (x - prev.x) * width : 0,
                      dy = prev ? (prev.y - y) * chartHeight : 0,
                      len = Math.hypot(dx, dy);
                    return (
                      <View
                        key={data.points[i].id}
                        style={{
                          position: "absolute",
                          left: x * width,
                          top: (1 - y) * chartHeight,
                        }}
                      >
                        {prev && (
                          <View
                            style={[
                              styles.line,
                              {
                                width: len,
                                left: -(dx + len) / 2,
                                top: -dy / 2,
                                transform: [
                                  { rotate: Math.atan2(dy, dx) + "rad" },
                                ],
                              },
                            ]}
                          />
                        )}
                        <View
                          style={[styles.dot, i === index && styles.chosen]}
                        />
                      </View>
                    );
                  })}
                </View>
              </Pressable>
              <Label variant="caption">{weight(data.min)}</Label>
              <View style={[s.row, s.wrap]}>
                <Label variant="caption">{date(data.points[0].day)}</Label>
                <Label variant="caption">
                  {date(data.points[data.points.length - 1].day)}
                </Label>
              </View>
              <View style={[s.row, s.wrap]}>
                <Chip
                  title="‹"
                  label={t("olderWeight")}
                  onPress={() => pick(data.points[Math.max(index - 1, 0)].id)}
                />
                <Label variant="caption" style={s.flex}>
                  {t("choosePoint")}
                </Label>
                <Chip
                  title="›"
                  label={t("newerWeight")}
                  onPress={() =>
                    pick(
                      data.points[Math.min(index + 1, data.points.length - 1)]
                        .id,
                    )
                  }
                />
              </View>
            </>
          )}
          {data.delta === null ? (
            <Label>{t("needTwo")}</Label>
          ) : (
            <Label>
              {t("weightDelta")} · {signed(data.delta)}
            </Label>
          )}
          {data.weekly !== null && data.points.length >= 3 && (
            <>
              <Label>
                {t("weightTrend")} · {signed(data.weekly)}
              </Label>
              <Label variant="caption">{t("trendHint")}</Label>
            </>
          )}
          <Chip title={t("editWeight")} onPress={() => begin(point)} />
        </View>
      ) : (
        <EmptyState icon="⚖️" text={t("emptyWeight")} />
      )}
      <Disclosure title={t("weightHistory") + " · " + rows.length}>
        {rows
          .slice(-limit)
          .reverse()
          .map((r) => (
            <Pressable
              accessibilityRole="button"
              key={r.id}
              onPress={() => begin(r)}
              style={[s.row, s.card, s.wrap]}
            >
              <Label>{date(r.day)}</Label>
              <Label style={s.lime}>{weight(r.kg)} ›</Label>
            </Pressable>
          ))}
        {!rows.length && <Label variant="caption">{t("emptyHistory")}</Label>}
        {rows.length > limit && (
          <Chip title={t("moreWeights")} onPress={() => more(limit + 15)} />
        )}
      </Disclosure>
    </Page>
  );
}
const chartHeight = 160;
const styles = StyleSheet.create({
  plot: {
    height: chartHeight,
    margin: space.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.track,
  },
  line: { position: "absolute", height: 2, backgroundColor: colors.muted },
  dot: {
    position: "absolute",
    backgroundColor: colors.text,
    width: 8,
    height: 8,
    borderRadius: 4,
    left: -4,
    top: -4,
  },
  chosen: {
    backgroundColor: colors.primary,
    width: 16,
    height: 16,
    borderRadius: 8,
    left: -8,
    top: -8,
  },
});
