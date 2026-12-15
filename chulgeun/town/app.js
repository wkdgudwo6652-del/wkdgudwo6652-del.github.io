import { slots, grades, labels, grow, attendance, level } from "./growth.js";
import { garage } from "./garage.js";
const num = (n) =>
  n == null ? "연동 대기" : Number(n).toLocaleString("ko-KR");
const bar = (value, max) =>
  `<progress value="${Math.min(value, max)}" max="${Number(max)}"></progress>`;
function readProfile(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}").profile;
  } catch {
    return null;
  }
}
export async function mount({
  root,
  active,
  avatar,
  esc,
  user,
  admin,
  date,
  history,
  request,
}) {
  if (user == null) throw Error();
  const today = date(),
    key = "dealer-town.v1." + user;
  let data = request
    ? await request("read", {})
    : {
        days: attendance((await history(today.slice(0, 7))).records),
        profile: readProfile(key),
      };
  if (!active()) return;
  const host = document.createElement("div");
  root.replaceChildren(host);
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML =
    '<link rel="stylesheet" href="./town/style.css"><section></section>';
  const view = shadow.querySelector("section");
  let page = data.profile ? "home" : "edit",
    slot = "hair",
    draft,
    game,
    busy = false,
    notice = "",
    celebrate = "",
    ranking = "level",
    peer = null;
  const pages = {
    home: "내 차고",
    edit: "옷장",
    car: "자동차",
    badges: "업적 도감",
    hall: "명예의 전당",
    daily: "일일 정산",
  };
  const btn = (act, text, on = false, disabled = false) =>
    `<button type="button" data-act="${esc(act)}" class="${on ? "on" : ""}" ${disabled ? "disabled" : ""}>${esc(text)}</button>`;
  const item = (id) => game.catalog.find((x) => x.id === id);
  function look(p, own = true) {
    return Object.fromEntries(
      Object.keys(slots).map((k) => {
        const i = item(p[k]);
        return [
          k,
          i?.slot === k && (!own || game.owned.has(i.id)) ? Number(i.style) : 0,
        ];
      }),
    );
  }
  function reset() {
    game = grow(data, today);
    draft = {
      name: "딜러",
      title: "",
      ...Object.fromEntries(Object.keys(slots).map((k) => [k, k + "0"])),
      ...data.profile,
    };
    for (const k in slots)
      if (!game.owned.has(draft[k]) || item(draft[k])?.slot !== k)
        draft[k] = k + "0";
    if (!titles().includes(draft.title)) draft.title = "";
  }
  function titles() {
    return ["", ...game.progress.filter((b) => b.date).map((b) => b.name)];
  }
  reset();
  function profile(p, lv, own) {
    return (
      garage(look(p, own), lv, avatar) +
      `<article><strong>${esc(p.name)} · Lv.${Number(lv)}</strong>　${esc(p.title || (own ? game.title : ""))}
${own ? bar(game.need ? game.rest : 1, game.need || 1) + "<small>" + num(game.xp) + " EXP · " + (game.need ? num(game.need - game.rest) + " EXP 후 레벨업" : "최고 레벨") + "</small>" : ""}
<p>${Object.keys(slots)
        .map((k) => esc(item(p[k])?.name))
        .join(" · ")}</p></article>`
    );
  }
  function badge(b) {
    return `<article><strong>${b.date ? "★" : "◇"} ${esc(b.name)}</strong><p>${esc(b.date || "진행 중")} · ${num(b.value)} / ${num(b.target)}</p>${bar(b.value, b.target)}<small>보상　${esc(item(b.item)?.name)}</small></article>`;
  }
  function editor() {
    return `<article><h3>${data.profile ? "스타일 변경" : "내 딜러 만들기"}</h3>
<label>닉네임 <input maxlength="16" value="${esc(draft.name)}" name="name"></label>
<label>칭호 <select name="title">${titles()
      .map(
        (t) =>
          `<option value="${esc(t)}" ${t === draft.title ? "selected" : ""}>${esc(t || game.title + " (자동)")}</option>`,
      )
      .join("")}</select></label>
<div>${Object.entries(slots)
      .map(([k, v]) => btn("slot:" + k, v, k === slot))
      .join("")}</div>
<div class="grid">${game.catalog
      .filter((i) => i.slot === slot)
      .map((i) => {
        const b = game.progress.find((x) => x.item === i.id),
          locked = !game.owned.has(i.id);
        return `<div class="grade g${Number(i.grade)}">${btn("wear:" + i.id, (locked ? "🔒 " : "") + i.name, draft[slot] === i.id, locked)}<small>${grades[i.grade]} ${locked ? (b ? esc(b.name) + " " + num(b.value) + "/" + num(b.target) : "관리자 지급") : ""}</small></div>`;
      })
      .join("")}</div>${btn("save", "캐릭터 저장", true)}</article>`;
  }
  function daily() {
    const d = game.day,
      done = data.settled?.includes(today);
    const wins = game.progress.filter((b) => b.date === today);
    return `<article><h3>${today} · 일일 정산</h3><p>출근 ${esc(d.checkIn || "—")} ${esc(d.status)}　퇴근 ${esc(d.checkOut || "—")}</p>
${["calls", "reviews", "meetings", "contracts", "deliveries", "sales", "revenue"].map((k) => `<p class="line">${k === "revenue" ? "실행매출" : labels[k]} <b>${num(d[k])}${d[k] != null && ["sales", "revenue"].includes(k) ? "원" : ""}</b></p>`).join("")}
<h3>오늘 +${num(game.ledger[today] || 0)} EXP</h3>
<p>신규 업적 · 획득 아이템</p>${wins.map((b) => esc(b.name) + " → " + esc(item(b.item)?.name)).join("<br>") || "없음"}
<div>${btn("settle", done ? "정산 완료" : !d.checkOut ? "퇴근 후 정산 가능" : request ? "정산 완료하기" : "예상 정산 확인", true, done || !d.checkOut)}</div></article>`;
  }
  function home() {
    const day = game.day;
    const missions = data.missions ?? [
      { name: "정상 출근", value: day.in || 0, target: 1 },
      { name: "퇴근", value: day.out || 0, target: 1 },
      {
        name: "목표 콜",
        value: day.calls,
        target: day.goal ?? data.config?.goal ?? 100,
      },
    ];
    return `<article><h3>오늘의 영업 미션</h3>${missions.map((m) => `<p class="line">${esc(m.name)}<b>${num(m.value)} / ${num(m.target)}</b></p>${bar(m.value || 0, m.target)}`).join("")}
${btn("daily", "일일 정산 →", true)} ${btn("refresh", "새로고침")}</article>
<h3>최근 획득한 업적</h3>${
      game.progress
        .filter((b) => b.date)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 3)
        .map(badge)
        .join("") || "<p>첫 출근으로 안경을 해금해 보세요.</p>"
    }`;
  }
  function hall() {
    const options = {
      level: "레벨",
      revenue: "월 매출",
      contracts: "월 계약",
      calls: "월 콜",
      xp: "월 EXP",
      badges: "업적",
      meetings: "월 미팅",
      reviews: "월 심사",
    };
    const rows = data.board?.[ranking] || [];
    return `<article><h3>명예의 전당</h3>${Object.entries(options)
      .map(([k, v]) => btn("rank:" + k, v, k === ranking))
      .join("")}
${rows.map((r, i) => "<div>" + btn("peer:" + i, (r.rank === 1 ? "👑 " : "") + r.rank + "위 · " + r.profile.name + " · Lv." + r.level, peer === i) + "</div>").join("") || "<p>공개된 순위가 없습니다.</p>"}
<small>월 마감 후 부문별 1위에게 전용 왕관과 칭호 지급</small></article>${rows[peer] ? profile(rows[peer].profile, rows[peer].level, false) : ""}`;
  }
  let manager;
  if (admin && request && data.management) {
    const { management } = await import("./management.js");
    manager = management;
    pages.admin = "관리";
  }
  function render() {
    if (!active()) return;
    const editing = ["edit", "car"].includes(page);
    view.innerHTML = `<nav>${Object.entries(pages)
      .map(([k, v]) =>
        btn(k, v, k === page, !data.profile && !["edit", "car"].includes(k)),
      )
      .join("")}</nav>
${request ? "" : "<aside>이번 달 출퇴근 기준 예상치 · 외형은 이 기기에만 저장됩니다. 영업 실적·공식 보상·순위는 서버 연결 대기 중입니다.</aside>"}
<div role="status">${esc(notice)}</div>${celebrate}
<div class="layout"><div class="hero">${profile(draft, game.lv, true)}</div><div>${editing ? editor() : page === "daily" ? daily() : page === "badges" ? '<div class="grid">' + game.progress.map(badge).join("") + "</div>" : page === "hall" ? hall() : page === "admin" ? manager(data, esc) : home()}</div></div>`;
  }
  view.onsubmit = (e) => e.preventDefault();
  view.oninput = (e) => {
    if (["edit","car"].includes(page) && ["name", "title"].includes(e.target.name))
      draft[e.target.name] = e.target.value;
  };
  async function update(action, payload) {
    if (request) {
      const next = await request(action, { ...payload, version: data.version });
      if (!active()) return;
      if (action === "save" && !next.profile) throw Error();
      grow(next, today);
      data = next;
    } else if (action === "save") {
      localStorage.setItem(key, JSON.stringify({ profile: draft }));
      data.profile = { ...draft };
    } else if (action === "read")
      data.days = attendance((await history(today.slice(0, 7))).records);
    reset();
  }
  view.onclick = async (e) => {
    const action = e.target.closest("button")?.dataset.act;
    if (!action || busy || !active()) return;
    if (date() !== today) {
      view.textContent = "날짜가 바뀌었습니다. 탭을 다시 열어 주세요.";
      return;
    }
    const [a, id] = action.split(":");
    notice = "";
    celebrate = "";
    busy = true;
    view.inert = true;
    try {
      if (Object.hasOwn(pages, a)) {
        if (!data.profile && !["edit", "car"].includes(a)) return;
        if (!["edit", "car"].includes(a)) reset();
        page = a;
        slot = a === "car" ? "car" : "hair";
      } else if (a === "slot") {
        slot = id;
        page = id === "car" ? "car" : "edit";
      } else if (a === "wear" && game.owned.has(id) && item(id)?.slot === slot)
        draft[slot] = id;
      else if (a === "save") {
        draft.name = draft.name.trim();
        if (!draft.name) {
          notice = "닉네임을 입력하세요.";
          return;
        }
        await update("save", { profile: draft });
        page = "home";
        notice = request ? "저장했습니다." : "이 기기에 저장했습니다.";
      } else if (a === "refresh") await update("read", {});
      else if (a === "rank") {
        ranking = id;
        peer = null;
      } else if (a === "peer") peer = Number(id);
      else if (
        a === "settle" &&
        game.day.checkOut &&
        !data.settled?.includes(today)
      ) {
        if (request) await update("settle", { date: today });
        if (request && !data.settled?.includes(today)) throw Error();
        const points = game.ledger[today] || 0;
        const up = game.lv > level(game.xp - points, data.config?.levels).lv;
        celebrate = `<div class="reward" role="status">${request ? "정산 완료" : "예상"} +${num(points)} EXP ${up ? "<strong>✦ LEVEL UP! Lv." + game.lv + "</strong>" : ""}</div>`;
      } else if (a === "manage" && manager) {
        const form = e.target.closest("form");
        if (!form.reportValidity()) return;
        await update("manage", Object.fromEntries(new FormData(form)));
        notice = "관리 설정이 반영되었습니다.";
      }
    } catch {
      notice = "요청을 완료하지 못했습니다. 새로고침 후 다시 확인하세요.";
    } finally {
      busy = false;
      view.inert = false;
      render();
      if (celebrate && active()) {
        const reward = view.querySelector(".reward");
        reward.scrollIntoView({ block: "center" });
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const meter = view.querySelector(".hero progress");
          const end = meter.value;
          const start = performance.now();
          function animate(now) {
            if (!meter.isConnected) return;
            const t = Math.min(1, Math.max(0, (now - start) / 900));
            meter.value = end * t;
            if (t < 1) requestAnimationFrame(animate);
          }
          requestAnimationFrame(animate);
        }
      }
    }
  };
  render();
}
