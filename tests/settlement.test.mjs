import { test } from "node:test";
import assert from "node:assert/strict";
import { summary, entry } from "../chulgeun/settlement.js";
const counts = { calls: 10, contracts: 0, deliveries: 1, meetings: 3 };
const date = "2026-12-15";
const data = {
  team: "A",
  date,
  version: 2,
  lead: true,
  can_write: true,
  can_close: true,
  final: false,
  mine: counts,
  total: counts,
  others: [
    { ...counts, team: "B", date, final: false },
    { ...counts, team: "C", date, final: true, staff: ["private"] },
    { ...counts, team: "D", date: "2026-12-14", final: true },
  ],
};
test("다른 팀·날짜 응답 거부", () => {
  assert.throws(() => summary(data, "B", date, true));
  assert.throws(() => summary(data, "A", "2026-12-14", true));
});
test("직책과 서버 권한이 모두 있어야 팀 합계 표시", () => {
  for (const [lead, tl] of [
    [true, false],
    [false, true],
  ]) {
    const s = summary({ ...data, lead }, "A", date, tl);
    assert.equal(s.total, null);
    assert.deepEqual(s.others, []);
    assert.equal(s.closable, false);
  }
});
test("TL에게 당일 타 팀 최종 합계만 표시하고 개인 필드 제거", () => {
  assert.deepEqual(summary(data, "A", date, true).others, [
    { team: "C", ...counts },
  ]);
});
test("마감 시 수정과 재확정 금지", () => {
  const s = summary({ ...data, final: true }, "A", date, true);
  assert.equal(s.editable, false);
  assert.equal(s.closable, false);
});
test("정수만 전송하고 직원과 팀 필드 제외", () => {
  const row = {
    calls: "10",
    contracts: "0",
    deliveries: "1",
    meetings: "3",
    team: "B",
    employee: 3,
  };
  assert.deepEqual(entry(row), counts);
  for (const calls of ["", "-1", "3.4", "1e3", "1000000"])
    assert.throws(() => entry({ ...row, calls }));
});
