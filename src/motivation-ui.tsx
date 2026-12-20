import { useState } from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { s } from "./dashboard";
import { Button, Label } from "./ui";
import { modes } from "./profile/model";
import { draw, phrases, type Tone, type Scenario } from "./motivation";
import ru from "./i18n/motivation.ru.json";
import en from "./i18n/motivation.en.json";

function useLibrary() {
  const { i18n } = useTranslation();
  return i18n.language === "ru" ? ru : en;
}
const events: Scenario[] = ["start", "soon", "logged", "complete", "evening"];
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
  const event = events[example % events.length];
  return (
    <>
      <Label variant="caption">{t("toneHint")}</Label>
      <Button
        title={t("moreExamples")}
        onPress={() => setExample(example + 1)}
      />
      {modes.map((mode) => {
        const tone = {
          mode,
          rough: mode === "rage" && value.mode === mode && value.rough,
        };
        const pool = phrases(lib, tone, event);
        return (
          <View style={s.card} key={mode}>
            <Label>
              {pool.length
                ? pool[Math.floor(example / events.length) % pool.length]
                : t("quiet")}
            </Label>
            <Button
              title={t(mode)}
              selected={value.mode === mode}
              onPress={() => onChange(tone)}
            />
            {mode === "rage" && value.mode === mode && (
              <>
                <Label>{t("rough")}</Label>
                <Switch
                  accessibilityLabel={t("rough")}
                  value={value.rough}
                  onValueChange={(rough) => onChange({ mode, rough })}
                />
              </>
            )}
          </View>
        );
      })}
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
      <Label variant="caption">{t(tone.mode)}</Label>
      <Label>{pool[index]}</Label>
      <Button
        title={t("anotherPhrase")}
        onPress={() => setIndex(draw(pool.length, index))}
      />
    </View>
  );
}
