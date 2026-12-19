import { Text, View, StatusBar } from "react-native";
import { brand, styles } from "./brand";
export default function App() {
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <Text adjustsFontSizeToFit numberOfLines={1} style={styles.title}>
        {brand.name}
      </Text>
      <Text style={styles.slogan}>{brand.slogan}</Text>
    </View>
  );
}
