/* ===== Number drills. META.kind = "card" | "ord" ===== */
const KIND = META.kind || "card";
const poolOf = d => d.def.ids ? P.filter(p => d.def.ids.includes(p.id)) : P;
const idOf = n => (KIND === "ord" ? "o" : "n") + n;
function speakBtn(text) {
  const s = el("button", "speak", "🔊"); s.type = "button"; s.setAttribute("aria-label", "слушать");
  s.addEventListener("click", () => speak(text));
  return s;
}
function mcqList(d, items) {
  /* items: {id, q (string|node), o:[right, ...wrong], why} */
  const ol = el("ol", "items");
  shuffle(items).forEach(it => {
    const li = el("li");
    const q = el("div", "q");
    if (typeof it.q === "string") q.textContent = it.q; else q.append(it.q);
    li.append(q);
    const box = el("div", "mcq");
    const why = el("p", "fix ok"); why.hidden = true;
    if (it.why) why.append("✓ ", it.why);
    box.append(options([...new Set(it.o)], [it.o[0]], it.id, d, true, () => { if (it.why) why.hidden = false; }));
    d.total++;
    li.append(box, why); ol.append(li);
  });
  d.body.append(ol);
}

/* word → digits */
RENDER.w2d = function (d) {
  const pool = poolOf(d);
  mcqList(d, pool.map(p => ({ id: p.id, q: p.phrase, o: [p.ru, ...confusers(p.n, KIND, pool).map(n => dig(n, KIND))] })));
  d.body.querySelectorAll(".q").forEach(q => q.classList.add("big-word"));
};
/* digits → word */
RENDER.d2w = function (d) {
  const pool = poolOf(d);
  mcqList(d, pool.map(p => ({ id: p.id, q: p.ru, o: [p.phrase, ...confusers(p.n, KIND, pool).map(n => lab(n, KIND))] })));
  d.body.querySelectorAll(".q").forEach(q => q.classList.add("big-num"));
};
/* listen → digits */
RENDER.hear = function (d) {
  const pool = poolOf(d);
  mcqList(d, pool.map(p => {
    const q = el("div", "listen-q");
    if (HAS_TTS) {
      q.append(speakBtn(p.phrase));
      const w = el("button", "btn small ghost", "показать слово"); w.type = "button";
      w.addEventListener("click", () => w.replaceWith(el("b", "listen-word", p.phrase)));
      q.append(w);
    } else q.append(el("b", "listen-word", p.phrase));
    return { id: p.id, q, o: [p.ru, ...confusers(p.n, KIND, pool).map(n => dig(n, KIND))] };
  }));
};
/* typed answers: digits from audio, or word from digits */
function typedList(d, items, placeholder) {
  /* items: {id, q: node, ans: [..], show} */
  const ol = el("ol", "items");
  const rows = [];
  shuffle(items).forEach((it, i) => {
    const li = el("li"); li.className = "typed-row";
    li.append(it.q);
    const inp = el("input", "gap");
    inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.placeholder = placeholder;
    inp.setAttribute("autocapitalize", "off"); inp.setAttribute("aria-label", "ответ");
    if (it.numeric) inp.inputMode = KIND === "ord" ? "text" : "numeric";
    inp.style.width = `${Math.max(7, it.show.length + 3)}ch`;
    reg(it.id);
    const r = { inp, it, ok: false };
    rows.push(r);
    inp.addEventListener("input", () => inp.classList.remove("ok", "bad", "shown"));
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); d.check(); } });
    li.append(inp); ol.append(li);
    d.total++;
  });
  d.check = () => {
    rows.forEach(r => {
      if (r.ok) return;
      const v = norm(r.inp.value).replace(/\s*-\s*/g, "-");
      if (!v) return;
      r.inp.classList.remove("ok", "bad", "shown");
      if (r.it.ans.map(a => norm(a)).includes(v)) { r.ok = true; r.inp.classList.add("ok"); r.inp.readOnly = true; d.ok++; hit(r.it.id, true); }
      else { r.inp.classList.add("bad"); hit(r.it.id, false); }
    });
    setScore(d);
  };
  d.body.append(ol);
  const c = el("button", "btn primary", "Проверить"); c.type = "button"; c.addEventListener("click", d.check);
  const s = el("button", "btn", "Показать ответы"); s.type = "button";
  s.addEventListener("click", () => rows.forEach(r => { if (!r.ok) { r.inp.value = r.it.show; r.inp.classList.remove("bad"); r.inp.classList.add("shown"); } }));
  d.foot.append(c, s);
}
/* dictation: hear a number, type it in digits. def.random = [from, to, count] adds new random numbers each time */
RENDER.dict = function (d) {
  let nums = poolOf(d).map(p => p.n);
  if (d.def.count) nums = shuffle(nums).slice(0, d.def.count);
  if (d.def.random) {
    const [a, b, k] = d.def.random;
    const set = new Set(nums);
    let guard = 0;
    while (set.size < nums.length + k && guard++ < 500) set.add(rnd(a, b));
    nums = [...set];
  }
  typedList(d, nums.map(n => {
    const q = el("span", "listen-q");
    const w = lab(n, KIND);
    if (HAS_TTS) {
      q.append(speakBtn(w));
      const b = el("button", "btn small ghost", "показать"); b.type = "button";
      b.addEventListener("click", () => b.replaceWith(el("b", "listen-word", w)));
      q.append(b);
    } else q.append(el("b", "listen-word", w));
    const ans = KIND === "ord" ? [oDig(n), String(n), n + "th"].filter((x, i) => i < 2) : [String(n)];
    return { id: idOf(n), q, ans, show: dig(n, KIND), numeric: true };
  }), KIND === "ord" ? "21st" : "цифрами");
};
/* digits → type the word. def.random adds random numbers */
RENDER.spellw = function (d) {
  let nums = poolOf(d).map(p => p.n);
  if (d.def.count) nums = shuffle(nums).slice(0, d.def.count);
  if (d.def.random) {
    const [a, b, k] = d.def.random;
    const set = new Set(nums); let guard = 0;
    while (set.size < nums.length + k && guard++ < 500) set.add(rnd(a, b));
    nums = [...set];
  }
  typedList(d, nums.map(n => {
    const q = el("span", "num-q", dig(n, KIND));
    const w = lab(n, KIND);
    return { id: idOf(n), q, ans: altAns(w).split("/"), show: w };
  }), "словами");
};
/* is it spelled right? */
RENDER.spellTF = function (d) {
  const pool = poolOf(d).filter(p => misspell(p.phrase));
  const items = shuffle(pool).map((p, i) => {
    const bad = i % 2 === 0;
    return { id: p.id, t: `${p.ru} — ${bad ? misspell(p.phrase) : p.phrase}`, ok: !bad, fix: p.phrase };
  });
  d.def = Object.assign({}, d.def, { items });
  RENDER.tf(d);
};
/* little sums (cardinals) */
RENDER.math = function (d) {
  const [lo, hi] = d.def.range, k = d.def.count || 10;
  const items = [], seen = new Set();
  let guard = 0;
  while (items.length < k && guard++ < 1000) {
    const res = rnd(Math.max(lo, 1), hi);
    let a, b, sign;
    if (d.def.tens) { a = 10 * rnd(1, res / 10); if (a > res) continue; b = res - a; sign = "+"; if (b % 10) continue; if (!b) continue; }
    else if (Math.random() < .6) { a = rnd(0, res); b = res - a; sign = "+"; }
    else { a = rnd(res, Math.min(hi, res + 30)); b = a - res; sign = "−"; }
    const key = `${a}${sign}${b}`; if (seen.has(key)) continue; seen.add(key);
    const say = `${nWord(a)} ${sign === "+" ? "plus" : "minus"} ${nWord(b)}`;
    const q = el("span", null); q.append(el("span", "math", `${say} = ?`));
    const wrong = confusers(res, "card", P.length ? P : numP([res + 1, res + 2, res - 1].filter(x => x >= 0), "card")).map(n => nWord(n));
    items.push({ id: idOf(res), q, o: [nWord(res), ...wrong] });
  }
  mcqList(d, items);
};
/* what comes next? */
RENDER.next = function (d) {
  const [lo, hi] = d.def.range, step = d.def.step || 1, k = d.def.count || 8;
  const items = [], seen = new Set(); let guard = 0;
  while (items.length < k && guard++ < 500) {
    const start = lo + step * rnd(0, Math.floor((hi - lo) / step) - 3);
    if (seen.has(start)) continue; seen.add(start);
    const seq = [0, 1, 2].map(i => start + i * step), ans = start + 3 * step;
    if (ans > hi) continue;
    const pool = P.map(p => p.n).filter(n => n !== ans);
    const wrong = shuffle([ans + step, ans - 2 * step, ...confusers(ans, KIND, P)].filter(n => n !== ans && n > (KIND === "ord" ? 0 : -1) && n <= 100));
    items.push({ id: idOf(ans), q: seq.map(n => lab(n, KIND)).join(", ") + ", …", o: [lab(ans, KIND), ...[...new Set(wrong)].slice(0, 3)].map(x => typeof x === "number" ? lab(x, KIND) : x) });
  }
  mcqList(d, items);
};
/* ordinal suffix st / nd / rd / th */
RENDER.suffix = function (d) {
  let nums = poolOf(d).map(p => p.n);
  if (d.def.random) { const [a, b, k] = d.def.random; const s = new Set(nums); let g = 0; while (s.size < nums.length + k && g++ < 500) s.add(rnd(a, b)); nums = [...s]; }
  const all = ["st", "nd", "rd", "th"];
  mcqList(d, nums.map(n => ({ id: idOf(n), q: `${n}__  (${oWord(n)})`, o: [oSuf(n), ...all.filter(x => x !== oSuf(n))],
    why: n % 100 >= 11 && n % 100 <= 13 ? `${n}th — у 11, 12, 13 всегда th.` : null })));
};
/* dates and places: ordinal in a sentence */
const MONTHS = [["January", "января"], ["February", "февраля"], ["March", "марта"], ["April", "апреля"], ["May", "мая"], ["June", "июня"], ["July", "июля"], ["August", "августа"], ["September", "сентября"], ["October", "октября"], ["November", "ноября"], ["December", "декабря"]];
RENDER.dates = function (d) {
  const pool = poolOf(d);
  const T = [
    n => [`Мой день рождения ${n} ${MONTHS[n % 12][1]}.`, `My birthday is on the ___ of ${MONTHS[n % 12][0]}.`],
    n => [`Он живёт на ${rOrd(n).replace(/ый$|ой$|ий$/, m => ({ "ый": "ом", "ой": "ом", "ий": "ьем" })[m])} этаже.`, `He lives on the ___ floor.`],
    n => [`Сегодня ${n} ${MONTHS[(n + 5) % 12][1]}.`, `Today is the ___ of ${MONTHS[(n + 5) % 12][0]}.`],
    n => [`Она пришла ${rOrd(n).replace(/ый$|ой$|ий$/, m => ({ "ый": "ой", "ой": "ой", "ий": "ьей" })[m])}.`, `She came ___.`],
    n => [`Это мой ${rOrd(n)} урок английского.`, `It's my ___ English lesson.`]
  ];
  const items = pool.map((p, i) => {
    const n = p.n;
    const f = n > 31 ? T[[1, 4][i % 2]] : T[i % T.length];
    const [ru, en] = f(n);
    const q = el("span"); q.append(el("span", "ru-line", ru), el("br"), el("span", "en-line", en));
    const wrong = [nWord(n), misspell(p.phrase) || oWord(n + 1), oWord(confusers(n, "ord", pool)[0] || n + 2)];
    return { id: p.id, q, o: [p.phrase, ...wrong] };
  });
  mcqList(d, items);
};
/* 60-second speed game */
RENDER.speed = function (d) {
  const pool = poolOf(d);
  const secs = d.def.secs || 60;
  const key = META.ls + "-best";
  let best = 0; try { best = +(localStorage.getItem(key) || 0); } catch (e) {}
  const box = el("div", "speed");
  const top = el("div", "speed-top");
  const timer = el("span", "speed-t", `${secs}`), sc = el("span", "speed-s", "0"), bestEl = el("span", "speed-b", best ? `рекорд: ${best}` : "");
  top.append(el("span", null, "⏱ "), timer, el("span", null, " сек  ·  ✓ "), sc, bestEl);
  const q = el("div", "speed-q"), opts = el("div", "mcq speed-o");
  const start = el("button", "btn primary", "Старт!"); start.type = "button";
  box.append(top, q, opts, start);
  d.body.append(box);
  d.total = 0;
  let score = 0, left = secs, tick = null, cur = null;
  const mode = () => d.def.mode || (Math.random() < .5 ? "d2w" : "w2d");
  function nextQ() {
    let nums = pool.map(p => p.n);
    if (d.def.random) { const [a, b] = d.def.random; nums = nums.concat(Array.from({ length: 30 }, () => rnd(a, b))); }
    let n; do { n = nums[rnd(0, nums.length - 1)]; } while (cur && n === cur && nums.length > 1);
    cur = n;
    const m = mode();
    q.textContent = m === "d2w" ? dig(n, KIND) : lab(n, KIND);
    q.className = "speed-q " + (m === "d2w" ? "big-num" : "big-word");
    const wrong = confusers(n, KIND, pool);
    const list = shuffle([n, ...wrong]);
    opts.innerHTML = "";
    list.forEach(x => {
      const b = el("button", "opt", m === "d2w" ? lab(x, KIND) : dig(x, KIND)); b.type = "button";
      b.addEventListener("click", () => {
        if (!tick) return;
        if (x === n) { score++; sc.textContent = score; hit(idOf(n), true); nextQ(); }
        else { b.classList.add("bad", "shake"); b.disabled = true; hit(idOf(n), false); left = Math.max(0, left - 2); timer.textContent = left; }
      });
      opts.append(b);
    });
  }
  function stop() {
    clearInterval(tick); tick = null;
    opts.innerHTML = "";
    if (score > best) { best = score; try { localStorage.setItem(key, best); } catch (e) {} }
    q.className = "speed-q";
    q.textContent = `Время вышло! Правильно: ${score}.` + (score >= best && score ? " Новый рекорд! 🎉" : "");
    bestEl.textContent = `рекорд: ${best}`;
    d.ok = score; d.total = score; setScore(d);
    start.hidden = false; start.textContent = "Ещё раз";
  }
  start.addEventListener("click", () => {
    score = 0; left = secs; sc.textContent = "0"; timer.textContent = left; start.hidden = true;
    tick = setInterval(() => { left--; timer.textContent = Math.max(0, left); if (left <= 0) stop(); }, 1000);
    nextQ();
  });
};
