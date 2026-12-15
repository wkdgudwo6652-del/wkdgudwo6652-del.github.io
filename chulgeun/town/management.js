import { rates, labels, badges, items, grades } from "./growth.js";
export function management({ management, config = {} }, esc) {
  const { staff, log } = management;
  const choices = (name, title, pairs) =>
    `<label>${title}<select required name="${name}">${pairs.map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("")}</select></label>`;
  const field = (
    name,
    title,
    type = "text",
    value = "",
    min = 1,
    max = 1000000000,
  ) =>
    `<label>${esc(title)}<input required name="${name}" type="${type}" value="${esc(value)}" ${type === "number" ? 'min="' + min + '" max="' + max + '"' : 'maxlength="40"'}></label>`;
  const form = (op, title, body) =>
    `<form><h3>${title}</h3><input type="hidden" name="op" value="${op}">${body}<button type="button" class="on" data-act="manage">저장</button></form>`;
  const person = choices(
    "employee",
    "직원",
    staff.map((s) => [s.id, s.name]),
  );
  const reason = field("reason", "사유");
  const name = field("name", "이름");
  const item = choices(
    "item",
    "아이템",
    [...items, ...(config.items || [])].map((i) => [i.id, i.name]),
  );
  const metric = choices(
    "metric",
    "지표",
    Object.entries({
      ...labels,
      revenue: "실행매출(원)",
      monthly: "월 실행매출(원)",
      daily: "일일 최고 콜",
      streak: "연속 정상 출근",
      first: "출근 횟수",
    }),
  );
  const target = field("target", "목표", "number");
  const amount = field("amount", "보상 EXP", "number", 0, 0);
  return (
    `<article><h3>직원 성장 현황</h3>${staff.map((s) => `<p>${esc(s.name)} · Lv.${Number(s.level)} · ${Number(s.xp)} EXP · 업적 ${Number(s.badges)}</p>`).join("")}</article>` +
    form(
      "adjust",
      "경험치 조정",
      person +
        field("delta", "증감 EXP", "number", "", -1000000, 1000000) +
        reason,
    ) +
    form("grant", "아이템 지급", person + item + reason) +
    form(
      "rates",
      "지급 기준",
      field("callTarget", "일일 목표 콜", "number", config.goal ?? 100) +
        Object.entries(rates)
          .map(([k, v]) =>
            field(k, labels[k], "number", config.rates?.[k] ?? v, 0),
          )
          .join(""),
    ) +
    form(
      "level",
      "레벨별 필요 경험치",
      field("level", "현재 레벨", "number", 1, 1, 99) +
        field("need", "다음 레벨까지 EXP", "number"),
    ) +
    form(
      "badge",
      "업적 생성 · 변경",
      choices("id", "대상", [
        ["new", "새 업적"],
        ...[...badges, ...(config.badges || [])].map((b) => [
          b.id,
          config.edits?.[b.id]?.name || b.name,
        ]),
      ]) +
        name +
        metric +
        target +
        item,
    ) +
    form(
      "item",
      "아이템 추가",
      name +
        choices(
          "model",
          "외형",
          items.map((i) => [i.id, i.name]),
        ) +
        choices(
          "grade",
          "등급",
          grades.map((g, i) => [i, g]),
        ),
    ) +
    form(
      "mission",
      "미션 설정",
      name +
        choices("period", "주기", [
          ["day", "일일"],
          ["week", "주간"],
        ]) +
        metric +
        target +
        amount,
    ) +
    form(
      "event",
      "시즌 이벤트 생성",
      name +
        field("start", "시작", "date") +
        field("end", "종료", "date") +
        metric +
        target +
        amount,
    ) +
    `<article><h3>경험치 · 아이템 이력</h3>${log.map((l) => "<p>" + esc(l.at) + " · " + esc(l.employee) + " · " + esc(l.summary) + "</p>").join("") || "기록 없음"}</article>`
  );
}
