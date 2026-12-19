# Локальные данные

До этапа 04 база отсутствует. План SQLite с версионируемыми миграциями и типизированным доступом.

- UserProfile → UserGoals, NutritionTargets, WeightEntry.
- Meal → MealEntry с количеством и ссылкой на FoodItem.
- Recipe → RecipeIngredient, FavoriteRecipe.
- Reminder, MotivationSettings, AppSettings.

Проверять сохранность после перезапуска и обновлений. Предусмотреть экспорт и удаление. Передача личных данных во внешние сервисы требует информированного согласия.
