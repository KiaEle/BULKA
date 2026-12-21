import homeFood from "../assets/homefood.png";
import fastFood from "../assets/fastfood.png";
import { Image, View, type ImageSourcePropType } from "react-native";
import dishes from "../assets/dishes.png";
import expressions from "../assets/expressions.png";
import type { Dish } from "./catalog";

// A single cached image per sheet. Only the requested square is visible.
function Cell({
  source,
  columns,
  index,
}: {
  source: ImageSourcePropType;
  columns: number;
  index: number;
}) {
  return (
    <Image
      accessible={false}
      source={source}
      resizeMode="stretch"
      style={{
        position: "absolute",
        width: `${columns * 100}%`,
        height: `${columns * 100}%`,
        left: `${-100 * (index % columns)}%`,
        top: `${-100 * Math.floor(index / columns)}%`,
      }}
    />
  );
}
export function DishPhoto({
  dish,
  size = 80,
  wide = false,
}: {
  dish: Dish;
  size?: number;
  wide?: boolean;
}) {
  return (
    <View
      style={{
        width: wide ? "100%" : size,
        aspectRatio: wide ? 1.65 : 1,
        overflow: "hidden",
        borderRadius: wide ? 16 : 14,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={{ width: "103%", aspectRatio: 1, flexShrink: 0 }}>
        {dish.id <= -26 ? (
          <Cell source={homeFood} columns={4} index={-dish.id - 26} />
        ) : dish.id <= -17 ? (
          <Cell source={fastFood} columns={3} index={-dish.id - 17} />
        ) : (
          <Cell source={dishes} columns={4} index={-dish.id - 1} />
        )}
      </View>
    </View>
  );
}
const faces = { wink: 0, joy: 1, hungry: 2, sleep: 3 };
export function Devil({
  mood,
  size = 68,
}: {
  mood: keyof typeof faces;
  size?: number;
}) {
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }}>
      <Cell source={expressions} columns={2} index={faces[mood]} />
    </View>
  );
}
