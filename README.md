# ustokhona.github.io

Сайт студии **Ustokhona** — программы и плагины: Viro, Qalam, Jilo, Oddi, Hisob.

`usub/` — веб-инструмент **uSub** (субтитры .srt из текста): https://ustokhona.github.io/usub/

Раздел скачивания открывается после входа. `data/vault.json` — зашифрованный (AES-GCM) список ссылок;
собирается скриптом `tools/build_vault.py` из приватного списка логинов (репозиторий `site-access`).
