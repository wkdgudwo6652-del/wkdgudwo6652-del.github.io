import test from "node:test";
import assert from "node:assert/strict";
import {
  grow,
  attendance,
  level,
  badges,
  items,
} from "../chulgeun/town/growth.js";
const today = "2026-12-15";
const day = {
  date: today,
  in: 1,
  out: 1,
  first: 1,
  calls: 100,
  reviews: 1,
  meetings: 1,
  contracts: 1,
  deliveries: 1,
  revenue: 1999999,
  week: 1,
  month: 1,
};
test("재조회·정정·삭제는 같은 날짜를 대체한다", () => {
  const g = grow({ days: [day, day] }, today);
  assert.equal(g.xp, 3050);
  assert(g.owned.has("suit1"));
  const corrected = grow({ days: [day, { ...day, contracts: 0 }] }, today);
  assert.equal(corrected.xp, 2550);
  assert(!corrected.owned.has("suit1"));
  assert.equal(grow({ days: [] }, today).xp, 0);
});
test("관리 기준, 이력, 레벨, 명성 잔여치", () => {
  assert.equal(
    grow(
      {
        days: [{ date: today, contracts: 2 }],
        config: { rates: { contracts: 800 } },
        adjustment: -50,
      },
      today,
    ).xp,
    1550,
  );
  assert.equal(level(500).lv, 2);
  assert.equal(level(500, { 1: 800 }).lv, 1);
  assert.equal(level(540000).rest, 5400);
});
test("월 경계, 근무일, 월 우승, 아이템", () => {
  const days = Array.from({ length: 5 }, (_, i) => ({
    ...day,
    date: "2026-12-0" + (i + 1),
    scheduled: true,
    revenue: 1400000,
    winners: [0],
  }));
  const g = grow(
    { days: [{ date: "2026-11-30", revenue: 4000000 }, ...days] },
    today,
  );
  for (const id of ["extra8", "suit2", "shoes1"]) assert(g.owned.has(id));
  assert(!g.owned.has("car6"));
  assert.equal(g.progress.find((b) => b.key === "streak").date, "2026-12-05");
  assert(badges.every((b) => items.some((i) => i.id === b.item)));
});
test("지각 출근은 정상 출근 점수를 제외하고 첫 출근만 인정", () => {
  const days = attendance([
    { work_date: today, check_in: "10:00", status: "지각" },
  ]);
  const g = grow({ days }, today);
  assert.equal(g.xp, 0);
  assert(g.owned.has("extra1"));
});
