import type nutrients from "./nutrients.json";
import type { Macros, Product } from "./db/diary";
export type Ingredient = keyof typeof nutrients;
export const recipeIdeas = [
  {
    id: -1,
    key: "toast",
    icon: "🥪",
    minutes: 10,
    tags: ["breakfast", "snack", "budget", "sandwiches"],
    ingredients: { bread: 60, cheese: 50, tomato: 60, butter: 10 },
  },
  {
    id: -2,
    key: "pasta",
    icon: "🍝",
    minutes: 25,
    tags: ["lunch", "dinner", "mains"],
    ingredients: { pastaDry: 100, pesto: 30, tomato: 80, parmesan: 15 },
  },
  {
    id: -3,
    key: "shake",
    icon: "🥤",
    minutes: 5,
    tags: ["snack", "shakes", "dessert"],
    ingredients: { banana: 120, milk: 200, ice: 60, cinnamon: 1 },
  },
  {
    id: -4,
    key: "burger",
    icon: "🍔",
    minutes: 20,
    tags: ["lunch", "dinner", "fastFood"],
    ingredients: {
      bun: 80,
      beef: 160,
      cheese: 40,
      pickle: 30,
      onion: 25,
      mayo: 15,
      ketchup: 15,
    },
  },
  {
    id: -5,
    key: "porridge",
    icon: "🥣",
    minutes: 12,
    tags: ["breakfast", "budget", "porridges"],
    ingredients: { oats: 60, milk: 240, banana: 100, peanut: 20 },
  },
  {
    id: -6,
    key: "berryCup",
    icon: "🍓",
    minutes: 8,
    tags: ["breakfast", "snack", "dessert"],
    ingredients: { yogurt: 200, berry: 120, walnut: 25, honey: 15 },
  },
  {
    id: -7,
    key: "chickenBowl",
    icon: "🍚",
    minutes: 12,
    tags: ["lunch", "dinner", "budget", "mains"],
    ingredients: { rice: 200, chicken: 140, tomato: 100, avocado: 70, oil: 10 },
  },
  {
    id: -8,
    key: "quesadilla",
    icon: "🌮",
    minutes: 15,
    tags: ["lunch", "dinner", "snack", "fastFood"],
    ingredients: { wrap: 70, chicken: 90, cheese: 40, tomato: 60, onion: 15 },
  },
  {
    id: -9,
    key: "tunaPotato",
    icon: "🥔",
    minutes: 12,
    tags: ["lunch", "dinner", "budget", "mains"],
    ingredients: { potato: 250, tuna: 110, yogurt: 60, pickle: 40, onion: 15 },
  },
  {
    id: -10,
    key: "eggToast",
    icon: "🥑",
    minutes: 10,
    tags: ["breakfast", "snack", "sandwiches"],
    ingredients: { bread: 70, avocado: 90, egg: 100, tomato: 50 },
  },
  {
    id: -11,
    key: "chocoShake",
    icon: "🍫",
    minutes: 7,
    tags: ["snack", "shakes", "dessert"],
    ingredients: { milk: 250, banana: 100, peanut: 30, choc: 20 },
  },
  {
    id: -12,
    key: "tunaMelt",
    icon: "🥖",
    minutes: 12,
    tags: ["lunch", "snack", "budget", "fastFood", "sandwiches"],
    ingredients: { bread: 80, tuna: 90, cheese: 35, mayo: 15, onion: 10 },
  },

  {
    id: -13,
    key: "chickenMac",
    icon: "🧀",
    minutes: 22,
    tags: ["lunch", "dinner", "mains"],
    ingredients: {
      pastaDry: 90,
      chicken: 120,
      cheese: 55,
      milk: 90,
      butter: 10,
    },
  },
  {
    id: -14,
    key: "bananaWrap",
    icon: "🍌",
    minutes: 9,
    tags: ["breakfast", "snack", "dessert", "budget"],
    ingredients: { wrap: 65, banana: 110, choc: 25, peanut: 15 },
  },
  {
    id: -15,
    key: "chickenBun",
    icon: "🍔",
    minutes: 14,
    tags: ["lunch", "dinner", "fastFood", "sandwiches"],
    ingredients: {
      bun: 80,
      chicken: 130,
      avocado: 60,
      tomato: 50,
      mayo: 15,
      oil: 5,
    },
  },
  {
    id: -16,
    key: "strawberryShake",
    icon: "🍓",
    minutes: 6,
    tags: ["snack", "shakes", "dessert"],
    ingredients: { berry: 150, ice: 90, milk: 150, honey: 10 },
  },
  {
    id: -17,
    key: "hotWings",
    icon: "🍗",
    minutes: 65,
    tags: ["dinner", "lunch", "fastFood"],
    ingredients: { wing: 200, flour: 45, yogurt: 45, paprika: 4, oil: 12 },
  },
  {
    id: -18,
    key: "honeyWings",
    icon: "🍗",
    minutes: 55,
    tags: ["dinner", "lunch", "fastFood"],
    ingredients: { wing: 200, ketchup: 30, honey: 20, paprika: 3, oil: 6 },
  },
  {
    id: -19,
    key: "strips",
    icon: "🍗",
    minutes: 35,
    tags: ["lunch", "dinner", "fastFood"],
    ingredients: {
      fillet: 180,
      bread: 45,
      flour: 15,
      yogurt: 85,
      paprika: 3,
      oil: 10,
      pickle: 20,
    },
  },
  {
    id: -20,
    key: "loadedWedges",
    icon: "🍟",
    minutes: 25,
    tags: ["dinner", "lunch", "fastFood"],
    ingredients: {
      potato: 240,
      chicken: 100,
      cheese: 50,
      milk: 30,
      oil: 10,
      paprika: 2,
    },
  },
  {
    id: -21,
    key: "crunchBurger",
    icon: "🍔",
    minutes: 35,
    tags: ["lunch", "dinner", "fastFood"],
    ingredients: {
      bun: 80,
      fillet: 140,
      bread: 35,
      yogurt: 25,
      paprika: 2,
      oil: 8,
      cheese: 25,
      pickle: 30,
      mayo: 15,
      ketchup: 10,
    },
  },
  {
    id: -22,
    key: "crunchWrap",
    icon: "🌯",
    minutes: 35,
    tags: ["lunch", "dinner", "fastFood"],
    ingredients: {
      wrap: 70,
      fillet: 120,
      bread: 30,
      yogurt: 30,
      paprika: 2,
      oil: 7,
      tomato: 60,
      cheese: 25,
      mayo: 12,
    },
  },
  {
    id: -23,
    key: "wrapPizza",
    icon: "🍕",
    minutes: 15,
    tags: ["dinner", "lunch", "fastFood"],
    ingredients: { wrap: 70, cheese: 60, ketchup: 25, chicken: 80, tomato: 60 },
  },
  {
    id: -24,
    key: "onionRings",
    icon: "🧅",
    minutes: 30,
    tags: ["snack", "fastFood", "budget"],
    ingredients: {
      onion: 140,
      flour: 35,
      milk: 45,
      bread: 50,
      paprika: 2,
      oil: 10,
      ketchup: 25,
    },
  },
  {
    id: -25,
    key: "popcorn",
    icon: "🍿",
    minutes: 30,
    tags: ["snack", "fastFood"],
    ingredients: {
      fillet: 150,
      yogurt: 70,
      flour: 30,
      bread: 25,
      paprika: 3,
      oil: 8,
      mayo: 12,
    },
  },
  {
    id: -26,
    key: "riceMilk",
    icon: "🥣",
    minutes: 15,
    tags: ["breakfast", "porridges", "budget"],
    ingredients: { rice: 160, milk: 180, berry: 80, butter: 8, honey: 10 },
  },
  {
    id: -27,
    key: "eggKasha",
    icon: "🥣",
    minutes: 25,
    tags: ["breakfast", "dinner", "porridges", "budget"],
    ingredients: { buckwheat: 70, water: 150, egg: 100, onion: 60, butter: 15 },
  },
  {
    id: -28,
    key: "pumpkinMillet",
    icon: "🥣",
    minutes: 35,
    tags: ["breakfast", "porridges", "budget"],
    ingredients: {
      millet: 60,
      pumpkin: 120,
      water: 140,
      milk: 150,
      butter: 12,
    },
  },
  {
    id: -29,
    key: "appleOats",
    icon: "🥣",
    minutes: 15,
    tags: ["breakfast", "porridges"],
    ingredients: {
      oats: 60,
      milk: 220,
      apple: 120,
      walnut: 18,
      cinnamon: 1,
      butter: 8,
      honey: 10,
    },
  },
  {
    id: -30,
    key: "chickenSoup",
    icon: "🍲",
    minutes: 30,
    tags: ["lunch", "dinner", "soups", "budget"],
    ingredients: {
      chicken: 85,
      rawPotato: 90,
      carrot: 40,
      onion: 30,
      pastaDry: 30,
      water: 320,
      oil: 7,
    },
  },
  {
    id: -31,
    key: "tomatoSoup",
    icon: "🍲",
    minutes: 30,
    tags: ["lunch", "dinner", "soups"],
    ingredients: {
      tomato: 300,
      onion: 50,
      water: 100,
      bread: 55,
      oil: 12,
      parmesan: 15,
      paprika: 1,
    },
  },
  {
    id: -32,
    key: "pumpkinSoup",
    icon: "🍲",
    minutes: 30,
    tags: ["lunch", "dinner", "soups"],
    ingredients: {
      pumpkin: 220,
      carrot: 60,
      onion: 40,
      water: 200,
      butter: 12,
      yogurt: 40,
      walnut: 15,
    },
  },
  {
    id: -33,
    key: "cheeseSoup",
    icon: "🍲",
    minutes: 30,
    tags: ["lunch", "dinner", "soups"],
    ingredients: {
      rawPotato: 140,
      chicken: 80,
      cheese: 45,
      onion: 30,
      water: 210,
      milk: 100,
      butter: 8,
    },
  },
  {
    id: -34,
    key: "eggSaladToast",
    icon: "🥪",
    minutes: 8,
    tags: ["breakfast", "snack", "sandwiches", "budget"],
    ingredients: { bread: 70, egg: 100, pickle: 40, mayo: 18 },
  },
  {
    id: -35,
    key: "pestoChicken",
    icon: "🥪",
    minutes: 10,
    tags: ["lunch", "snack", "sandwiches"],
    ingredients: { bread: 90, chicken: 90, tomato: 60, pesto: 22 },
  },
  {
    id: -36,
    key: "bananaToast",
    icon: "🥪",
    minutes: 5,
    tags: ["breakfast", "snack", "sandwiches", "dessert"],
    ingredients: { bread: 60, banana: 90, peanut: 25, cinnamon: 1 },
  },
  {
    id: -37,
    key: "tunaAvocado",
    icon: "🥪",
    minutes: 10,
    tags: ["breakfast", "lunch", "snack", "sandwiches"],
    ingredients: { bread: 80, tuna: 90, avocado: 70, tomato: 50, onion: 10 },
  },
  {
    id: -38,
    key: "buckChicken",
    icon: "🍽️",
    minutes: 30,
    tags: ["lunch", "dinner", "mains", "budget"],
    ingredients: {
      buckwheat: 80,
      water: 180,
      chicken: 120,
      carrot: 65,
      onion: 45,
      oil: 12,
      paprika: 2,
    },
  },
  {
    id: -39,
    key: "pestoPotato",
    icon: "🍽️",
    minutes: 15,
    tags: ["lunch", "dinner", "mains"],
    ingredients: { potato: 260, cheese: 45, pesto: 20, butter: 10 },
  },
  {
    id: -40,
    key: "chickenRice",
    icon: "🍽️",
    minutes: 18,
    tags: ["lunch", "dinner", "mains", "budget"],
    ingredients: {
      rice: 180,
      chicken: 100,
      egg: 50,
      carrot: 50,
      onion: 30,
      oil: 10,
    },
  },
  {
    id: -41,
    key: "pastaBake",
    icon: "🍽️",
    minutes: 35,
    tags: ["lunch", "dinner", "mains", "budget"],
    ingredients: {
      pastaDry: 90,
      tomato: 180,
      onion: 40,
      cheese: 50,
      oil: 8,
      parmesan: 10,
    },
  },
] as const;
export type Dish = (typeof recipeIdeas)[number];
export function components(dish: Dish, count = 1) {
  return (Object.entries(dish.ingredients) as [Ingredient, number][]).map(
    ([key, g]) => ({ key, grams: g * count }),
  );
}
export function recipeFacts(dish: Dish, data: typeof nutrients, count = 1) {
  const totals: Macros = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  let mass = 0;
  for (const { key, grams } of components(dish, count)) {
    mass += grams;
    for (const k of Object.keys(totals) as (keyof Macros)[])
      totals[k] += (data[key][k] * grams) / 100;
  }
  return { totals, mass };
}
export function snapshot(
  dish: Dish,
  data: typeof nutrients,
  name: string,
): Product {
  const { totals, mass } = recipeFacts(dish, data);
  return {
    name,
    source: `recipe:${dish.key}:${mass}`,
    kcal: (totals.kcal * 100) / mass,
    protein: (totals.protein * 100) / mass,
    fat: (totals.fat * 100) / mass,
    carbs: (totals.carbs * 100) / mass,
  };
}
export const filters = [
  "allFoods",
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "porridges",
  "soups",
  "sandwiches",
  "mains",
  "shakes",
  "fastRecipe",
  "budget",
  "highProtein",
  "dessert",
  "fastFood",
] as const;
export function matches(
  dish: Dish,
  filter: (typeof filters)[number],
  data: typeof nutrients,
) {
  if (filter === "allFoods") return true;
  if (filter === "fastRecipe") return dish.minutes <= 15;
  if (filter === "highProtein")
    return recipeFacts(dish, data).totals.protein >= 25;
  return dish.tags.some((tag) => tag === filter);
}

export function dailyDish(day: string, meal: string): Dish {
  const options = recipeIdeas.filter((d) => d.tags.some((tag) => tag === meal));
  const pool = options.length ? options : recipeIdeas;
  const date = Math.floor(Date.parse(day) / 86400000);
  return pool[((date % pool.length) + pool.length) % pool.length];
}

export function wingPurchaseGrams(dish: Dish, count: number) {
  return "wing" in dish.ingredients
    ? dish.ingredients.wing * 1.5 * count
    : null;
}
export function recipeSearch(
  dish: Dish,
  query: string,
  title: string,
  names: Record<Ingredient, string>,
) {
  const terms = [title, ...components(dish).map((c) => names[c.key])];
  if ("wing" in dish.ingredients) terms.push("крылья", "крылышки", "wings");
  if (dish.key === "hotWings") terms.push("кфс", "kfc");
  for (const [tag, words] of Object.entries({
    porridges: "каша каши porridge oatmeal",
    soups: "суп супы soup",
    sandwiches: "бутерброд бутерброды сэндвич сэндвичи sandwich sandwiches",
    mains: "вторые блюда горячее mains",
  })) {
    if (dish.tags.some((t) => t === tag)) terms.push(words);
  }
  if ("buckwheat" in dish.ingredients) terms.push("гречка");
  if ("oats" in dish.ingredients) terms.push("овсянка");
  const text = terms.join(" ").toLowerCase().replaceAll("ё", "е");
  return query
    .trim()
    .toLowerCase()
    .replaceAll("ё", "е")
    .split(/\s+/)
    .every((word) => text.includes(word));
}
