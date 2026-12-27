# Počasie

**Stránka: [drejk-r.github.io/pocasie-arcadia](https://drejk-r.github.io/pocasie-arcadia/)**

Stránka pre recepciu: ukáže predpoveď pre Bratislavu na hotovom plagáte A4 a stiahne ho ako PDF alebo vytlačí.

- Vyberieš, ktorý deň je hore (predvolený je zajtrajšok), dole sú ďalšie 3 dni.
- Piktogram aj teplotu môžeš zmeniť. **Vrátiť** obnoví hodnotu z predpovede.
- Predpoveď sa sťahuje pri otvorení a potom každú hodinu. Stránka upozorní, keď je stará.

Obyčajné HTML, CSS a JavaScript bez inštalácie, beží na GitHub Pages. Texty a rozloženie plagátu sú v `js/poster.js`, piktogramy v `js/icons.js`. Testy: `npm test`. Pred každým zverejnením spusti `npm run version`, inak prehliadače zmiešajú starú a novú verziu.

Dáta: [MET Norway](https://api.met.no/), CC BY 4.0. Písma (OFL): Open Sans, Crimson Text, Merriweather, Inter. PDF: pdf-lib a fontkit (MIT).
