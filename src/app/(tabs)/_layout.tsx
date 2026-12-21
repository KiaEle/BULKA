import { NativeTabs } from "expo-router/native-tabs";
import { useTranslation } from "react-i18next";
import { colors } from "../../theme";
const tabs = [
  ["index", "home", "flame.fill"],
  ["food", "food", "fork.knife"],
  ["recipes", "recipes", "frying.pan.fill"],
  ["progress", "progress", "waveform.path.ecg"],
  ["profile", "profile", "person.crop.circle.fill"],
] as const;
export default function Tabs() {
  const { t } = useTranslation();
  return (
    <NativeTabs
      tintColor={colors.primary}
      backgroundColor={colors.surface}
      disableTransparentOnScrollEdge
    >
      {tabs.map(([name, key, sf]) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Icon sf={sf} />
          <NativeTabs.Trigger.Label>{t(key)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
