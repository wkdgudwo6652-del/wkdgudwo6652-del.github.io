const fields = {
  calls: "콜",
  contracts: "계약",
  deliveries: "인도",
  meetings: "미팅",
};
const keys = Object.keys(fields);
function counts(row) {
  return Object.fromEntries(
    keys.map((k) => {
      if (!Number.isSafeInteger(row[k]) || row[k] < 0)
        throw Error("Invalid count");
      return [k, row[k]];
    }),
  );
}
export function entry(values) {
  return counts(
    Object.fromEntries(
      keys.map((k) => {
        if (!/^\d+$/.test(values[k]) || Number(values[k]) > 999999)
          throw Error("Invalid entry");
        return [k, Number(values[k])];
      }),
    ),
  );
}
// Project only the permitted summary. The RPC must enforce the same scope before responding.
export function summary(data, team, date, tl) {
  if (
    !team ||
    data.team !== team ||
    data.date !== date ||
    typeof data.final !== "boolean" ||
    !Number.isSafeInteger(data.version)
  )
    throw Error("Invalid scope");
  const canLead = tl && data.lead === true;
  return {
    version: data.version,
    final: data.final,
    mine: data.mine == null ? null : counts(data.mine),
    editable: !data.final && data.can_write === true,
    total: canLead ? counts(data.total) : null,
    closable: canLead && !data.final && data.can_close === true,
    others: canLead
      ? (data.others || [])
          .filter(
            (r) =>
              r.final === true &&
              r.date === date &&
              typeof r.team === "string" &&
              r.team &&
              r.team !== team,
          )
          .map((r) => ({ team: r.team, ...counts(r) }))
      : [],
  };
}

export function mount(root, { team, tl, today, request, active }) {
  const ui = document.createElement("div");
  root.replaceChildren(ui);
  const shadow = ui.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <link rel="stylesheet" href="./settlement.css">
    <header><div><small>DAILY REPORT</small><h2>일일 정산</h2><b id="team"></b></div>
    <div class="tools"><input type="date" aria-label="정산일" required><button id="refresh">새로고침</button></div></header>
    <p id="notice" role="status"></p>
    <section id="own" hidden><div class="row"><h3>내 실적</h3><span id="state"></span></div>
    <form><div class="grid">${keys.map((k) => `<label>${fields[k]}<input name="${k}" type="text" inputmode="numeric" pattern="[0-9]{1,6}" maxlength="6" required placeholder="0"></label>`).join("")}</div>
    <footer><small id="hint"></small><button class="primary" type="submit">정산 제출</button></footer></form></section>
    <section id="group" hidden><div class="row"><h3>우리 팀 합계</h3><button id="close">팀 정산 확정</button></div><div class="grid" id="totals"></div><small>팀 정산을 확정하면 입력이 잠기고 다른 팀 TL에게 합계만 공개됩니다.</small></section>
    <section id="other" hidden><h3>다른 팀 최종 정산</h3><table><thead><tr><th>팀</th>${keys.map((k) => "<th>" + fields[k] + "</th>").join("")}</tr></thead><tbody></tbody></table>
    <p id="empty">확정된 다른 팀 정산이 없습니다.</p></section>`;
  const get = (s) => shadow.querySelector(s);
  const picker = get("[type=date]"),
    form = get("form"),
    notice = get("#notice");
  let date = today(),
    state = null,
    busy = false;
  picker.value = picker.max = date;
  get("#team").textContent = team || "소속 팀 없음";
  function render() {
    get("#own").hidden = !state;
    get("#group").hidden = get("#other").hidden = !state?.total;
    get("tbody").replaceChildren();
    get("#totals").replaceChildren();
    if (!state) return;
    get("#state").textContent = state.final
      ? "팀 확정 완료"
      : state.mine
        ? "제출 완료"
        : "미제출";
    for (const k of keys) {
      const input = form.elements.namedItem(k);
      input.value = state.mine?.[k] ?? "";
      input.disabled = !state.editable;
      if (state.total) {
        const tile = document.createElement("div"),
          amount = document.createElement("strong");
        amount.textContent = state.total[k].toLocaleString("ko-KR");
        tile.append(fields[k], amount);
        get("#totals").append(tile);
      }
    }
    get(".primary").hidden = !state.editable;
    get(".primary").textContent = state.mine ? "수정 제출" : "정산 제출";
    get("#hint").textContent = state.editable
      ? "본인 실적만 입력하세요. 실적이 없으면 0을 입력하세요."
      : state.final
        ? "팀 정산이 확정되어 수정할 수 없습니다."
        : "조회만 가능합니다.";
    get("#close").hidden = !state.closable;
    get("#empty").hidden = !!state.others.length;
    for (const row of state.others) {
      const tr = get("tbody").insertRow();
      for (const value of [
        row.team,
        ...keys.map((k) => row[k].toLocaleString("ko-KR")),
      ])
        tr.insertCell().textContent = value;
    }
  }
  async function run(action, values = null) {
    if (busy || !active()) return;
    if (!request || !team) {
      notice.textContent =
        "정산 서버와 소속 팀 확인 후 이용할 수 있습니다. 아직 입력과 조회는 제공되지 않습니다.";
      picker.disabled = get("#refresh").disabled = true;
      return;
    }
    if (
      (action === "save" && !state?.editable) ||
      (action === "close" && !state?.closable)
    )
      return;
    const args = {
      p_action: action,
      p_date: date,
      p_version: action === "read" ? null : state.version,
      p_counts: values,
    };
    busy = true;
    ui.inert = true;
    notice.textContent =
      action === "read" ? "집계를 불러오는 중입니다…" : "처리 중입니다…";
    try {
      const result = await request(args);
      if (!active()) return;
      const next = summary(result, team, date, tl);
      if (
        (action === "close" && !next.final) ||
        (action === "save" && keys.some((k) => next.mine?.[k] !== values[k]))
      )
        throw Error();
      state = next;
      notice.textContent =
        action === "save"
          ? "내 실적을 저장했습니다."
          : action === "close"
            ? "팀 정산을 확정했습니다."
            : "";
    } catch {
      state = null;
      notice.textContent =
        "정산 상태를 확인할 수 없습니다. 새로고침으로 최신 내역을 확인하세요.";
    } finally {
      busy = false;
      ui.inert = false;
      if (active()) render();
    }
  }
  function dirty() {
    return (
      state?.editable &&
      keys.some(
        (k) =>
          form.elements.namedItem(k).value !== String(state.mine?.[k] ?? ""),
      )
    );
  }
  function reload() {
    picker.max = today();
    if (
      !picker.checkValidity() ||
      (dirty() && !confirm("제출하지 않은 내용을 지우고 다시 조회할까요?"))
    ) {
      picker.value = date;
      return;
    }
    date = picker.value;
    state = null;
    render();
    run("read");
  }
  picker.onchange = reload;
  get("#refresh").onclick = reload;
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      run("save", entry(Object.fromEntries(new FormData(form))));
    } catch {
      notice.textContent = "모든 항목에 0~999999 범위의 정수를 입력하세요.";
    }
  };
  get("#close").onclick = () => {
    if (!state?.closable) return;
    if (dirty()) {
      notice.textContent =
        "작성 중인 개인 실적을 먼저 제출하거나 새로고침하세요.";
      return;
    }
    const totals = keys
      .map((k) => fields[k] + " " + state.total[k])
      .join(" · ");
    if (
      confirm(
        date +
          " " +
          team +
          "\n" +
          totals +
          "\n확정 후 수정할 수 없으며 다른 팀 TL에게 합계만 공개됩니다. 확정할까요?",
      )
    )
      run("close");
  };
  run("read");
}
