export const rates = {
  in: 50,
  out: 50,
  goal: 100,
  reviews: 100,
  meetings: 150,
  contracts: 500,
  deliveries: 500,
  revenue: 300,
  week: 300,
  month: 1000,
};
export const labels = {
  in: "정상 출근",
  out: "정상 퇴근",
  goal: "콜 목표",
  reviews: "심사",
  meetings: "미팅",
  contracts: "계약",
  deliveries: "인도",
  revenue: "실행매출 100만원",
  week: "주간 만근",
  month: "월간 만근",
  calls: "콜",
  sales: "계약매출",
};
export const slots = {
  hair: "헤어",
  suit: "의상",
  shoes: "신발",
  extra: "액세서리",
  car: "자동차",
};
export const grades = ["일반", "희귀", "영웅", "전설", "신화"];
export const crowns = ["매출왕", "계약왕", "콜왕", "미팅왕", "심사왕"];
export const items = Object.entries({
  hair: ["단정", "스파이크", "긴 머리", "가르마", "숏컷", "포니테일", "웨이브"],
  suit: [
    "기본 셔츠",
    "비즈니스 캐주얼",
    "정장",
    "프리미엄 정장",
    "한정판 정장",
  ],
  shoes: ["스니커즈", "로퍼", "골드 부츠"],
  extra: [
    "없음",
    "안경",
    "선글라스",
    "시계",
    "가방",
    "왕관",
    "트로피",
    "명품 브로치",
    ...crowns.map((x) => x + " 왕관"),
  ],
  car: [
    "기본 자동차",
    "경차",
    "준중형 세단",
    "중형 세단",
    "대형 세단",
    "프리미엄 SUV",
    "고급 수입차",
    "슈퍼카",
  ],
}).flatMap(([slot, names]) =>
  names.map((name, style) => ({
    id: slot + style,
    slot,
    name,
    style,
    grade:
      slot === "hair"
        ? 0
        : slot === "car"
          ? [0, 1, 1, 2, 2, 3, 3, 4][style]
          : Math.min(4, style),
  })),
);
export const badges = [
  ["첫 출근", "first", 1, "extra1"],
  ["5근무일 연속 정상 출근", "streak", 5, "shoes1"],
  ["월간 만근", "month", 1, "suit3"],
  ["정상 출근 100일", "in", 100, "shoes2"],
  ["하루 100콜", "daily", 100, "car1"],
  ["누적 1,000콜", "calls", 1000, "extra2"],
  ["누적 10,000콜", "calls", 10000, "extra5"],
  ["심사 100건", "reviews", 100, "extra3"],
  ["미팅 50건", "meetings", 50, "extra4"],
  ["첫 계약", "contracts", 1, "suit1"],
  ["계약 10건", "contracts", 10, "car2"],
  ["계약 50건", "contracts", 50, "car3"],
  ["계약 100건", "contracts", 100, "car4"],
  ["인도 100건", "deliveries", 100, "car5"],
  ...[700, 1000, 1400, 2000].map((n, i) => [
    "월 실행매출 " + n + "만원",
    "monthly",
    n * 10000,
    ["suit2", "car6", "suit4", "car7"][i],
  ]),
  ...crowns.map((x, i) => ["월간 " + x, "winner" + i, 1, "extra" + (8 + i)]),
  ["첫 인도", "deliveries", 1, "extra6"],
  ["미팅 100건", "meetings", 100, "extra7"],
].map(([name, key, target, item], i) => ({
  id: "b" + i,
  name,
  key,
  target,
  item,
}));
const titles = [
  [1, "신입 딜러"],
  [10, "주니어 딜러"],
  [20, "프로 딜러"],
  [30, "시니어 딜러"],
  [40, "마스터 딜러"],
  [50, "엘리트 딜러"],
  [70, "레전드 딜러"],
  [90, "그랜드 마스터"],
  [100, "딜러타운의 전설"],
];
export function level(xp, levels = {}) {
  let lv = 1,
    rest = Math.max(0, xp);
  while (lv < 100) {
    let need = Number(levels[lv]) || 500 + 100 * (lv - 1);
    if (need <= 0) throw Error("레벨 설정 오류");
    if (rest < need)
      return {
        lv,
        rest,
        need,
        title: titles.filter(([n]) => lv >= n).at(-1)[1],
      };
    rest -= need;
    lv++;
  }
  return { lv, rest, need: 0, title: titles.at(-1)[1] };
}
export function attendance(records) {
  return records.map((r) => ({
    date: r.work_date,
    checkIn: r.check_in,
    checkOut: r.check_out,
    status: r.status,
    in: +!!(r.check_in && r.status === "정상"),
    out: +!!r.check_out,
    first: +!!r.check_in,
  }));
}
// One complete replacement per KST work date. Only the server confirms calendars and winners.
export function grow(snapshot, today) {
  const { days, config = {}, adjustment = 0, grants = [] } = snapshot;
  const rules = [...badges, ...(config.badges || [])].map((b) => ({
    ...b,
    ...config.edits?.[b.id],
  }));
  const catalog = [...items, ...(config.items || [])];
  const owned = new Set([
    ...catalog
      .filter((i) => i.grade === 0 && items.includes(i))
      .map((i) => i.id),
    ...grants,
  ]);
  const totals = Object.create(null),
    dates = Object.create(null),
    ledger = {},
    months = {};
  let xp = Number(adjustment),
    streak = 0;
  const unique = new Map(days.map((d) => [d.date, d]));
  for (const date of [...unique.keys()].sort()) {
    if (date > today) continue;
    const d = unique.get(date),
      m = date.slice(0, 7);
    const rule = { ...rates, ...config.rates, ...d.rates };
    const counts = {
      ...d,
      goal: +(d.calls >= (d.goal ?? config.goal ?? 100)),
      revenue: Math.floor((d.revenue || 0) / 1000000),
    };
    let points = Number(d.bonus || 0);
    for (const k of Object.keys(rates))
      points += (Number(counts[k]) || 0) * rule[k];
    ledger[date] = points;
    xp += points;
    for (const k of [
      "first",
      "in",
      "out",
      "calls",
      "reviews",
      "meetings",
      "contracts",
      "deliveries",
      "month",
      "week",
      "goal",
      "sales",
      "revenue",
    ])
      totals[k] = (totals[k] || 0) + (Number(d[k] ?? counts[k]) || 0);
    if (d.scheduled) streak = d.in ? streak + 1 : 0;
    totals.streak = Math.max(totals.streak || 0, streak);
    months[m] = (months[m] || 0) + Number(d.revenue || 0);
    totals.monthly = Math.max(totals.monthly || 0, months[m]);
    totals.daily = Math.max(totals.daily || 0, d.calls || 0);
    for (const i of d.winners || []) totals["winner" + i] = 1;
    for (const b of rules)
      if (!dates[b.id] && totals[b.key] >= b.target) {
        dates[b.id] = date;
        owned.add(b.item);
      }
  }
  const progress = rules.map((b) => ({
    ...b,
    value: totals[b.key] || 0,
    date: dates[b.id],
  }));
  return {
    xp,
    ledger,
    owned,
    catalog,
    progress,
    day: unique.get(today) || {},
    ...level(xp, config.levels),
  };
}
