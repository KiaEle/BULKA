import { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { colors, space } from "./theme";
import { s } from "./dashboard";
import { Bun, Button, Label } from "./ui";
import { modes } from "./profile/model";
import { draw, phrases, type Tone, type Scenario } from "./motivation";
import ru from "./i18n/motivation.ru.json";
import en from "./i18n/motivation.en.json";

function useLibrary() {
  const { i18n } = useTranslation();
  return i18n.language === "ru" ? ru : en;
}
const events: Scenario[] = [
  "meal",
  "start",
  "soon",
  "logged",
  "complete",
  "evening",
];
export function TonePicker({
  value,
  onChange,
}: {
  value: Tone;
  onChange: (tone: Tone) => void;
}) {
  const { t } = useTranslation();
  const lib = useLibrary();
  const [example, setExample] = useState(0);
  const [open, setOpen] = useState(false);
  const pool = phrases(lib, value, events[example % events.length]);
  return (
    <>
      <Label variant="caption">{t("toneHint")}</Label>
      <View style={s.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("tone") + ", " + t(value.mode)}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: space.sm,
            minHeight: 44,
          }}
        >
          <Label variant="label" style={{ flex: 1 }}>
            {t(value.mode)}
          </Label>
          <Label style={{ color: colors.primary }}>
            {open ? "\u2303" : "\u2304"}
          </Label>
        </Pressable>
        {open &&
          modes.map((mode) => {
            const selected = mode === value.mode;
            return (
              <Pressable
                key={mode}
                accessibilityRole="radio"
                accessibilityLabel={t(mode)}
                accessibilityState={{ selected, checked: selected }}
                onPress={() => {
                  if (!selected) onChange({ mode, rough: false });
                  setOpen(false);
                }}
                style={({ pressed }) => ({
                  borderTopWidth: 1,
                  borderColor: colors.track,
                  minHeight: 48,
                  justifyContent: "center",
                  paddingVertical: space.sm,
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <Label
                  variant="label"
                  style={{ color: selected ? colors.primary : colors.text }}
                >
                  {selected ? "\u2713 " : ""}
                  {t(mode)}
                </Label>
              </Pressable>
            );
          })}
        {value.mode === "rage" && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
            }}
          >
            <Label style={{ flex: 1 }}>{t("rough")}</Label>
            <Switch
              accessibilityLabel={t("rough")}
              value={value.rough}
              onValueChange={(rough) => onChange({ ...value, rough })}
            />
          </View>
        )}
        <Label accessibilityLiveRegion="polite">
          {pool.length
            ? pool[Math.floor(example / events.length) % pool.length]
            : t("quiet")}
        </Label>
        {!!pool.length && (
          <Button
            variant="text"
            title={t("moreExamples")}
            onPress={() => setExample(example + 1)}
          />
        )}
      </View>
    </>
  );
}
export function MotivationCard({
  tone,
  event,
}: {
  tone: Tone;
  event: Scenario;
}) {
  const { t } = useTranslation();
  const pool = phrases(useLibrary(), tone, event);
  const [index, setIndex] = useState(() => draw(pool.length));
  if (!pool.length) return null;
  return (
    <View style={s.card}>
      <View style={s.row}>
        <Bun width={48} />
        <View style={{ flex: 1 }}>
          <Label variant="badge">{t("devil")}</Label>
          <Label variant="caption">{t(tone.mode)}</Label>
        </View>
      </View>
      <Label>{pool[index]}</Label>
      <Button
        variant="text"
        title={t("anotherPhrase")}
        onPress={() => setIndex(draw(pool.length, index))}
      />
    </View>
  );
}
