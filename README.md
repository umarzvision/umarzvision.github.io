# umarzvision.github.io

Сайт креативной студии **uMarz** — программы и плагины студии: https://umarzvision.github.io

**uMarz** = **u** («your», «твой») + **марз** (тадж. «граница, предел») — «твои границы».
Все программы названы по тому же правилу; система имён и иконок — в [`brand/`](brand/README.md).

| программа | что делает | где живёт |
|---|---|---|
| **uBur** (бывший Viro) | автомонтаж подкастов и рилс, плагин Premiere Pro | репозиторий `umarzvision/ubur` |
| **uGard** | восстановление кадров при низком FPS, плагин Premiere Pro | исходники `umarzvision/ugard`, релизы — папка `ugard/` этого сайта |
| **uKilk** (бывший Qalam) | умная раскладка EN/RU/TJ | `umarzvision/ukilk`, релизы на GitHub |
| **uRub** (бывший Jilo) | чистка полос и мерцания LED-экранов | `umarzvision/urub`, релизы на GitHub |
| **uVoz** (бывший Oddi) | простая работа с аудио, в браузере | папка [`uvoz/`](uvoz/) → https://umarzvision.github.io/uvoz/ |
| **uZer** (бывший uSub) | генератор субтитров .srt, в браузере | папка [`uzer/`](uzer/) → https://umarzvision.github.io/uzer/ |
| **uRuz** (бывший Anjom) | план работы команды (PWA) | `umarzvision/uruz` → https://umarzvision.github.io/uruz/ |
| **uShumor** (бывший Hisob) | личный учёт расходов (PWA для iPhone) | `umarzvision/ushumor` → https://umarzvision.github.io/ushumor/ |

## Вход и скачивание

Раздел скачивания открывается после входа. `data/vault.json` — зашифрованный (AES-GCM) список ссылок;
собирается скриптом `tools/build_vault.py` из приватного списка логинов (репозиторий `site-access`).
Префикс идентификатора логина (`umarz|`) в `tools/build_vault.py` и `assets/app.js` должен совпадать.

## uGard

`ugard/` — релизы плагина: `latest.json` (его читает кнопка «Обновления» в панели), `uGard_Setup.exe`, `uGard.dmg`,
`releases/uGard_update_<версия>.zip`. Собирается скриптом `release/build_release.py` из исходников uGard.
Кнопки скачивания на сайте после входа берутся из `ugard/latest.json` (см. `LOCAL` в `assets/app.js`).

## Переезд с ustokhona.github.io (декабрь 2026)

Сайт и все программы переехали с `ustokhona.github.io` на `umarzvision.github.io`, программы получили новые имена.
Внутренние идентификаторы (ID плагинов, bundle id, AppId установщиков, ключи хранилищ) оставлены прежними —
поэтому уже установленные программы обновляются без переустановки, а данные не теряются.
