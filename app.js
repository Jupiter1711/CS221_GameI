"use strict";

const $ = (s, r = document) => r.querySelector(s);

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const FRAC = { 0: "0", 0.25: "¼", 0.5: "½", 0.75: "¾", 1: "1" };
const frac = p => (p in FRAC ? FRAC[p] : String(+p.toFixed(2)));
const fmt = v => { let r = Math.round(v * 100) / 100; if (Object.is(r, -0)) r = 0; return String(r).replace("-", "−"); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const argmax = a => a.reduce((b, v, i) => (v > a[b] ? i : b), 0);
const argmin = a => a.reduce((b, v, i) => (v < a[b] ? i : b), 0);
const unique = (a, i) => a.filter(v => Math.abs(v - a[i]) < 1e-9).length === 1;
const BIN = ["A", "B", "C"];
const GAME1 = [[-50, 50], [1, 3], [-5, 15]];
const HALF = [0.5, 0.5];

let timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

let teams = store.get("gameI.teams", null) || [{ name: "Đội A", score: 0 }, { name: "Đội B", score: 0 }];
const saveTeams = () => store.set("gameI.teams", teams);
const teamName = i => esc(teams[i].name);

function renderScore(pulseIdx) {
  $("#score").innerHTML = teams.map((t, i) => `
    <div class="team" data-team="${i}">
      <span class="team-name" contenteditable="true" spellcheck="false" title="Bấm để đổi tên">${esc(t.name)}</span>
      <span class="team-score ${pulseIdx === i ? "pulse" : ""}">${t.score}</span>
      <span class="team-ctrl">
        <button data-act="inc" aria-label="Cộng 1 điểm">+</button>
        <button data-act="dec" aria-label="Trừ 1 điểm">−</button>
      </span>
    </div>`).join("");
}

function award(i, pts, why) {
  teams[i].score += pts;
  saveTeams();
  renderScore(i);
  toast(`${teams[i].name} +${pts} · ${why}`);
}

let toastTimer = null;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function initScore() {
  const box = $("#score");
  box.addEventListener("click", e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const i = +b.closest(".team").dataset.team;
    teams[i].score += b.dataset.act === "inc" ? 1 : -1;
    saveTeams();
    renderScore(i);
  });
  box.addEventListener("keydown", e => {
    if (e.target.classList.contains("team-name") && e.key === "Enter") { e.preventDefault(); e.target.blur(); }
  });
  box.addEventListener("focusout", e => {
    if (!e.target.classList.contains("team-name")) return;
    const i = +e.target.closest(".team").dataset.team;
    const name = e.target.textContent.trim().slice(0, 24) || (i ? "Đội B" : "Đội A");
    teams[i].name = name;
    saveTeams();
    renderScore();
    go(current);
  });
  let armed = false;
  const reset = $("#resetScore");
  reset.addEventListener("click", () => {
    if (!armed) {
      armed = true;
      reset.textContent = "Bấm lần nữa để xoá điểm";
      setTimeout(() => { armed = false; reset.textContent = "Đặt lại"; }, 3000);
      return;
    }
    armed = false;
    reset.textContent = "Đặt lại";
    teams.forEach(t => (t.score = 0));
    saveTeams();
    renderScore();
    toast("Đã đặt lại điểm");
  });
  $("#fullscreen").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  });
}

const ROUNDS = [
  { label: "Bắt đầu", mount: mountHome },
  { label: "1 · Bí ẩn", mount: mountR1 },
  { label: "2 · Halving", mount: mountR2 },
  { label: "3 · V_eval", mount: mountR3 },
  { label: "4 · Expectimax", mount: root => mountDecision(root, "exp") },
  { label: "5 · Minimax", mount: root => mountDecision(root, "min") }
];
let current = 0;

function renderTabs() {
  $("#tabs").innerHTML = ROUNDS.map((r, i) => `<button data-go="${i}" class="${i === current ? "active" : ""}">${r.label}</button>`).join("");
}

function go(i) {
  current = i;
  clearTimers();
  renderTabs();
  const main = $("#main");
  main.onclick = null;
  main.oninput = null;
  main.onchange = null;
  ROUNDS[i].mount(main);
  store.set("gameI.round", i);
}

function mountHome(root) {
  const items = [
    ["Đối thủ bí ẩn", "Overview · chọn giỏ khi chưa biết đối thủ là ai"],
    ["Halving game", "Modeling · state, Player(s), Actions(s), Succ, IsEnd, Utility"],
    ["Đoán V_eval", "Game evaluation · biết cả hai policy, ván đáng bao nhiêu?"],
    ["Expectimax", "Đối thủ ngẫu nhiên đã biết · chọn giỏ tốt nhất"],
    ["Minimax", "Đối thủ xấu nhất · chọn giỏ an toàn và Face off"]
  ];
  root.innerHTML = `
    <section class="home">
      <p class="eyebrow">CS221 · Games 1 · Nhóm 7</p>
      <h1>Chơi trước, học sau</h1>
      <p class="lead">Chia lớp thành 2 đội. Mỗi vòng ứng với một phần của bài. Bấm tên đội ở góc trên để đổi tên.</p>
      <ol class="round-list">
        ${items.map((it, i) => `<li><button data-go="${i + 1}"><span class="num">${i + 1}</span><span><b>${it[0]}</b><span class="sub">${it[1]}</span></span></button></li>`).join("")}
      </ol>
    </section>`;
}

const OPP = {
  coop: { name: "Hợp tác", desc: "luôn bốc số lớn nhất", best: "A", gets: "50" },
  adv: { name: "Đối địch", desc: "luôn bốc số nhỏ nhất", best: "B", gets: "≥ 1" },
  rand: { name: "Ngẫu nhiên", desc: "tung đồng xu", best: "C", gets: "trung bình 5" }
};
const R1_TURNS = 3;
const newR1 = () => ({ opp: pick(Object.keys(OPP)), turn: 0, picks: [[], []], phase: "play", guesses: [null, null], last: null, awarded: false });
let r1 = newR1();

function oppDraw(opp, [a, b]) {
  if (opp === "coop") return Math.max(a, b);
  if (opp === "adv") return Math.min(a, b);
  return Math.random() < 0.5 ? a : b;
}

function mountR1(root) {
  const s = r1;
  const total = i => s.picks[i].reduce((x, p) => x + p.value, 0);
  let status = "";
  if (s.phase === "play") {
    const last = s.last ? `${teamName(s.last.team)} chọn ${BIN[s.last.bin]} → đối thủ bốc <span class="big-draw ${s.last.value >= 0 ? "pos" : ""}">${fmt(s.last.value)}</span><br>` : "";
    status = `${last}Lượt của <b>${teamName(s.turn)}</b>: chọn một giỏ`;
  } else if (s.phase === "guess") {
    status = "Hết lượt. Mỗi đội đoán: đối thủ bí ẩn thuộc kiểu nào?";
  } else {
    status = `Đối thủ là <b>${OPP[s.opp].name}</b>: ${OPP[s.opp].desc}`;
  }
  const guessUI = i => {
    if (s.phase === "guess") {
      return `<div class="guess-row">${Object.keys(OPP).map(k => `<button data-guess="${i}:${k}" class="${s.guesses[i] === k ? "selected" : ""}">${OPP[k].name}</button>`).join("")}</div>`;
    }
    if (s.phase === "reveal") {
      const g = s.guesses[i];
      return `<p class="verdict ${g === s.opp ? "ok" : "bad"}">Đoán: ${g ? OPP[g].name : "không đoán"} ${g === s.opp ? "✓" : "✗"}</p>`;
    }
    return "";
  };
  root.innerHTML = `
    <header class="round-head">
      <p class="eyebrow">Vòng 1 · Overview</p>
      <h2>Đối thủ bí ẩn</h2>
      <p class="rule">Đội chọn giỏ, đối thủ bí ẩn bốc một số trong giỏ đó, số đó là điểm của đội. Mỗi đội ${R1_TURNS} lượt, rồi đoán xem đối thủ thuộc kiểu nào.</p>
    </header>
    <div class="bins">
      ${GAME1.map((b, i) => `<button class="bin" data-bin="${i}" ${s.phase !== "play" ? "disabled" : ""}><span class="bin-name">${BIN[i]}</span><span class="bin-nums">${fmt(b[0])}<i>·</i>${fmt(b[1])}</span></button>`).join("")}
    </div>
    <p class="status">${status}</p>
    <div class="tally">
      ${[0, 1].map(i => `
        <div class="tally-col ${s.phase === "play" && s.turn === i ? "active" : ""}">
          <h3>${teamName(i)} <span class="muted">· ${s.picks[i].length}/${R1_TURNS} lượt</span></h3>
          <div class="chips">${s.picks[i].map(p => `<span class="chip ${p.value < 0 ? "neg" : ""}">${BIN[p.bin]} → ${fmt(p.value)}</span>`).join("") || '<span class="muted">chưa chọn</span>'}</div>
          <p class="sum">Tổng điểm ván: <b>${fmt(total(i))}</b></p>
          ${guessUI(i)}
        </div>`).join("")}
    </div>
    <div class="actions">
      ${s.phase === "guess" ? `<button class="primary" data-act="reveal" ${s.guesses.includes(null) ? "disabled" : ""}>Lật đối thủ</button>` : ""}
      <button data-act="new">Ván mới</button>
    </div>
    ${s.phase === "reveal" ? `
      <table class="lesson">
        <tr><th>Kiểu đối thủ</th><th>Đối thủ làm gì</th><th>Nên chọn</th><th>Được</th></tr>
        ${Object.keys(OPP).map(k => `<tr class="${k === s.opp ? "hl" : ""}"><td>${OPP[k].name}</td><td>${OPP[k].desc}</td><td>Giỏ ${OPP[k].best}</td><td>${OPP[k].gets}</td></tr>`).join("")}
      </table>
      <p class="takeaway">Nước đi tốt nhất phụ thuộc vào mô hình về đối thủ.</p>` : ""}`;

  root.onclick = e => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.bin !== undefined && s.phase === "play") {
      const bin = +t.dataset.bin;
      const value = oppDraw(s.opp, GAME1[bin]);
      s.picks[s.turn].push({ bin, value });
      s.last = { team: s.turn, bin, value };
      if (s.picks[0].length >= R1_TURNS && s.picks[1].length >= R1_TURNS) s.phase = "guess";
      else s.turn = s.picks[1 - s.turn].length < R1_TURNS ? 1 - s.turn : s.turn;
      mountR1(root);
    } else if (t.dataset.guess) {
      const [i, k] = t.dataset.guess.split(":");
      s.guesses[+i] = k;
      mountR1(root);
    } else if (t.dataset.act === "reveal") {
      s.phase = "reveal";
      if (!s.awarded) {
        s.awarded = true;
        [0, 1].forEach(i => { if (s.guesses[i] === s.opp) award(i, 2, "đoán đúng đối thủ"); });
        const a = total(0), b = total(1);
        if (a !== b) setTimeout(() => award(a > b ? 0 : 1, 1, "tổng điểm ván cao hơn"), 900);
      }
      mountR1(root);
    } else if (t.dataset.act === "new") {
      r1 = newR1();
      mountR1(root);
    }
  };
}

const winMemo = new Map();
function wins(n) {
  if (n === 0) return true;
  if (winMemo.has(n)) return winMemo.get(n);
  const r = !wins(n - 1) || !wins(Math.floor(n / 2));
  winMemo.set(n, r);
  return r;
}

let r2 = { mode: "tvt", human: 0, N0: 9, n: null, turn: 0, history: [], over: false, winner: null, hint: false };

function mountR2(root) {
  const s = r2;
  const pName = p => (s.mode === "tvt" ? teamName(p) : p === 0 ? teamName(s.human) : "Máy");
  const started = s.n !== null;
  const cpuTurn = s.mode === "tvc" && s.turn === 1 && !s.over;
  const succ = { dec: s.n - 1, half: Math.floor(s.n / 2) };
  const hintTag = m => (s.hint ? (wins(m) ? '<span class="tag lose">nước thua</span>' : '<span class="tag win">nước thắng</span>') : "");
  const model = !started ? "" : s.over ? `
      <dt>s</dt><dd>(N = 0, lượt = ${pName(s.turn)})</dd>
      <dt>IsEnd(s)</dt><dd>true</dd>
      <dt>Actions(s)</dt><dd>∅</dd>
      <dt>Utility(s)</dt><dd>+∞ cho ${pName(s.winner)}</dd>` : `
      <dt>s</dt><dd>(N = ${s.n}, lượt = ${pName(s.turn)})</dd>
      <dt>Player(s)</dt><dd>${pName(s.turn)}</dd>
      <dt>Actions(s)</dt><dd>{−1, ÷2}</dd>
      <dt>Succ(s, −1)</dt><dd>(${succ.dec}, ${pName(1 - s.turn)})</dd>
      <dt>Succ(s, ÷2)</dt><dd>(${succ.half}, ${pName(1 - s.turn)})</dd>
      <dt>IsEnd(s)</dt><dd>false</dd>`;

  root.innerHTML = `
    <header class="round-head">
      <p class="eyebrow">Vòng 2 · Modeling</p>
      <h2>Halving game</h2>
      <p class="rule">Bắt đầu với số N. Mỗi lượt: trừ 1 hoặc chia đôi (làm tròn xuống). Ai đến lượt mà N = 0 thì thắng, nên tự đưa N về 0 là trao chiến thắng cho đối phương.</p>
    </header>
    <div class="setup">
      <span class="seg">
        <button data-mode="tvt" class="${s.mode === "tvt" ? "selected" : ""}">Đội vs Đội</button>
        <button data-mode="tvc" class="${s.mode === "tvc" ? "selected" : ""}">Đội vs Máy</button>
      </span>
      ${s.mode === "tvc" ? `<span class="seg">${[0, 1].map(i => `<button data-human="${i}" class="${s.human === i ? "selected" : ""}">${teamName(i)}</button>`).join("")}</span>` : ""}
      <label>N = <input type="number" id="n0" min="1" max="60" value="${s.N0}"></label>
      <button data-act="randn" class="ghost">Ngẫu nhiên</button>
      <button data-act="start" class="primary">${started ? "Chơi lại" : "Bắt đầu"}</button>
    </div>
    ${!started ? `<p class="status muted">Chọn chế độ và N, rồi bấm Bắt đầu. Người đi trước: ${s.mode === "tvt" ? teamName(0) : teamName(s.human)}.</p>` : `
    <div class="halving">
      <div class="board">
        <div class="n-big ${s.n === 0 ? "zero" : ""}">${s.n}</div>
        ${s.over ? `<p class="winner">${pName(s.winner)} thắng!</p><p class="muted">${pName(1 - s.winner)} đã đưa N về 0, nên đến lượt ${pName(s.winner)} khi N = 0.</p>` : `
        <p class="turn">Lượt của <b>${pName(s.turn)}</b>${cpuTurn ? " · đang nghĩ…" : ""}</p>
        <div class="moves">
          <button data-move="dec" ${cpuTurn ? "disabled" : ""}>− 1<small>→ ${succ.dec}</small>${hintTag(succ.dec)}</button>
          <button data-move="half" ${cpuTurn ? "disabled" : ""}>÷ 2<small>→ ${succ.half}</small>${hintTag(succ.half)}</button>
        </div>`}
        <div class="history">${s.history.length ? `<span class="chip op">${s.N0}</span>` : ""}${s.history.map(h => `<span class="chip op">${h.op === "dec" ? "−1" : "÷2"}</span><span class="chip">${h.to}</span>`).join("")}</div>
        <label class="toggle"><input type="checkbox" id="hint" ${s.hint ? "checked" : ""}> Gợi ý minimax (cho phần của Minh)</label>
      </div>
      <div class="model">
        <h3>Nhìn theo Modeling</h3>
        <dl>${model}</dl>
      </div>
    </div>`}`;

  root.onclick = e => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.mode) { s.mode = t.dataset.mode; s.n = null; clearTimers(); mountR2(root); }
    else if (t.dataset.human) { s.human = +t.dataset.human; s.n = null; clearTimers(); mountR2(root); }
    else if (t.dataset.act === "randn") { s.N0 = randInt(6, 20); mountR2(root); }
    else if (t.dataset.act === "start") {
      clearTimers();
      Object.assign(s, { n: s.N0, turn: 0, history: [], over: false, winner: null });
      mountR2(root);
    } else if (t.dataset.move && !s.over && !(s.mode === "tvc" && s.turn === 1)) {
      move(t.dataset.move);
    }
  };
  root.onchange = e => {
    if (e.target.id === "n0") {
      const v = Math.max(1, Math.min(60, Math.floor(+e.target.value) || 1));
      s.N0 = v;
      e.target.value = v;
    } else if (e.target.id === "hint") {
      s.hint = e.target.checked;
      mountR2(root);
    }
  };

  function move(op) {
    const to = op === "dec" ? s.n - 1 : Math.floor(s.n / 2);
    s.history.push({ p: s.turn, op, to });
    s.n = to;
    s.turn = 1 - s.turn;
    if (s.n === 0) {
      s.over = true;
      s.winner = s.turn;
      if (s.mode === "tvt") award(s.winner, 2, "thắng halving game");
      else if (s.winner === 0) award(s.human, 3, "thắng cả máy");
      else toast("Máy thắng. Máy chơi theo minimax!");
    }
    mountR2(root);
  }

  if (started && cpuTurn && !timers.includes(s.cpuTimer)) {
    s.cpuTimer = later(() => {
      s.cpuTimer = null;
      const opts = [["dec", s.n - 1], ["half", Math.floor(s.n / 2)]];
      const good = opts.filter(([, m]) => !wins(m));
      move((good[0] || pick(opts))[0]);
    }, 1100);
  }
}

function binValue(bin) {
  const [a, b] = bin.leaves;
  if (bin.type === "min") return Math.min(a, b);
  if (bin.type === "max") return Math.max(a, b);
  return bin.probs[0] * a + bin.probs[1] * b;
}
function rootValue(spec) {
  const vs = spec.bins.map(binValue);
  if (spec.rootType === "max") return Math.max(...vs);
  return vs.reduce((acc, v, i) => acc + spec.rootProbs[i] * v, 0);
}

function nodeShape(type, x, y, label) {
  if (type === "max") return `<polygon points="${x},${y - 28} ${x - 32},${y + 22} ${x + 32},${y + 22}" fill="#d9534f"/>`;
  if (type === "min") return `<polygon points="${x - 32},${y - 22} ${x + 32},${y - 22} ${x},${y + 28}" fill="#4a90d9"/>`;
  return `<circle cx="${x}" cy="${y}" r="27" fill="#1f3a5f"/>${label ? `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" fill="#fff" font-weight="600">${label}</text>` : ""}`;
}

function renderTree(spec, opts = {}) {
  const shown = opts.reveal ? "on" : "";
  const R = { x: 450, y: 62 };
  const BX = [170, 450, 730], BY = 205, LY = 335, DX = 72;
  const vals = spec.bins.map(binValue);
  const rootV = rootValue(spec);
  const chosenBin = spec.rootType === "max" ? argmax(vals) : -1;
  const rootColor = "#d9534f";
  let edges = "", nodes = "", labels = "";
  spec.bins.forEach((bin, i) => {
    const bx = BX[i];
    const pr = spec.rootType === "chance" ? spec.rootProbs[i] : null;
    const faint = pr === 0;
    const hl = opts.reveal && i === chosenBin;
    edges += `<line class="edge" data-hl="${hl ? 1 : 0}" x1="${R.x}" y1="${R.y + 22}" x2="${bx}" y2="${BY - 26}" stroke="${hl && !opts.animate ? rootColor : "#cfd4da"}" stroke-width="${hl && !opts.animate ? 5 : 2.5}" ${faint ? 'stroke-dasharray="6 6" opacity=".45"' : ""}/>`;
    labels += `<text x="${bx - 50}" y="${BY + 9}" text-anchor="end" font-size="26" font-weight="700" fill="#4a90d9">${BIN[i]}</text>`;
    if (pr !== null) labels += `<text class="lbl" x="${(R.x + bx) / 2 + (i === 1 ? 26 : 0)}" y="${(R.y + BY) / 2 + 4}" text-anchor="middle" font-size="19" fill="#8a8f98">${frac(pr)}</text>`;
    const leafChoice = bin.type === "min" ? argmin(bin.leaves) : bin.type === "max" ? argmax(bin.leaves) : -1;
    bin.leaves.forEach((lv, j) => {
      const lx = bx + (j ? DX : -DX);
      const lhl = opts.reveal && j === leafChoice;
      const lcol = bin.type === "min" ? "#4a90d9" : "#d9534f";
      edges += `<line class="edge" data-hl="${lhl ? 1 : 0}" data-col="${lcol}" x1="${bx}" y1="${BY + 26}" x2="${lx}" y2="${LY - 22}" stroke="${lhl && !opts.animate ? lcol : "#cfd4da"}" stroke-width="${lhl && !opts.animate ? 5 : 2.5}"/>`;
      if (bin.type === "chance") labels += `<text class="lbl" x="${(bx + lx) / 2 + (j ? 16 : -16)}" y="${(BY + LY) / 2 + 6}" text-anchor="middle" font-size="17" fill="#8a8f98">${frac(bin.probs[j])}</text>`;
      nodes += `<rect x="${lx - 34}" y="${LY - 22}" width="68" height="44" rx="8" fill="#f4f5f7" stroke="#e3e6ea"/>
        <text x="${lx}" y="${LY + 8}" text-anchor="middle" font-size="22" font-weight="700" fill="#2f3337">${fmt(lv)}</text>`;
    });
    nodes += nodeShape(bin.type, bx, BY, bin.type === "chance" ? "opp" : "");
    nodes += `<text class="v ${shown}" data-stage="1" x="${bx + 42}" y="${BY + 9}" font-size="26" font-weight="700" fill="#1f3a5f">${fmt(vals[i])}</text>`;
  });
  nodes += nodeShape(spec.rootType, R.x, R.y, spec.rootType === "chance" ? "agent" : "");
  nodes += `<text class="v ${shown}" data-stage="2" x="${R.x + 46}" y="${R.y + 10}" font-size="32" font-weight="700" fill="#d9534f">${fmt(rootV)}</text>`;
  const legend = `<div class="legend">${spec.rootType === "max" ? '<span class="lmax">agent chọn max</span>' : ""}${spec.bins[0].type === "min" ? '<span class="lmin">đối thủ chọn min</span>' : ""}${spec.rootType === "chance" || spec.bins[0].type === "chance" ? '<span class="lavg">trung bình theo policy</span>' : ""}</div>`;
  return `<div class="tree-wrap"><svg class="tree" viewBox="0 0 900 380" role="img" aria-label="Cây trò chơi">${edges}${labels}${nodes}</svg>${legend}</div>`;
}

function animateReveal(root) {
  const svg = root.querySelector("svg.tree");
  if (!svg) return;
  const light = stage => {
    svg.querySelectorAll(`.v[data-stage="${stage}"]`).forEach(el => el.classList.add("on"));
  };
  const lightEdges = sel => svg.querySelectorAll(sel).forEach(el => {
    el.setAttribute("stroke", el.dataset.col || "#d9534f");
    el.setAttribute("stroke-width", 5);
  });
  later(() => { light(1); lightEdges('line[data-hl="1"][data-col]'); }, 250);
  later(() => { light(2); lightEdges('line[data-hl="1"]:not([data-col])'); }, 1250);
}

const R3_PRESETS = [
  { agent: [1, 0, 0], label: "Ví dụ slide" },
  { agent: [0.5, 0, 0.5], label: "Bài luyện" }
];
const AGENT_PATTERNS = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5], [0.25, 0.25, 0.5], [0.5, 0.25, 0.25], [0.25, 0.5, 0.25]];
const OPP_PATTERNS = [HALF, HALF, HALF, [0.25, 0.75], [0.75, 0.25]];

const evalSpec = (bins, agent, opp) => ({ rootType: "chance", rootProbs: agent, bins: bins.map((l, i) => ({ leaves: l, type: "chance", probs: opp[i] })) });
const newR3 = p => ({ spec: evalSpec(GAME1, p.agent, [HALF, HALF, HALF]), revealed: false, guesses: ["", ""], awarded: false, title: p.label });
let r3 = newR3(R3_PRESETS[0]);

function randomEvalSpec() {
  const bins = [0, 1, 2].map(() => [randInt(-5, 5) * 2, randInt(-5, 5) * 2]);
  return evalSpec(bins, pick(AGENT_PATTERNS), [0, 1, 2].map(() => pick(OPP_PATTERNS)));
}

function mountR3(root, animate = false) {
  const s = r3;
  const V = rootValue(s.spec);
  const work = () => {
    const lines = s.spec.bins.map((b, i) => `V(${BIN[i]}) = ${frac(b.probs[0])}·(${fmt(b.leaves[0])}) + ${frac(b.probs[1])}·(${fmt(b.leaves[1])}) = ${fmt(binValue(b))}`);
    const terms = s.spec.bins.map((b, i) => [s.spec.rootProbs[i], binValue(b)]).filter(([p]) => p > 0).map(([p, v]) => `${frac(p)}·(${fmt(v)})`);
    lines.push(`V_eval = ${terms.join(" + ")} = ${fmt(V)}`);
    return lines.join("<br>");
  };
  root.innerHTML = `
    <header class="round-head">
      <p class="eyebrow">Vòng 3 · Game evaluation</p>
      <h2>Đoán V_eval</h2>
      <p class="rule">Biết cả hai policy (số trên cạnh là xác suất). Mỗi đội ghi giá trị kỳ vọng của ván. Đúng tuyệt đối +2, gần nhất +1.</p>
    </header>
    <div class="tools">
      ${R3_PRESETS.map((p, i) => `<button data-preset="${i}" class="${s.title === p.label ? "selected" : ""}">${p.label}</button>`).join("")}
      <button data-act="random" class="${s.title === "Câu mới" ? "selected" : ""}">Câu mới</button>
    </div>
    ${renderTree(s.spec, { reveal: s.revealed, animate })}
    <div class="answer-grid">
      ${[0, 1].map(i => `<div class="answer"><h3>${teamName(i)}</h3><div class="row"><label class="muted">V_eval ≈</label><input type="text" inputmode="decimal" data-guess="${i}" value="${esc(s.guesses[i])}" ${s.revealed ? "disabled" : ""} placeholder="?"></div></div>`).join("")}
    </div>
    <div class="actions">${s.revealed ? "" : '<button class="primary" data-act="reveal">Lật đáp án</button>'}</div>
    ${s.revealed ? `<div class="result"><div class="big">V_eval = ${fmt(V)}</div><div class="work">${work()}</div></div>` : ""}`;
  if (animate) animateReveal(root);

  root.oninput = e => { if (e.target.dataset.guess !== undefined) s.guesses[+e.target.dataset.guess] = e.target.value; };
  root.onclick = e => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.preset !== undefined) { r3 = newR3(R3_PRESETS[+t.dataset.preset]); mountR3(root); }
    else if (t.dataset.act === "random") { r3 = { spec: randomEvalSpec(), revealed: false, guesses: ["", ""], awarded: false, title: "Câu mới" }; mountR3(root); }
    else if (t.dataset.act === "reveal") {
      s.revealed = true;
      if (!s.awarded) {
        s.awarded = true;
        const g = s.guesses.map(x => parseFloat(String(x).replace(",", ".").replace("−", "-")));
        const err = g.map(x => (Number.isFinite(x) ? Math.abs(x - V) : Infinity));
        const exact = err.map(x => x < 0.011);
        setTimeout(() => {
          if (exact[0] || exact[1]) [0, 1].forEach(i => exact[i] && award(i, 2, "đúng tuyệt đối"));
          else if (err[0] !== err[1]) award(err[0] < err[1] ? 0 : 1, 1, "gần đáp án nhất");
          else if (Number.isFinite(err[0])) { award(0, 1, "hoà"); award(1, 1, "hoà"); }
        }, 1500);
      }
      mountR3(root, true);
    }
  };
}

const decState = { exp: null, min: null };

function decSpec(kind, bins, probs) {
  return { rootType: "max", rootProbs: null, bins: bins.map((l, i) => ({ leaves: l, type: kind === "exp" ? "chance" : "min", probs: kind === "exp" ? probs[i] : HALF })) };
}

function randomDecSpec(kind) {
  let best = null;
  for (let tries = 0; tries < 400; tries++) {
    const bins = [0, 1, 2].map(() => [randInt(-10, 15), randInt(-10, 15)]);
    const probs = [0, 1, 2].map(() => pick(OPP_PATTERNS));
    const spec = decSpec(kind, bins, probs);
    const vals = spec.bins.map(binValue);
    const c = argmax(vals);
    if (!unique(vals, c)) continue;
    best = spec;
    const maxLeafBin = argmax(bins.map(b => Math.max(...b)));
    if (kind === "exp" && maxLeafBin !== c) return spec;
    if (kind === "min") {
      const expVals = bins.map(b => (b[0] + b[1]) / 2);
      const ce = argmax(expVals);
      if (unique(expVals, ce) && ce !== c && maxLeafBin !== c) return spec;
    }
  }
  return best || decSpec(kind, GAME1, [HALF, HALF, HALF]);
}

const newDec = (kind, random) => ({ spec: random ? randomDecSpec(kind) : decSpec(kind, GAME1, [HALF, HALF, HALF]), picks: [null, null], revealed: false, awarded: false, faceoff: false, title: random ? "Câu mới" : "Ví dụ slide" });

function faceoff(spec) {
  const bins = spec.bins.map(b => b.leaves);
  const mins = bins.map(b => Math.min(...b));
  const avgs = bins.map(b => (b[0] + b[1]) / 2);
  const cMax = argmax(mins), cExp = argmax(avgs);
  return {
    cMax, cExp,
    a: mins[cMax],
    b: avgs[cMax],
    c: mins[cExp],
    d: avgs[cExp]
  };
}

function mountDecision(root, kind, animate = false) {
  if (!decState[kind]) decState[kind] = newDec(kind, false);
  const s = decState[kind];
  const isExp = kind === "exp";
  const vals = s.spec.bins.map(binValue);
  const ans = argmax(vals);
  const V = vals[ans];
  const f = !isExp && s.faceoff ? faceoff(s.spec) : null;
  root.innerHTML = `
    <header class="round-head">
      <p class="eyebrow">Vòng ${isExp ? 4 : 5} · ${isExp ? "Expectimax" : "Minimax"}</p>
      <h2>${isExp ? "Đối thủ ngẫu nhiên, đã biết" : "Đối thủ xấu nhất"}</h2>
      <p class="rule">${isExp ? "Đối thủ bốc số theo xác suất ghi trên cạnh. Chọn giỏ cho điểm kỳ vọng cao nhất." : "Không biết đối thủ, giả sử đối thủ luôn bốc số tệ nhất cho bạn. Chọn giỏ an toàn nhất."} Mỗi đội chọn một giỏ, đúng +1.</p>
    </header>
    <div class="tools">
      <button data-act="preset" class="${s.title === "Ví dụ slide" ? "selected" : ""}">Ví dụ slide</button>
      <button data-act="random" class="${s.title === "Câu mới" ? "selected" : ""}">Câu mới</button>
    </div>
    ${renderTree(s.spec, { reveal: s.revealed, animate })}
    <div class="answer-grid">
      ${[0, 1].map(i => `<div class="answer"><h3>${teamName(i)}</h3><div class="row">${BIN.map((b, j) => `<button data-pick="${i}:${j}" class="${s.picks[i] === j ? "selected" : ""}" ${s.revealed ? "disabled" : ""}>Giỏ ${b}</button>`).join("")}
        ${s.revealed ? `<span class="verdict ${s.picks[i] === ans ? "ok" : "bad"}">${s.picks[i] === ans ? "✓ đúng" : "✗ sai"}</span>` : ""}</div></div>`).join("")}
    </div>
    <div class="actions">
      ${s.revealed ? "" : `<button class="primary" data-act="reveal" ${s.picks.includes(null) ? "disabled" : ""}>Lật đáp án</button>`}
      ${s.revealed && !isExp && !s.faceoff ? '<button class="primary" data-act="faceoff">Face off</button>' : ""}
    </div>
    ${s.revealed ? `<div class="result"><div class="big">${isExp ? "V_exptmax" : "V_minmax"} = ${fmt(V)} → chọn giỏ ${BIN[ans]}</div>
      <div class="work">${s.spec.bins.map((b, i) => isExp
        ? `V(${BIN[i]}) = ${frac(b.probs[0])}·(${fmt(b.leaves[0])}) + ${frac(b.probs[1])}·(${fmt(b.leaves[1])}) = ${fmt(vals[i])}`
        : `V(${BIN[i]}) = min(${fmt(b.leaves[0])}, ${fmt(b.leaves[1])}) = ${fmt(vals[i])}`).join("<br>")}<br>${isExp ? "V_exptmax" : "V_minmax"} = max(${vals.map(fmt).join(", ")}) = ${fmt(V)}</div></div>` : ""}
    ${f ? `
      <div class="faceoff">
        <table>
          <tr><th></th><th>Đối thủ π_min</th><th>Đối thủ ngẫu nhiên ½–½</th></tr>
          <tr><th>π_max (chọn ${BIN[f.cMax]})</th><td class="val">${fmt(f.a)}</td><td class="val">${fmt(f.b)}</td></tr>
          <tr><th>π_expectimax (chọn ${BIN[f.cExp]})</th><td class="val">${fmt(f.c)}</td><td class="val">${fmt(f.d)}</td></tr>
        </table>
        <div class="chain">${fmt(f.c)} ≤ ${fmt(f.a)} ≤ ${fmt(f.b)} ≤ ${fmt(f.d)}</div>
        <p class="takeaway">Minimax = an toàn. Expectimax = khai thác đối thủ đã biết.</p>
      </div>` : ""}`;
  if (animate) animateReveal(root);

  root.onclick = e => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.pick && !s.revealed) {
      const [i, j] = t.dataset.pick.split(":").map(Number);
      s.picks[i] = j;
      mountDecision(root, kind);
    } else if (t.dataset.act === "preset") { decState[kind] = newDec(kind, false); mountDecision(root, kind); }
    else if (t.dataset.act === "random") { decState[kind] = newDec(kind, true); mountDecision(root, kind); }
    else if (t.dataset.act === "reveal") {
      s.revealed = true;
      if (!s.awarded) {
        s.awarded = true;
        setTimeout(() => [0, 1].forEach(i => s.picks[i] === ans && award(i, 1, `chọn đúng giỏ ${BIN[ans]}`)), 1500);
      }
      mountDecision(root, kind, true);
    } else if (t.dataset.act === "faceoff") {
      s.faceoff = true;
      mountDecision(root, kind);
    }
  };
}

document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]");
  if (g) go(+g.dataset.go);
});

initScore();
renderScore();
go(Math.min(ROUNDS.length - 1, Math.max(0, store.get("gameI.round", 0) | 0)));
