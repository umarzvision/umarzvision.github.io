# ustokhona.github.io

Сайт креативной студии **uMarz** — программы и плагины: Viro, Qalam, Jilo, Oddi, Hisob, Anjom, uSub, uGard.

Anjom — планировщик съёмок команды: https://ustokhona.github.io/anjom/ (своя авторизация, ссылка не шифруется).

`oddi/` — веб-инструмент **Oddi** (нарезка и обработка аудио, всё локально в браузере): https://ustokhona.github.io/oddi/

`usub/` — веб-инструмент **uSub** (субтитры .srt из текста): https://ustokhona.github.io/usub/

Раздел скачивания открывается после входа. `data/vault.json` — зашифрованный (AES-GCM) список ссылок;
собирается скриптом `tools/build_vault.py` из приватного списка логинов (репозиторий `site-access`).

`ugard/` — релизы плагина **uGard** (плавное замедление для Premiere Pro): `latest.json` (его читает кнопка «Обновления»
в панели), `uGard_Setup.exe`, `uGard.dmg`, `releases/uGard_update_<версия>.zip`. Собирается скриптом
`release/build_release.py` из исходников uGard. Кнопки скачивания на сайте после входа берутся из `ugard/latest.json`
(см. `LOCAL` в `assets/app.js`).
