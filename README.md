# ustokhona.github.io

Сайт креативной студии **uMarz** — программы и плагины: Viro, Qalam, Jilo, Oddi, Hisob, Anjom, uSub.

Anjom — планировщик съёмок команды: https://ustokhona.github.io/anjom/ (своя авторизация, ссылка не шифруется).

`oddi/` — веб-инструмент **Oddi** (нарезка и обработка аудио, всё локально в браузере): https://ustokhona.github.io/oddi/

`usub/` — веб-инструмент **uSub** (субтитры .srt из текста): https://ustokhona.github.io/usub/

Раздел скачивания открывается после входа. `data/vault.json` — зашифрованный (AES-GCM) список ссылок;
собирается скриптом `tools/build_vault.py` из приватного списка логинов (репозиторий `site-access`).
