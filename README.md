# Počasie Arcadia

Každý večer okolo 19:00 vyrobí A4 s predpoveďou pre Bratislavu (hore zajtrajšok, dole ďalšie 3 dni) a pošle ju ako PDF na mail. Beží na GitHub Actions, žiadny počítač nemusí byť zapnutý.

## Nastavenie
Settings → Secrets and variables → Actions → New repository secret:

| Názov | Hodnota |
|---|---|
| `MAIL_USER` | Gmail adresa, z ktorej sa posiela |
| `MAIL_PASSWORD` | heslo aplikácie z https://myaccount.google.com/apppasswords (nie bežné heslo) |
| `MAIL_TO` | príjemca, viacerí oddelení čiarkou |

## Skúška
Actions → Počasie mailom → Run workflow. Bez zaškrtnutia iba vyrobí PDF (na stiahnutie dole v behu), so zaškrtnutím ho aj pošle.

## Zmeny
- Čas: `.github/workflows/pocasie.yml`
- Deň hore, počet strán, texty: začiatok súboru `pocasie.py`
- Logo: ulož `logo.png` vedľa `pocasie.py`

Keď predpoveď chýba alebo je stará, mail sa nepošle a beh skončí chybou.

Dáta: [MET Norway](https://api.met.no/), CC BY 4.0. Písma: Open Sans a Crimson Text, licencia OFL v priečinku `fonts`.
