/* ===== Drill engine (shared). Expects META, P, DRILLS defined before this script. ===== */
const byId = Object.fromEntries(P.map(p => [p.id, p]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => (s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().replace(/[.!?,;:]+$/, "");

let M = {};
try { M = JSON.parse(localStorage.getItem(META.ls) || "{}") || {}; } catch (e) { M = {}; }
const save = () => { try { localStorage.setItem(META.ls, JSON.stringify(M)); } catch (e) {} };
const COUNT = {};
let COUNTING = true;
const reg = id => { if (COUNTING && id && byId[id]) COUNT[id] = (COUNT[id] || 0) + 1; };
const goal = id => Math.max(1, Math.min(5, COUNT[id] || 5));
function hit(id, ok) {
  if (!id || !byId[id]) return;
  const r = M[id] || (M[id] = { c: 0, m: 0 });
  if (ok) r.c++; else r.m++;
  save(); renderBoard();
}
function renderBoard() {
  const b = document.getElementById("board");
  b.innerHTML = "";
  let learned = 0;
  P.forEach(p => {
    const r = M[p.id] || { c: 0, m: 0 };
    const g = goal(p.id);
    const n = Math.min(g, r.c);
    if (n >= g) learned++;
    const chip = el("div", "chip" + (n >= g ? " master" : r.m > r.c ? " weak" : ""));
    chip.append(el("span", "ph", p.phrase));
    if (p.past) chip.append(el("span", "past", `прош.: ${p.past}`));
    chip.append(el("span", "ru", p.ru));
    const dots = el("span", "dots");
    dots.setAttribute("aria-label", `${n} of ${g}`);
    for (let i = 0; i < g; i++) dots.append(el("i", i < n ? "on" : ""));
    chip.append(dots);
    b.append(chip);
  });
  document.getElementById("mastered").textContent = learned;
  document.getElementById("ptotal").textContent = P.length;
  document.getElementById("fill").style.width = `${(learned / P.length) * 100}%`;
}

function card(num, def) {
  const sec = el("section");
  sec.id = `d${num}`;
  const ex = el("article", "ex");
  const head = el("div", "ex-head");
  const h3 = el("h3");
  h3.append(el("span", "num", `Задание ${num}`), def.title);
  const score = el("span", "score");
  head.append(h3, score);
  ex.append(head, el("p", "instr", def.instr));
  if (def.pic || def.story) {
    const st = el("div", "story-head");
    if (def.pic) st.append(el("span", "pic", def.pic));
    if (def.story) st.append(el("b", "story-t", def.story));
    ex.append(st);
  }
  if (def.bank) {
    const bank = el("div", "bank");
    def.bank.forEach(w => bank.append(el("span", null, w)));
    ex.append(bank);
  }
  const body = el("div");
  const foot = el("div", "foot");
  ex.append(body, foot);
  if (def.note) ex.append(el("p", "note", def.note));
  sec.append(ex);
  document.getElementById("main").append(sec);
  const a = el("a", null, `${num} · ${def.short}`);
  a.href = `#d${num}`;
  document.getElementById("nav").append(a);
  return { body, foot, score, total: 0, ok: 0, def };
}
const setScore = d => { d.score.hidden = !d.total; d.score.textContent = `${d.ok} / ${d.total}`; d.score.classList.toggle("done", d.total > 0 && d.ok === d.total); };
function resetBtn(d, build) {
  const r = el("button", "btn", "Начать заново");
  r.type = "button";
  r.addEventListener("click", () => { d.body.innerHTML = ""; d.foot.innerHTML = ""; build(); });
  d.foot.append(r);
}
function splitId(spec, fallback) {
  const i = spec.lastIndexOf("#");
  return i > -1 ? [spec.slice(0, i), spec.slice(i + 1)] : [spec, fallback];
}
function options(list, correctSet, id, d, shuf, onOk) {
  reg(id);
  const wrap = el("span", "choice");
  let done = false;
  (shuf ? shuffle(list) : list).forEach(o => {
    const b = el("button", "opt", o);
    b.type = "button";
    b.addEventListener("click", () => {
      if (done || b.disabled) return;
      if (correctSet.includes(o)) {
        done = true;
        b.classList.add("ok");
        wrap.querySelectorAll(".opt").forEach(x => { if (x !== b) { x.classList.add("dim"); x.disabled = true; } });
        d.ok++; setScore(d); hit(id, true);
        if (onOk) onOk();
      } else {
        b.classList.add("bad", "shake");
        b.disabled = true;
        hit(id, false);
      }
    });
    wrap.append(b);
  });
  return wrap;
}

/* Inline text with {{*right|wrong#id}} choices, [[ans/alt#id]] typed gaps, ^CUE^ word-formation cues */
const TOK = /\{\{(.+?)\}\}|\[\[(.+?)\]\]|\^(.+?)\^/g;
function inline(text, id, d, gaps, shuf) {
  const frag = document.createDocumentFragment();
  let last = 0;
  text.replace(TOK, (m, c, t, q, off) => {
    frag.append(text.slice(last, off));
    if (c) {
      const [spec, gid] = splitId(c, id);
      const raw = spec.split("|");
      const right = raw.filter(o => o.startsWith("*")).map(o => o.slice(1));
      frag.append(options(raw.map(o => o.replace(/^\*/, "")), right, gid, d, shuf));
      d.total++;
    } else if (t) {
      const [spec, gid] = splitId(t, id);
      const answers = spec.split("/");
      const inp = el("input", "gap");
      inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false;
      inp.id = `g${d.num}-${gaps.length}`;
      inp.setAttribute("autocapitalize", "off"); inp.setAttribute("aria-label", "gap");
      inp.style.width = `${Math.max(6, Math.max(...answers.map(a => a.length)) + 2)}ch`;
      reg(gid);
      const g = { inp, answers: answers.map(norm), show: answers[0], id: gid, ok: false };
      gaps.push(g);
      inp.addEventListener("input", () => inp.classList.remove("ok", "bad", "shown"));
      inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); d.check(); } });
      frag.append(inp);
      d.total++;
    } else {
      frag.append(el("span", "cue", q));
    }
    last = off + m.length;
    return m;
  });
  frag.append(text.slice(last));
  return frag;
}

const RENDER = {
  /* sentences with inline choices and/or typed gaps */
  gaps(d) {
    const def = d.def;
    const gaps = [];
    d.check = () => {
      gaps.forEach(g => {
        if (g.ok) return;
        const v = norm(g.inp.value);
        if (!v) return;
        g.inp.classList.remove("ok", "bad", "shown");
        if (g.answers.includes(v)) { g.ok = true; g.inp.classList.add("ok"); g.inp.readOnly = true; d.ok++; hit(g.id, true); }
        else { g.inp.classList.add("bad"); hit(g.id, false); }
      });
      setScore(d);
    };
    const items = def.keepOrder ? def.items : shuffle(def.items);
    const shuf = def.shuffleOptions !== false;
    if (def.layout === "text") {
      items.forEach(it => { const p = el("p", "text"); p.append(inline(it.t, it.id, d, gaps, shuf)); d.body.append(p); });
    } else {
      const ol = el("ol", "items");
      items.forEach(it => { const li = el("li"); li.append(inline(it.t, it.id, d, gaps, shuf)); ol.append(li); });
      d.body.append(ol);
    }
    if (gaps.length) {
      const c = el("button", "btn primary", "Проверить"); c.type = "button"; c.addEventListener("click", d.check);
      const s = el("button", "btn", "Показать ответы"); s.type = "button";
      s.addEventListener("click", () => gaps.forEach(g => { if (!g.ok) { g.inp.value = g.show; g.inp.classList.remove("bad"); g.inp.classList.add("shown"); } }));
      d.foot.append(c, s);
    }
  },
  /* question + option buttons; first option in o is the correct one */
  mcq(d) {
    const ol = el("ol", "items");
    shuffle(d.def.items).forEach(it => {
      const li = el("li");
      li.append(el("p", "q", it.q));
      const box = el("div", "mcq");
      const why = el("p", "fix ok"); why.hidden = true;
      if (it.why) why.append("✓ ", it.why);
      box.append(options([...it.o], [it.o[0]], it.id, d, true, () => { if (it.why) why.hidden = false; }));
      d.total++;
      li.append(box, why);
      ol.append(li);
    });
    d.body.append(ol);
  },
  /* meaning -> phrase, built from P */
  meaning(d) {
    const ol = el("ol", "items");
    const pool = d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P;
    shuffle(pool).forEach(p => {
      const li = el("li");
      li.append(el("p", "q", p.en));
      const lab = x => x.opt || x.phrase;
      const others = [...new Set(shuffle(pool.filter(x => x.id !== p.id)).map(lab))].filter(t => t !== lab(p)).slice(0, 3);
      const box = el("div", "mcq");
      box.append(options([lab(p), ...others], [lab(p)], p.id, d, true));
      d.total++;
      li.append(box);
      ol.append(li);
    });
    d.body.append(ol);
  },
  /* right or wrong */
  tf(d) {
    const ol = el("ol", "items");
    shuffle(d.def.items).forEach(it => {
      d.total++; reg(it.id);
      const li = el("li");
      li.append(el("p", "tf-line", it.t));
      const btns = el("div", "tf-btns");
      const fb = el("p", "fix"); fb.hidden = true;
      let done = false;
      [["Верно", true], ["Неверно", false]].forEach(([label, val]) => {
        const b = el("button", "opt", label);
        b.type = "button";
        b.addEventListener("click", () => {
          if (done) return;
          done = true;
          const correct = val === it.ok;
          b.classList.add(correct ? "ok" : "bad");
          btns.querySelectorAll(".opt").forEach(x => { if (x !== b) { x.classList.add("dim"); x.disabled = true; } });
          fb.hidden = false;
          fb.className = "fix " + (correct ? "ok" : "bad");
          fb.innerHTML = "";
          if (it.ok) fb.append(correct ? "Да, верно." : "Это было верно.");
          else fb.append(correct ? "Да! Правильно: " : "Здесь ошибка. Правильно: ", el("b", null, it.fix));
          if (it.why) fb.append(el("span", "why", " " + it.why));
          if (correct) { d.ok++; setScore(d); }
          hit(it.id, correct);
        });
        btns.append(b);
      });
      li.append(btns, fb);
      ol.append(li);
    });
    d.body.append(ol);
  },
  /* word order */
  order(d) {
    const ol = el("ol", "items");
    shuffle(d.def.items).forEach(it => {
      d.total++; reg(it.id);
      const li = el("li");
      if (it.q) li.append(el("p", "q", it.q));
      const wrap = el("div", "uns");
      const target = it.s.split(" ");
      const line = el("div", "answer-line");
      line.setAttribute("aria-label", "Your sentence");
      const pool = el("div", "tiles");
      const fb = el("p", "fix"); fb.hidden = true;
      let solved = false;
      const mk = w => {
        const t = el("button", "tile", w);
        t.type = "button";
        t.addEventListener("click", () => {
          if (solved) return;
          (t.parentElement === pool ? line : pool).append(t);
          line.classList.remove("bad"); fb.hidden = true;
        });
        return t;
      };
      let order = shuffle(target);
      if (order.join(" ") === it.s && target.length > 1) order = [...order.slice(1), order[0]];
      order.forEach(w => pool.append(mk(w)));
      const controls = el("div", "line");
      const c = el("button", "btn small primary", "Проверить"); c.type = "button";
      const sh = el("button", "btn small", "Показать ответ"); sh.type = "button";
      c.addEventListener("click", () => {
        if (solved) return;
        const built = [...line.children].map(x => x.textContent).join(" ");
        if (!built) return;
        fb.hidden = false;
        const alts = [it.s, ...(it.alt || [])];
        if (alts.includes(built)) {
          solved = true; line.classList.add("ok"); fb.className = "fix ok"; fb.textContent = "Правильно!";
          d.ok++; setScore(d); hit(it.id, true);
        } else if (pool.children.length) {
          fb.className = "fix bad"; fb.textContent = "Используй все карточки.";
        } else {
          line.classList.add("bad"); fb.className = "fix bad"; fb.textContent = "Не совсем. Нажимай на слова, чтобы переставить, и попробуй ещё раз.";
          hit(it.id, false);
        }
      });
      sh.addEventListener("click", () => { fb.hidden = false; fb.className = "fix"; fb.innerHTML = ""; fb.append("Ответ: ", el("b", null, it.s)); });
      controls.append(c, sh);
      wrap.append(line, pool, controls, fb);
      li.append(wrap);
      ol.append(li);
    });
    d.body.append(ol);
  },
  /* translation; key = regex the answer must contain */
  translate(d) {
    const ol = el("ol", "items tr");
    shuffle(d.def.items).forEach((it, i) => {
      d.total++; reg(it.id);
      const li = el("li");
      li.append(el("p", "ru-line", it.ru));
      const ta = el("textarea");
      ta.id = `t${d.num}-${i}`; ta.rows = 1; ta.placeholder = "Напиши по-английски…"; ta.setAttribute("aria-label", "Your translation");
      const line = el("div", "line");
      const c = el("button", "btn small primary", "Проверить"); c.type = "button";
      const sh = el("button", "btn small", "Показать ответ"); sh.type = "button";
      const model = el("p", "model"); model.hidden = true;
      let solved = false;
      const re = new RegExp(`(^|[^a-z'])(${it.key})($|[^a-z'])`, "i");
      const check = () => {
        if (solved || !ta.value.trim()) return;
        const v = norm(ta.value);
        ta.classList.remove("ok", "bad");
        model.hidden = false; model.innerHTML = "";
        if (re.test(v)) {
          solved = true; ta.classList.add("ok"); ta.readOnly = true;
          model.append("Правильно! Ответ: ", el("b", null, it.en));
          d.ok++; setScore(d); hit(it.id, true);
        } else {
          ta.classList.add("bad");
          model.append("Нужно слово: ", el("b", null, it.hint || (byId[it.id] ? byId[it.id].phrase : "the target phrase")), ". Попробуй ещё раз.");
          hit(it.id, false);
        }
      };
      c.addEventListener("click", check);
      ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); check(); } });
      sh.addEventListener("click", () => { model.hidden = false; model.innerHTML = ""; model.append("Ответ: ", el("b", null, it.en)); });
      line.append(c, sh);
      li.append(ta, line, model);
      ol.append(li);
    });
    d.body.append(ol);
  }
};


/* ===== Flashcards (auto Drill 1) ===== */
const sayText = p => (p.say || p.phrase)
  .replace(/\([^)]*\)/g, " ").replace(/→/g, ", ").replace(/…|\.\.\./g, " ")
  .replace(/\bsb\b/g, "someone").replace(/\bsth\b/g, "something")
  .replace(/\s\/\s/g, " or ").replace(/^-/, "").replace(/\s+/g, " ").trim();
let VOICE = null;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    VOICE = vs.find(v => /en[-_]GB/i.test(v.lang) && /google|natural|online|serena|daniel|kate/i.test(v.name))
      || vs.find(v => /en[-_]GB/i.test(v.lang)) || vs.find(v => /en[-_]US/i.test(v.lang)) || vs[0] || null;
  } catch (e) { VOICE = null; }
}
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
let SPEAK_RATE = 0.9;
function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (VOICE) u.voice = VOICE;
    u.lang = VOICE ? VOICE.lang : "en-GB";
    u.rate = SPEAK_RATE;
    speechSynthesis.speak(u);
  } catch (e) {}
}
const HAS_TTS = typeof window !== "undefined" && "speechSynthesis" in window;

RENDER.cards = function (d) {
  let deck = P.map(p => p.id), pos = 0, flipped = false, ruFirst = false, known = 0, auto = false;
  d.total = deck.length;
  const box = el("div", "fc");
  const tools = el("div", "fc-tools");
  const mk = (txt, title) => { const b = el("button", "btn ghost", txt); b.type = "button"; if (title) b.title = title; return b; };
  const bShuf = mk("Перемешать"), bDir = mk("Сначала цифры"), bAuto = mk("Автозвук: выкл");
  tools.append(bShuf, bDir);
  if (HAS_TTS) tools.append(bAuto);
  const flip = el("div", "flip" + (P.some(p => p.av) ? " has-pic" : "")); flip.tabIndex = 0; flip.setAttribute("role", "button");
  const inner = el("div", "flip-in");
  const front = el("div", "face front"), back = el("div", "face back");
  inner.append(front, back); flip.append(inner);
  const nav = el("div", "fc-nav");
  const bPrev = mk("‹"), bNext = mk("›"), count = el("span", "fc-count");
  bPrev.setAttribute("aria-label", "previous"); bNext.setAttribute("aria-label", "next");
  nav.append(bPrev, count, bNext);
  const rate = el("div", "fc-rate");
  const bAgain = el("button", "btn again", "Ещё раз"), bKnow = el("button", "btn know", "Знаю ✓");
  bAgain.type = bKnow.type = "button";
  rate.append(bAgain, bKnow);
  const done = el("div", "fc-done");
  box.append(tools, flip, nav, rate, done);
  d.body.append(box);

  const face = (node, p, en) => {
    node.innerHTML = "";
    if (p.av && typeof avatarSVG === "function") node.append(picEl(p, "pic fc-pic"));
    if (en) {
      node.append(el("div", "fc-word", p.phrase));
      if (p.past) node.append(el("div", "fc-past", `прошедшее время: ${p.past}`));
      if (HAS_TTS) {
        const s = el("button", "speak", "🔊"); s.type = "button"; s.setAttribute("aria-label", "listen");
        s.addEventListener("click", e => { e.stopPropagation(); speak(sayText(p)); });
        node.append(s);
      }
    } else {
      node.append(el("div", "fc-ru", p.ru));
      if (p.en) node.append(el("div", "fc-def", p.en));
    }
    node.append(el("div", "fc-hint", "нажми, чтобы перевернуть"));
  };
  function show() {
    done.innerHTML = "";
    const left = deck.length > 0;
    [flip, nav, rate].forEach(x => x.hidden = !left);
    if (!left) {
      done.append(el("p", null, `Все ${P.length} карточек пройдены! Теперь переходи к заданию 2.`));
      const r = mk("Пройти карточки ещё раз"); r.addEventListener("click", () => { deck = P.map(p => p.id); known = 0; d.ok = 0; setScore(d); pos = 0; show(); });
      done.append(r);
      return;
    }
    pos = (pos + deck.length) % deck.length;
    const p = byId[deck[pos]];
    flipped = false; flip.classList.remove("on");
    face(front, p, !ruFirst); face(back, p, ruFirst);
    count.textContent = `${pos + 1} / ${deck.length}`;
    if (auto && !ruFirst) speak(sayText(p));
  }
  function turn() {
    flipped = !flipped; flip.classList.toggle("on", flipped);
    if (auto && ruFirst && flipped) speak(sayText(byId[deck[pos]]));
  }
  flip.addEventListener("click", turn);
  flip.addEventListener("keydown", e => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); turn(); }
    else if (e.key === "ArrowRight") { pos++; show(); }
    else if (e.key === "ArrowLeft") { pos--; show(); }
  });
  bPrev.addEventListener("click", () => { pos--; show(); });
  bNext.addEventListener("click", () => { pos++; show(); });
  bShuf.addEventListener("click", () => { deck = shuffle(deck); pos = 0; show(); });
  bDir.addEventListener("click", () => { ruFirst = !ruFirst; bDir.textContent = ruFirst ? "Сначала слово" : "Сначала цифры"; show(); });
  bAuto.addEventListener("click", () => { auto = !auto; bAuto.textContent = `Автозвук: ${auto ? "вкл" : "выкл"}`; if (auto) show(); });
  bKnow.addEventListener("click", () => { deck.splice(pos, 1); known++; d.ok = known; setScore(d); show(); });
  bAgain.addEventListener("click", () => { const id = deck.splice(pos, 1)[0]; deck.push(id); if (pos >= deck.length - 1 && deck.length > 1) pos = deck.length - 1; show(); });
  show();
};


/* ===== Beginner drills: match pairs, listen and choose ===== */
RENDER.match = function (d) {
  const ids = d.def.ids || P.map(p => p.id);
  const size = d.def.size || 6;
  const groups = [];
  const sh = shuffle(ids);
  for (let i = 0; i < sh.length; i += size) groups.push(sh.slice(i, i + size));
  if (groups.length > 1 && groups[groups.length - 1].length < 3) { const last = groups.pop(); groups[groups.length - 1].push(...last); }
  groups.forEach((g, gi) => {
    const box = el("div", "match");
    if (groups.length > 1) box.append(el("p", "match-n", `Часть ${gi + 1} из ${groups.length}`));
    const cols = el("div", "match-cols");
    const L = el("div", "match-col"), Rc = el("div", "match-col");
    let sel = null;
    const mkb = (id, txt, side) => {
      const b = el("button", "opt pair", txt); b.type = "button"; b.dataset.id = id; b.dataset.side = side;
      b.addEventListener("click", () => {
        if (b.disabled) return;
        if (!sel || sel.dataset.side === side) { if (sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); return; }
        const a = sel; sel = null; a.classList.remove("sel");
        if (a.dataset.id === b.dataset.id) {
          [a, b].forEach(x => { x.classList.add("ok"); x.disabled = true; });
          d.ok++; setScore(d); hit(id, true);
        } else {
          [a, b].forEach(x => { x.classList.remove("shake"); void x.offsetWidth; x.classList.add("shake", "wrong"); setTimeout(() => x.classList.remove("wrong"), 600); });
          hit(a.dataset.side === "en" ? a.dataset.id : b.dataset.id, false);
        }
      });
      return b;
    };
    shuffle(g).forEach(id => { reg(id); d.total++; L.append(mkb(id, byId[id].phrase, "en")); });
    shuffle(g).forEach(id => Rc.append(mkb(id, byId[id].ru, "ru")));
    cols.append(L, Rc); box.append(cols); d.body.append(box);
  });
};
RENDER.listen = function (d) {
  const ol = el("ol", "items");
  const pool = d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P;
  shuffle(pool).forEach(p => {
    const li = el("li");
    const q = el("div", "listen-q");
    if (HAS_TTS) {
      const s = el("button", "speak", "🔊"); s.type = "button"; s.setAttribute("aria-label", "слушать");
      s.addEventListener("click", () => speak(sayText(p)));
      q.append(s);
      const w = el("button", "btn small ghost", "показать слово"); w.type = "button";
      w.addEventListener("click", () => { w.replaceWith(el("b", "listen-word", p.phrase)); });
      q.append(w);
    } else q.append(el("b", "listen-word", p.phrase));
    li.append(q);
    const others = [...new Set(shuffle(pool.filter(x => x.id !== p.id)).map(x => x.ru))].filter(t => t !== p.ru).slice(0, 3);
    const box = el("div", "mcq");
    box.append(options([p.ru, ...others], [p.ru], p.id, d, true));
    d.total++;
    li.append(box); ol.append(li);
  });
  d.body.append(ol);
};

/* ===== Grammar: rule sheet and sort-into-baskets ===== */
RENDER.rule = function (d) {
  const box = el("div", "rule");
  d.def.blocks.forEach(bl => {
    const b = el("div", "rule-b" + (bl.warn ? " warn" : ""));
    b.append(el("h4", null, bl.h));
    bl.lines.forEach(ln => {
      const row = el("p", "rule-l");
      if (Array.isArray(ln)) {
        const en = el("span", "rule-en"); en.innerHTML = ln[0].replace(/\*(.+?)\*/g, "<mark>$1</mark>");
        row.append(en);
        if (ln[1]) row.append(el("span", "rule-ru", ln[1]));
      } else row.append(ln);
      b.append(row);
    });
    box.append(b);
  });
  d.body.append(box);
  d.foot.hidden = true;
};
RENDER.sort = function (d) {
  const bk = d.def.buckets;
  const ol = el("ol", "items");
  shuffle(d.def.items).forEach(it => {
    d.total++; reg(it.id);
    const li = el("li");
    li.append(el("p", "tf-line", it.t));
    const btns = el("div", "tf-btns sort-btns");
    const fb = el("p", "fix"); fb.hidden = true;
    let done = false;
    bk.forEach((label, i) => {
      const b = el("button", "opt", label); b.type = "button";
      b.addEventListener("click", () => {
        if (done || b.disabled) return;
        if (i === it.b) {
          done = true; b.classList.add("ok");
          btns.querySelectorAll(".opt").forEach(x => { if (x !== b) { x.classList.add("dim"); x.disabled = true; } });
          d.ok++; setScore(d); hit(it.id, true);
          if (it.why) { fb.hidden = false; fb.className = "fix ok"; fb.textContent = "✓ " + it.why; }
        } else {
          b.classList.add("bad", "shake"); b.disabled = true; hit(it.id, false);
          if (it.why) { fb.hidden = false; fb.className = "fix bad"; fb.textContent = "Подсказка: " + it.why; }
        }
      });
      btns.append(b);
    });
    li.append(btns, fb); ol.append(li);
  });
  d.body.append(ol);
};

/* ===== Picture people (appearance words). p.av = { ...options } → SVG ===== */
const AV_HAIR = { blond: "#EFC75E", red: "#C9532F", brown: "#7A4A26", fair: "#E3D3A0", dark: "#2B2220", grey: "#A7A7A7", white: "#E8E8E8" };
function avatarSVG(o) {
  o = Object.assign({ build: "normal", hair: "short", hc: "brown", face: "oval", age: "adult", height: 1, shirt: "#E07A5F" }, o || {});
  const skin = o.tan ? "#A86B3C" : "#F2C9A0", ink = "#33302E";
  const hc = AV_HAIR[o.hc] || o.hc;
  const B = { skinny: [11, 10, 10, 4], thin: [13, 12, 12, 5], slim: [15, 14, 14, 5], normal: [17, 16, 16, 6], wellbuilt: [21, 19, 17, 8], plump: [19, 27, 20, 7], fat: [23, 35, 25, 9], heavy: [26, 29, 25, 9], broad: [29, 19, 15, 7] }[o.build];
  const [sw, bw, ww, aw] = B;
  const F = { oval: [19, 22], round: [23, 22], thin: [15, 24] }[o.face];
  const [rx, ry] = F, cy = 46, top = cy - ry;
  let back = "", front = "", extra = "";
  const scale = o.age === "child" ? 0.62 : o.age === "teen" ? 0.82 : o.height;
  // ---- hair
  const cap = `<path d="M${60 - rx - 1},${cy} Q${60 - rx},${top - 6} 60,${top - 4} Q${60 + rx},${top - 6} ${60 + rx + 1},${cy} Q${60 + rx - 3},${top + 9} 60,${top + 8} Q${60 - rx + 3},${top + 9} ${60 - rx - 1},${cy}Z" fill="${hc}"/>`;
  const sides = y => `<path d="M${60 - rx - 4},${top + 6} Q60,${top - 10} ${60 + rx + 4},${top + 6} L${60 + rx + 4},${y} L${60 - rx - 4},${y}Z" fill="${hc}"/>`;
  if (o.hair === "short") front = cap;
  if (o.hair === "spiky") { let pts = `${60 - rx - 1},${cy - 4} `; for (let i = 0; i <= 6; i++) { const x = 60 - rx + (2 * rx) * i / 6; pts += `${x},${top + 6} ${x + rx / 6},${top - 9 - (i % 2) * 3} `; } pts += `${60 + rx + 1},${cy - 4} ${60 + rx - 2},${top + 9} ${60 - rx + 2},${top + 9}`; front = `<polygon points="${pts}" fill="${hc}"/>`; }
  if (o.hair === "straight") { back = sides(60); front = cap; }
  if (o.hair === "shoulder") { back = sides(76); front = cap; }
  if (o.hair === "long") { back = sides(104); front = cap; }
  if (o.hair === "wavy") { back = `<path d="M${60 - rx - 4},${top + 6} Q60,${top - 10} ${60 + rx + 4},${top + 6} Q${60 + rx + 10},${cy + 8} ${60 + rx + 3},${cy + 18} Q${60 + rx + 11},${cy + 28} ${60 + rx + 4},${cy + 38} L${60 - rx - 4},${cy + 38} Q${60 - rx - 11},${cy + 28} ${60 - rx - 3},${cy + 18} Q${60 - rx - 10},${cy + 8} ${60 - rx - 4},${top + 6}Z" fill="${hc}"/>`; front = cap; }
  if (o.hair === "curly") { let c = ""; for (let a = -200; a <= 20; a += 22) { const r = a * Math.PI / 180; c += `<circle cx="${60 + Math.cos(r) * (rx + 2)}" cy="${cy + Math.sin(r) * (ry + 1)}" r="7" fill="${hc}"/>`; } for (const s of [-1, 1]) c += `<circle cx="${60 + s * (rx + 4)}" cy="${cy + 10}" r="6.5" fill="${hc}"/><circle cx="${60 + s * (rx + 3)}" cy="${cy + 20}" r="6" fill="${hc}"/>`; back = c; front = `<circle cx="52" cy="${top + 3}" r="6" fill="${hc}"/><circle cx="60" cy="${top + 1}" r="6" fill="${hc}"/><circle cx="68" cy="${top + 3}" r="6" fill="${hc}"/>`; }
  if (o.hair === "pigtails") { back = `<circle cx="${60 - rx - 9}" cy="${cy}" r="8" fill="${hc}"/><circle cx="${60 + rx + 9}" cy="${cy}" r="8" fill="${hc}"/><path d="M${60 - rx - 11},${cy + 4} q-2,14 3,22" stroke="${hc}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${60 + rx + 11},${cy + 4} q2,14 -3,22" stroke="${hc}" stroke-width="6" fill="none" stroke-linecap="round"/>`; front = cap + `<circle cx="${60 - rx - 2}" cy="${cy - 3}" r="2.6" fill="#E85D9A"/><circle cx="${60 + rx + 2}" cy="${cy - 3}" r="2.6" fill="#E85D9A"/>`; }
  if (o.hair === "bald") front = `<ellipse cx="${60 - 6}" cy="${top + 6}" rx="6" ry="3" fill="#fff" opacity=".55"/>` + (o.fringe ? `<path d="M${60 - rx},${cy - 2} q-2,8 2,12 M${60 + rx},${cy - 2} q2,8 -2,12" stroke="${hc}" stroke-width="5" fill="none"/>` : "");
  // ---- face
  let eyes, mouth = `<path d="M54,${cy + 10} Q60,${cy + 15} 66,${cy + 10}" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  eyes = `<circle cx="53" cy="${cy + 1}" r="2.2" fill="${ink}"/><circle cx="67" cy="${cy + 1}" r="2.2" fill="${ink}"/>`;
  if (o.look === "cute") { eyes = `<circle cx="52.5" cy="${cy + 1}" r="4" fill="${ink}"/><circle cx="67.5" cy="${cy + 1}" r="4" fill="${ink}"/><circle cx="54" cy="${cy - .5}" r="1.4" fill="#fff"/><circle cx="69" cy="${cy - .5}" r="1.4" fill="#fff"/>`; extra += `<circle cx="${60 - rx + 5}" cy="${cy + 8}" r="3.5" fill="#F29BA6" opacity=".7"/><circle cx="${60 + rx - 5}" cy="${cy + 8}" r="3.5" fill="#F29BA6" opacity=".7"/>`; mouth = `<path d="M56,${cy + 10} Q60,${cy + 14} 64,${cy + 10}" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`; }
  if (o.look === "pretty") { eyes += `<path d="M49,${cy - 2} l-2,-2 M51,${cy - 3} l-1,-3 M71,${cy - 2} l2,-2 M69,${cy - 3} l1,-3" stroke="${ink}" stroke-width="1.4"/>`; mouth = `<ellipse cx="60" cy="${cy + 12}" rx="4" ry="2.2" fill="#D9475B"/>`; }
  if (o.look === "ugly") { eyes = `<circle cx="53" cy="${cy}" r="3.4" fill="${ink}"/><circle cx="67" cy="${cy + 2}" r="1.6" fill="${ink}"/><path d="M48,${cy - 5} L58,${cy - 3} M62,${cy - 3} L72,${cy - 6}" stroke="${ink}" stroke-width="2.4"/>`; extra += `<ellipse cx="60" cy="${cy + 6}" rx="4.5" ry="5" fill="#E4A87F"/><circle cx="${60 + rx - 6}" cy="${cy + 9}" r="1.6" fill="#7A4A26"/>`; mouth = `<path d="M53,${cy + 13} l4,-2 l3,2 l3,-2 l4,2" stroke="${ink}" stroke-width="2" fill="none"/>`; }
  if (o.freckles) for (const [x, y] of [[-9, 6], [-12, 8], [-7, 9], [9, 6], [12, 8], [7, 9], [-10, 11], [10, 11]]) extra += `<circle cx="${60 + x}" cy="${cy + y}" r="1.1" fill="#B5652D"/>`;
  if (o.scar) extra += `<path d="M${64},${cy - 9} L${72},${cy + 6}" stroke="#B23A3A" stroke-width="2"/><path d="M65,${cy - 5} l4,-2 M67,${cy - 1} l4,-2 M69,${cy + 3} l4,-2" stroke="#B23A3A" stroke-width="1.3"/>`;
  if (o.beard) extra += `<path d="M${60 - rx + 1},${cy + 2} Q60,${cy + ry + 18} ${60 + rx - 1},${cy + 2} Q${60 + rx - 6},${cy + 17} 60,${cy + 15} Q${60 - rx + 6},${cy + 17} ${60 - rx + 1},${cy + 2}Z" fill="${hc}"/>`;
  if (o.moustache || o.beard) extra += `<path d="M51,${cy + 9} Q55,${cy + 4} 60,${cy + 7} Q65,${cy + 4} 69,${cy + 9} Q60,${cy + 11} 51,${cy + 9}Z" fill="${hc}"/>`;
  if (o.wrinkles) extra += `<path d="M52,${top + 10} q8,-2 16,0 M53,${top + 14} q7,-2 14,0" stroke="#B88A6A" stroke-width="1.2" fill="none"/><path d="M${60 - rx + 3},${cy + 4} l3,2 M${60 + rx - 3},${cy + 4} l-3,2" stroke="#B88A6A" stroke-width="1.2"/>`;
  if (o.glasses) extra += `<circle cx="53" cy="${cy + 1}" r="5" fill="none" stroke="${ink}" stroke-width="1.6"/><circle cx="67" cy="${cy + 1}" r="5" fill="none" stroke="${ink}" stroke-width="1.6"/><path d="M58,${cy + 1} h4" stroke="${ink}" stroke-width="1.6"/>`;
  // ---- body
  const torso = `<path d="M${60 - sw},72 Q${60 - bw},92 ${60 - ww},112 L${60 + ww},112 Q${60 + bw},92 ${60 + sw},72Z" fill="${o.shirt}"/>`;
  const arms = `<path d="M${60 - sw + 2},75 L${60 - sw - 5 - (bw > 25 ? 6 : 0)},108 M${60 + sw - 2},75 L${60 + sw + 5 + (bw > 25 ? 6 : 0)},108" stroke="${skin}" stroke-width="${aw}" stroke-linecap="round"/>` + (o.build === "wellbuilt" ? `<circle cx="${60 - sw - 1}" cy="84" r="5.5" fill="${skin}"/><circle cx="${60 + sw + 1}" cy="84" r="5.5" fill="${skin}"/>` : "");
  const lw = Math.max(5, ww - 3);
  const legs = `<rect x="${60 - lw - 2}" y="110" width="${lw}" height="42" rx="3" fill="#3E5A8A"/><rect x="62" y="110" width="${lw}" height="42" rx="3" fill="#3E5A8A"/><ellipse cx="${60 - lw / 2 - 3}" cy="153" rx="${lw / 2 + 3}" ry="3" fill="${ink}"/><ellipse cx="${62 + lw / 2 + 1}" cy="153" rx="${lw / 2 + 3}" ry="3" fill="${ink}"/>`;
  const neck = `<rect x="56" y="${cy + ry - 4}" width="8" height="${72 - (cy + ry - 4) + 2}" fill="${skin}"/>`;
  const head = `<ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}"/><ellipse cx="${60 - rx}" cy="${cy + 2}" rx="3" ry="5" fill="${skin}"/><ellipse cx="${60 + rx}" cy="${cy + 2}" rx="3" ry="5" fill="${skin}"/>`;
  if (o.cane) extra += "";
  let fig;
  if (o.age === "baby") {
    fig = `<g transform="translate(0,52)"><ellipse cx="60" cy="88" rx="20" ry="16" fill="#9ED1E8"/><circle cx="44" cy="86" r="5" fill="${skin}"/><circle cx="76" cy="86" r="5" fill="${skin}"/><circle cx="50" cy="101" r="6" fill="${skin}"/><circle cx="70" cy="101" r="6" fill="${skin}"/><circle cx="60" cy="55" r="22" fill="${skin}"/><path d="M60,33 q-6,-6 0,-9 q4,3 -1,6" stroke="${AV_HAIR.brown}" stroke-width="2.4" fill="none"/><circle cx="53" cy="55" r="2.6" fill="${ink}"/><circle cx="67" cy="55" r="2.6" fill="${ink}"/><circle cx="60" cy="65" r="4" fill="#F3B23C"/><circle cx="60" cy="65" r="1.6" fill="#fff"/><circle cx="46" cy="61" r="3" fill="#F29BA6" opacity=".6"/><circle cx="74" cy="61" r="3" fill="#F29BA6" opacity=".6"/></g>`;
  } else {
    const cane = o.cane ? `<path d="M${60 + sw + 9},106 L${60 + sw + 12},154" stroke="#7A4A26" stroke-width="3" stroke-linecap="round"/><path d="M${60 + sw + 9},106 q-1,-6 -6,-4" stroke="#7A4A26" stroke-width="3" fill="none" stroke-linecap="round"/>` : "";
    fig = `<g transform="translate(60,155) scale(${scale}) translate(-60,-155)">${back}${legs}${torso}${arms}${cane}${neck}${head}${eyes}${mouth}${extra}${front}</g>`;
  }
  let ruler = "";
  if (o.ruler) { ruler = `<path d="M10,14 V155" stroke="#9AA7B4" stroke-width="1.5"/>`; for (let y = 155; y >= 14; y -= 14) ruler += `<path d="M10,${y} h6" stroke="#9AA7B4" stroke-width="1.5"/>`; }
  const bwid = o.badge ? 12 + o.badge.length * 7.2 : 0;
  const badge = o.badge ? `<rect x="${116 - bwid}" y="4" width="${bwid}" height="20" rx="10" fill="#2A55C9"/><text x="${116 - bwid / 2}" y="18" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#fff">${o.badge}</text>` : "";
  return `<svg viewBox="${o.portrait ? "24 10 72 72" : "0 0 120 160"}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${o.portrait ? "" : '<path d="M8,155 H112" stroke="#C9D2C9" stroke-width="2"/>'}${ruler}${fig}${o.portrait ? "" : badge}</svg>`;
}
const picEl = (p, cls) => { const d = el("div", cls || "pic"); d.innerHTML = avatarSVG(p.av); return d; };
RENDER.pic = function (d) {
  const ol = el("ol", "items");
  const pool = (d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P).filter(p => p.av);
  shuffle(pool).forEach(p => {
    const li = el("li");
    li.append(picEl(p, "pic q-pic"));
    const others = shuffle(pool.filter(x => x.id !== p.id)).map(x => x.phrase).slice(0, 3);
    const box = el("div", "mcq");
    box.append(options([p.phrase, ...others], [p.phrase], p.id, d, true));
    d.total++;
    li.append(box); ol.append(li);
  });
  d.body.append(ol);
};
/* auto drills built from P */
RENDER.ru2en = function (d) {
  const pool = d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P;
  d.def = Object.assign({}, d.def, { items: pool.map(p => ({ id: p.id, q: p.ru, o: [p.phrase, ...shuffle(pool.filter(x => x.id !== p.id)).slice(0, 3).map(x => x.phrase)] })) });
  RENDER.mcq(d);
};
RENDER.en2ru = function (d) {
  const pool = d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P;
  d.def = Object.assign({}, d.def, { items: pool.map(p => ({ id: p.id, q: p.phrase, o: [p.ru, ...shuffle(pool.filter(x => x.id !== p.id)).slice(0, 3).map(x => x.ru)] })) });
  RENDER.mcq(d);
};
RENDER.letters = function (d) {
  const pool = (d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P).filter(p => !/\s/.test(p.spell || p.phrase));
  d.def = Object.assign({}, d.def, { items: pool.map(p => ({ id: p.id, q: p.ru, s: (p.spell || p.phrase).split("").join(" ") })) });
  RENDER.order(d);
};
RENDER.write = function (d) {
  const pool = d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P;
  d.def = Object.assign({}, d.def, { items: pool.map(p => ({ id: p.id, t: `${p.ru} — [[${p.ans || p.phrase}]]` })) });
  RENDER.gaps(d);
};

function startDrill(num, def) {
  const d = card(num, def);
  d.num = num;
  const build = () => {
    d.ok = 0; d.total = 0;
    RENDER[def.type](d);
    setScore(d);
    resetBtn(d, build);
  };
  build();
}

document.getElementById("reset-all").addEventListener("click", e => {
  const b = e.currentTarget;
  if (b.dataset.armed) { M = {}; save(); renderBoard(); b.textContent = "Сбросить прогресс"; delete b.dataset.armed; }
  else { b.dataset.armed = "1"; b.textContent = "Нажми ещё раз для сброса"; setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = "Сбросить прогресс"; } }, 3000); }
});
const boardLink = el("a", null, META.boardLabel || "Слова"); boardLink.href = "#board-sec";
document.getElementById("nav").append(boardLink);
const CARDS = { type: "cards", title: "Карточки", short: "Карточки",
  instr: "Прочитай число словами и вспомни, как оно пишется цифрами. Нажми на карточку, чтобы перевернуть, 🔊 — послушать. Потом нажми «Знаю» или «Ещё раз» — эти карточки вернутся в конце." };
(META.cards === false ? DRILLS : [CARDS, ...DRILLS]).forEach((def, i) => startDrill(i + 1, def));
COUNTING = false;
renderBoard();

