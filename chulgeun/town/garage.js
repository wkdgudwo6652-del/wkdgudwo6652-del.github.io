// Orthographic showroom with a raised tile deck.
export function garage(look, lv, avatar) {
  const { hair, suit, extra, car, shoes } = look;
  const gold = lv >= 40 ? "#ffcd57" : lv >= 10 ? "#63f6cf" : "#8acaff";
  const paint = [
    "#eff6ff",
    "#b5f843",
    "#36cceb",
    "#4d87ff",
    "#a093fa",
    "#ff9446",
    "#ffc441",
    "#ff4667",
  ][car];
  const height = [35, 43, 34, 35, 37, 52, 33, 24][car];
  const shoe = ["#f7fafc", "#212435", "#ffc44b"][shoes];
  const accessory = ["", "", "", "⌚", "💼", "", "🏆", "💎"][extra] || "";
  const blocks = Array.from({ length: 20 }, (_, i) => {
    let h = 25 + ((i * 71) % 92),
      x = i * 35;
    return `<g transform="translate(${x} ${147 - h})"><rect width="31" height="${h}" fill="${i % 2 ? "#30427b" : "#435295"}"/>${Array.from({ length: Math.floor(h / 13) }, (_, j) => `<path d="M5 ${j * 13 + 6}h5m5 0h8" stroke="${(i + j) % 3 ? "#7698e2" : "#ffe19a"}" stroke-width="4"/>`).join("")}</g>`;
  }).join("");
  const wheel = (x) =>
    `<g transform="translate(${x} 7) skewY(13)"><ellipse rx="19" ry="23" fill="#101629"/><ellipse rx="12" ry="15" fill="${car > 4 ? "#ffdb80" : "#96b3cf"}"/><path d="M0 -12V12M-10 -6L10 6M-10 6L10 -6" stroke="#243553" stroke-width="4"/></g>`;
  return `<svg role="img" aria-label="도심 전망의 개인 차고와 딜러 캐릭터" viewBox="0 0 680 350" style="display:block;width:100%">
<defs><linearGradient id="skyDT" x2="0" y2="1"><stop stop-color="#5967da"/><stop offset=".42" stop-color="#ffa18e"/><stop offset="1" stop-color="#252449"/></linearGradient>
<pattern id="tilesDT" width="100" height="48" patternUnits="userSpaceOnUse"><path d="M0 24L50 0L100 24L50 48Z" fill="none" stroke="#57769c"/></pattern></defs>
<path fill="url(#skyDT)" d="M0 0H680V350H0Z"/><circle cx="506" cy="66" r="38" fill="#ffe9b3"/>${blocks}
<path fill="#172449" d="M0 144H680V350H0Z"/>
<path fill="#334e77" d="M-60 202L302 58L755 223L420 390Z"/><path fill="url(#tilesDT)" d="M-60 202L302 58L755 223L420 390Z"/>
<path fill="#202f57" d="M0 35L303 -76V68L0 188Z"/><path fill="#101c3e" d="M18 52L282 -48V60L18 164Z"/>
<g transform="translate(40 92) skewY(-21)" fill="${gold}"><rect y="-42" width="117" height="6"/><text font-size="32" font-weight="1000" letter-spacing="2">DEALER</text><text y="32" font-size="30" font-weight="1000">TOWN</text></g>
<path d="M0 186L301 66L680 202M303 0V65M632 0V183" stroke="${gold}" stroke-width="6" fill="none"/>
<path d="M275 208L429 137L635 219L489 301Z" stroke="#93b4de" stroke-width="3" fill="#263958"/>
<g transform="translate(${car === 1 ? 360 : 320} 198) skewY(21) scale(${[0.93, 0.72, 0.9, 1, 1.09, 1.05, 1.02, 1.1][car]} ${car === 5 ? 1.2 : 1})">
<path fill="#10192f" d="M-15 15L68 -55H278L198 28H0Z"/>
<path fill="${paint}" d="M0 6V-28L61 -${height + 39}H206L275 -58V-23L202 19Z"/>
<path fill="#16294a" d="M22 -29L70 -${height + 32}H167L213 -48L163 -22H33Z"/>
<path fill="#526c97" d="M98 -${height + 28}H162L199 -49L150 -48Z"/>
<path stroke="${paint}" stroke-width="6" d="M88 -${height + 30}L74 -22M156 -${height + 30}L130 -21"/>
<path fill="${paint}" d="M0 -28L148 -21L207 -51H275L202 -6L0 -8Z"/>
<path fill="#fff" opacity=".38" d="M148 -21L207 -51L275 -57L202 -9Z"/>
<path fill="#040b24" d="M209 -2L270 -40V-26L209 12Z"/><path stroke="#eafffd" stroke-width="7" d="M196 -7L224 -22M260 -43L275 -53"/><path stroke="#ff5661" stroke-width="8" d="M0 -17H17"/>
${wheel(38)}${wheel(160)}${car === 7 ? '<path d="M-7 -41H45L7 -25" fill="#122137"/>' : ""}</g>
<ellipse cx="170" cy="278" rx="80" ry="21" fill="#152347" stroke="${gold}" stroke-width="4"/>
<g transform="translate(98 89)"><g fill="#172338"><rect x="36" y="139" width="32" height="43"/><rect x="77" y="139" width="32" height="43"/></g>
<path d="M28 183H68M77 183H117" stroke="${shoe}" stroke-width="15"/>
${avatar({ s: 0, h: hair, hc: 1, o: [0, 0, 1, 2, 2][suit], sh: [6, 2, 7, 1, 5][suit], a: extra === 1 ? 1 : extra === 2 ? 5 : extra === 5 || extra >= 8 ? 6 : 0 }).replace("<svg ", '<svg width="144" height="144" ')}
<text x="${extra === 7 ? 85 : 110}" y="145" font-size="${extra === 7 ? 22 : 40}">${accessory}</text>
${extra >= 8 ? `<circle cx="72" cy="12" r="7" fill="${["gold", "cyan", "lime", "pink", "orange"][extra - 8]}"/>` : ""}</g>
${lv >= 10 ? '<text x="250" y="106" font-size="40">🏆</text>' : ""}
<text x="340" y="326" text-anchor="middle" fill="${gold}" font-size="14" font-weight="800" letter-spacing="4">PRIVATE GARAGE ・ LV ${Number(lv)}</text></svg>`;
}
