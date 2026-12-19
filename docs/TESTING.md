# Проверки

В PowerShell из корня проекта:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npx.cmd expo install --check
npx.cmd --yes expo-doctor@1.21.9
npm.cmd audit
git diff --check
git status --short
```

Jest пока не подключён. Для будущих расчётов обязательны тесты границ, отсутствующих данных, порций и единиц.

На iPhone запустите проект по README. Разрешите Expo Go доступ к локальной сети. Ожидается тёмный экран с лаймовым BULKA и белым слоганом. Повторите запуск. Запишите версию iOS, Expo Go и результат. Если соединения нет, проверьте доступность http://адрес-ПК:8081/status в Safari и доступ к локальной сети без отключения защиты.
