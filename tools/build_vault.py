#!/usr/bin/env python3
"""Собирает data/vault.json — зашифрованный раздел загрузок сайта uMarz (umarzvision.github.io).

Логины и пароли лежат в отдельном ПРИВАТНОМ файле users.json (не в этом репозитории):
    {"users": [{"login": "firuz", "password": "...", "note": "кто это"}]}

Использование:
    python3 tools/build_vault.py --users ../site-access/users.json [--oddi uVoz.html]
    python3 tools/build_vault.py --users ../site-access/users.json --add ali     # добавить человека
    python3 tools/build_vault.py --users ../site-access/users.json --remove ali  # убрать человека

При каждой сборке общий ключ меняется: у убранных людей сохранённый вход перестаёт работать.
"""
import argparse, base64, hashlib, json, os, secrets, sys, time, urllib.request
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

ITER = 310_000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "vault.json")
OWNER = "umarzvision"
WORDS = ["kino", "kadr", "zvuk", "svet", "montaj", "rakurs", "titr", "plan", "dubl", "fokus",
         "obekt", "ramka", "klip", "tsvet", "efir", "syuzhet", "stend", "kamera", "pult", "fon"]

b64 = lambda b: base64.b64encode(b).decode()


def gen_password():
    return f"{secrets.choice(WORDS)}-{secrets.randbelow(9000) + 1000}-{secrets.choice(WORDS)}"


def user_id(login):
    return hashlib.sha256(("umarz|" + login.strip().lower()).encode()).hexdigest()   # тот же префикс — в assets/app.js


def gh(url):
    req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "umarz-site"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def latest(repo):
    try:
        j = gh(f"https://api.github.com/repos/{OWNER}/{repo}/releases/latest")
        return {"version": j["tag_name"].lstrip("v"),
                "files": [{"name": a["name"], "size": a["size"], "url": a["browser_download_url"]} for a in j["assets"]]}
    except Exception as e:
        print(f"  ! {repo}: не получил релиз ({e}), кнопки возьмутся с GitHub при входе", file=sys.stderr)
        return {"version": "", "files": []}


def ubur_manifest():
    url = f"https://raw.githubusercontent.com/{OWNER}/ubur/main/latest.json"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "umarz-site"}), timeout=30) as r:
            m = json.load(r)
    except Exception as e:
        print(f"  ! ubur: манифест не скачался ({e})", file=sys.stderr)
        m = {"version": "", "setup": f"https://github.com/{OWNER}/ubur/raw/main/uBur_Setup.exe",
             "dmg": f"https://github.com/{OWNER}/ubur/raw/main/uBur.dmg"}
    return url, {k: m.get(k) for k in ("version", "setup", "dmg")}


def build(users, oddi_html):
    murl, mfb = ubur_manifest()
    # ключи = data-p карточек на сайте (index.html)
    payload = {"products": {
        "ubur": {"manifest": murl, "fallback": mfb},
        "ukilk": {"repo": f"{OWNER}/ukilk", "fallback": latest("ukilk")},
        "urub": {"repo": f"{OWNER}/urub", "fallback": latest("urub")},
        "uvoz": {"html": oddi_html},
        "ushumor": {"url": f"https://{OWNER}.github.io/ushumor/"},
    }, "built": int(time.time())}
    key = AESGCM.generate_key(bit_length=256)
    iv = secrets.token_bytes(12)
    ct = AESGCM(key).encrypt(iv, json.dumps(payload, ensure_ascii=False).encode(), None)
    vault = {"v": 1, "iter": ITER, "rev": int(time.time()), "p": {"i": b64(iv), "c": b64(ct)}, "users": {}}
    for u in users:
        salt, uiv = secrets.token_bytes(16), secrets.token_bytes(12)
        kek = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(u["password"].encode())
        vault["users"][user_id(u["login"])] = {"s": b64(salt), "i": b64(uiv), "k": b64(AESGCM(kek).encrypt(uiv, key, None))}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        json.dump(vault, f, separators=(",", ":"))
    print(f"vault.json: {len(users)} чел., {os.path.getsize(OUT) // 1024} КБ")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--users", required=True)
    ap.add_argument("--oddi", help="путь к uVoz.html (бывший Oddi)")
    ap.add_argument("--add", metavar="LOGIN")
    ap.add_argument("--password", help="пароль для --add (иначе сгенерируется)")
    ap.add_argument("--note", default="")
    ap.add_argument("--remove", metavar="LOGIN")
    a = ap.parse_args()

    data = json.load(open(a.users)) if os.path.exists(a.users) else {"users": []}
    if a.add:
        login = a.add.strip()
        if any(u["login"].lower() == login.lower() for u in data["users"]):
            sys.exit(f"Логин {login} уже есть")
        pw = a.password or gen_password()
        data["users"].append({"login": login, "password": pw, "note": a.note, "added": time.strftime("%Y-%m-%d")})
        print(f"Добавлен: {login} / {pw}")
    if a.remove:
        before = len(data["users"])
        data["users"] = [u for u in data["users"] if u["login"].lower() != a.remove.strip().lower()]
        print("Убран:", a.remove if len(data["users"]) < before else "(не найден)")
    if a.add or a.remove:
        with open(a.users, "w") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    oddi = None
    if a.oddi:
        oddi = open(a.oddi, encoding="utf-8").read()
    else:
        # uVoz (бывший Oddi) может лежать рядом с users.json в приватном репозитории
        cand = os.path.join(os.path.dirname(os.path.abspath(a.users)), "Oddi.html")
        if os.path.exists(cand):
            oddi = open(cand, encoding="utf-8").read()
    build(data["users"], oddi)


if __name__ == "__main__":
    main()
