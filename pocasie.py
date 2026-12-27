"""Predpoveď počasia pre hostí hotela: stiahne dáta, vyrobí PDF a pošle ho mailom.

python pocasie.py          vyrobí out/pocasie.pdf
python pocasie.py --send   vyrobí PDF a pošle ho (potrebuje MAIL_USER, MAIL_PASSWORD, MAIL_TO)
"""
import html
import json
import math
import os
import shutil
import smtplib
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from pathlib import Path
from zoneinfo import ZoneInfo

# ===== NASTAVENIA =====
LAT, LON = 48.1486, 17.1077  # Bratislava
FIRST_DAY = 1                # deň hore: 0 = dnes, 1 = zajtra
COPIES = 3                   # počet rovnakých strán v PDF
WISH = "Arcadia Team Wishes You a Nice Day!"
FOOTER = "Friendly luxury"
# ======================

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "out"
TZ = ZoneInfo("Europe/Bratislava")
URL = f"https://api.met.no/weatherapi/locationforecast/2.0/complete?lat={LAT}&lon={LON}"
USER_AGENT = "pocasie-arcadia/1.0 github.com/drejk-r"
WEEKDAYS = "Monday Tuesday Wednesday Thursday Friday Saturday Sunday".split()
MONTHS = ("January February March April May June July August "
          "September October November December").split()
NAMES = {"sun": "Sunny", "partly": "Partly cloudy", "cloud": "Cloudy", "fog": "Fog",
         "rain": "Rain", "sleet": "Sleet", "snow": "Snow", "storm": "Thunderstorm"}


# ---------- dáta ----------
def fetch(tries=4):
    request = urllib.request.Request(URL, headers={"User-Agent": USER_AGENT})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        except (OSError, ValueError) as error:
            if attempt == tries - 1:
                raise
            print(f"Pokus {attempt + 1} zlyhal ({error}), skúšam znova.")
            time.sleep(20 * (attempt + 1))


def icon_for(code):
    for part, name in (("thunder", "storm"), ("sleet", "sleet"), ("snow", "snow"), ("rain", "rain"),
                       ("fog", "fog"), ("clearsky", "sun"), ("fair", "partly"), ("partly", "partly")):
        if part in code:
            return name
    return "cloud"


def symbol(entry, period):
    return entry.get(period, {}).get("summary", {}).get("symbol_code")


def day_forecast(data, day):
    """Najvyššia teplota dňa a počasie cez deň (približne 7:00 až 19:00)."""
    temps, by_hour = [], {}
    for item in data["properties"]["timeseries"]:
        utc = datetime.fromisoformat(item["time"].replace("Z", "+00:00"))
        local = utc.astimezone(TZ)
        if local.date() != day:
            continue
        entry = item["data"]
        by_hour[utc.hour] = entry
        temps.append(entry["instant"]["details"]["air_temperature"])
        highest = entry.get("next_6_hours", {}).get("details", {}).get("air_temperature_max")
        if highest is not None and local.hour <= 18:  # neskoršie okno siaha do ďalšieho dňa
            temps.append(highest)
    code = (symbol(by_hour.get(6, {}), "next_12_hours")
            or symbol(by_hour.get(12, {}), "next_6_hours")
            or symbol(by_hour.get(6, {}), "next_6_hours")
            or next(filter(None, (symbol(e, "next_6_hours") or symbol(e, "next_1_hours")
                                  for e in by_hour.values())), None))
    if not temps or not code:
        raise RuntimeError(f"Pre {day} chýba predpoveď.")
    return {"day": day, "temp": math.floor(max(temps) + 0.5), "icon": icon_for(code)}


def build(data, today):
    # Starú predpoveď radšej neposlať vôbec.
    updated = data["properties"].get("meta", {}).get("updated_at")
    if updated:
        age = datetime.now(timezone.utc) - datetime.fromisoformat(updated.replace("Z", "+00:00"))
        if age > timedelta(hours=24):
            raise RuntimeError(f"Predpoveď je stará ({updated}).")
    return [day_forecast(data, today + timedelta(days=FIRST_DAY + n)) for n in range(4)]


# ---------- vzhľad ----------
def drop(x, y):
    return f'<path class="f" d="M{x} {y}c-3 5-5 7-5 10a5 5 0 0 0 10 0c0-3-2-5-5-10z"/>'


def flake(x, y):
    return f'<path d="M{x-6} {y}h12M{x-3} {y-5}l6 10M{x+3} {y-5}l-6 10" stroke-width="2.5"/>'


def rays(cx, cy, a, b):
    angles = [k * math.pi / 4 for k in range(8)]
    return "".join(f'<path d="M{cx+a*math.cos(t):.1f} {cy+a*math.sin(t):.1f}'
                   f'L{cx+b*math.cos(t):.1f} {cy+b*math.sin(t):.1f}"/>' for t in angles)


CLOUD = '<path class="w" d="M27 62a16 16 0 0 1-1-32 22 22 0 0 1 42-5 18.5 18.5 0 0 1 5 37z"/>'
ICONS = {
    "sun": '<circle cx="50" cy="50" r="19"/>' + rays(50, 50, 29, 39),
    "partly": f'<g transform="translate(0 14)"><circle cx="66" cy="22" r="13"/>{rays(66, 22, 20, 27)}{CLOUD}</g>',
    "cloud": '<g transform="translate(0 12)"><path d="M42 16a17 17 0 0 1 32-2 14 14 0 0 1 10 24"/>'
             f'<g transform="translate(0 6)">{CLOUD}</g></g>',
    "fog": CLOUD + '<path d="M18 74h64M28 86h44"/>',
    "rain": CLOUD + drop(32, 68) + drop(50, 78) + drop(68, 68),
    "sleet": CLOUD + drop(32, 68) + flake(50, 84) + drop(68, 68),
    "snow": CLOUD + flake(30, 75) + flake(50, 87) + flake(70, 75),
    "storm": CLOUD + '<path class="f" d="M52 56L38 77h10l-5 19 20-26H52l7-14z"/>' + drop(25, 70) + drop(75, 70),
}
DEFAULT_LOGO = (
    '<svg class="logo" viewBox="0 0 100 100" fill="none" stroke="#8d867f" stroke-width="2.5">'
    '<circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="40"/>'
    '<path d="M50 50C32 38 34 20 50 11c16 9 18 27 0 39zM50 50c18 12 16 30 0 39-16-9-18-27 0-39z'
    'M50 50C38 68 20 66 11 50c9-16 27-18 39 0zM50 50c12-18 30-16 39 0-9 16-27 18-39 0z"/>'
    '<circle cx="50" cy="50" r="6"/></svg>')


def ordinal(n):
    return f"{n}{'th' if 10 < n % 100 < 14 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def render(days):
    def weather(d):
        return f'<svg class="i" viewBox="0 0 100 100">{ICONS[d["icon"]]}</svg><span class="t">{d["temp"]}º C</span>'

    first = days[0]["day"]
    logo = '<img class="logo" src="logo.png" alt="">' if (ROOT / "logo.png").exists() else DEFAULT_LOGO
    values = {
        "LOGO": logo,
        "WEEKDAY": WEEKDAYS[first.weekday()],
        "DATE": f"{MONTHS[first.month - 1]} {ordinal(first.day)}, {first.year}",
        "MAIN": weather(days[0]),
        "DAYS": "".join(f'<div><div class="n">{WEEKDAYS[d["day"].weekday()]}</div>'
                        f'<div class="r">{weather(d)}</div></div>' for d in days[1:]),
        "WISH": html.escape(WISH),
        "FOOTER": html.escape(FOOTER),
    }
    head, page, tail = (ROOT / "sablona.html").read_text(encoding="utf-8").split("<!--PAGE-->")
    for key, value in values.items():
        page = page.replace("{{" + key + "}}", value)
    return head + page * COPIES + tail


def make_pdf(days):
    chrome = next(filter(None, map(shutil.which, ("google-chrome", "chromium", "chrome"))), None)
    if not chrome:
        raise RuntimeError("Nenašiel som Chrome.")
    OUT.mkdir(exist_ok=True)
    pdf, page = OUT / "pocasie.pdf", ROOT / ".strana.html"
    pdf.unlink(missing_ok=True)
    page.write_text(render(days), encoding="utf-8")
    try:
        subprocess.run([chrome, "--headless", "--disable-gpu", "--no-pdf-header-footer",
                        "--virtual-time-budget=5000", f"--print-to-pdf={pdf}", page.as_uri()],
                       check=True, timeout=120, stderr=subprocess.DEVNULL)
    finally:
        page.unlink()
    if not pdf.exists() or not pdf.read_bytes().startswith(b"%PDF"):
        raise RuntimeError("PDF sa nepodarilo vytvoriť.")
    return pdf


# ---------- mail ----------
def message(days, pdf, sender, recipients):
    first = days[0]["day"]
    lines = [f'{WEEKDAYS[d["day"].weekday()]} {d["day"].day}.{d["day"].month}.: '
             f'{d["temp"]} °C, {NAMES[d["icon"]]}' for d in days]
    mail = EmailMessage()
    mail["Subject"] = f"Počasie pre hostí, {first.day}. {first.month}. {first.year}"
    mail["From"] = sender
    mail["To"] = ", ".join(recipients)
    mail.set_content(
        f"V prílohe je predpoveď počasia na tlač (A4, počet strán: {COPIES}).\n\n"
        + "\n".join(lines)
        + "\n\nTento mail sa posiela automaticky. Dáta: MET Norway (CC BY 4.0).\n")
    mail.add_attachment(pdf.read_bytes(), maintype="application", subtype="pdf",
                        filename=f"pocasie-{first.isoformat()}.pdf")
    return mail


def send(days, pdf):
    names = ("MAIL_USER", "MAIL_PASSWORD", "MAIL_TO")
    missing = [n for n in names if not os.environ.get(n, "").strip()]
    if missing:
        raise SystemExit("Chýba nastavenie: " + ", ".join(missing))
    user, password, to = (os.environ[n].strip() for n in names)
    recipients = [a.strip() for a in to.split(",") if a.strip()]
    with smtplib.SMTP_SSL(os.environ.get("SMTP_HOST") or "smtp.gmail.com", 465, timeout=60) as smtp:
        smtp.login(user, password.replace(" ", ""))
        smtp.send_message(message(days, pdf, user, recipients))
    print(f"Odoslané, počet príjemcov: {len(recipients)}.")


def main():
    days = build(fetch(), datetime.now(TZ).date())
    for d in days:
        print(d["day"], d["temp"], d["icon"])
    pdf = make_pdf(days)
    if "--send" in sys.argv:
        send(days, pdf)


if __name__ == "__main__":
    main()
