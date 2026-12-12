/* ===== Numbers: words, Russian words, ordinals; drill item generators ===== */
const N_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const N_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function nWord(n) {
  if (n < 20) return N_ONES[n];
  if (n === 100) return "one hundred";
  const t = N_TENS[Math.floor(n / 10)], o = n % 10;
  return o ? `${t}-${N_ONES[o]}` : t;
}
const N_ORD_IRR = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
function ordOf(w) {
  if (N_ORD_IRR[w]) return N_ORD_IRR[w];
  if (/y$/.test(w)) return w.replace(/y$/, "ieth");
  return w + "th";
}
function oWord(n) {
  const w = nWord(n);
  if (n === 100) return "one hundredth";
  const parts = w.split("-");
  parts[parts.length - 1] = ordOf(parts[parts.length - 1]);
  return parts.join("-");
}
function oSuf(n) {
  const t = n % 100;
  if (t >= 11 && t <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th";
}
const oDig = n => `${n}${oSuf(n)}`;

const R_ONES = ["ноль", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
const R_TENS = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
function rWord(n) {
  if (n < 20) return R_ONES[n];
  if (n === 100) return "сто";
  const t = R_TENS[Math.floor(n / 10)], o = n % 10;
  return o ? `${t} ${R_ONES[o]}` : t;
}
const R_ORD = ["нулевой", "первый", "второй", "третий", "четвёртый", "пятый", "шестой", "седьмой", "восьмой", "девятый", "десятый", "одиннадцатый", "двенадцатый", "тринадцатый", "четырнадцатый", "пятнадцатый", "шестнадцатый", "семнадцатый", "восемнадцатый", "девятнадцатый"];
const R_ORD_T = ["", "", "двадцатый", "тридцатый", "сороковой", "пятидесятый", "шестидесятый", "семидесятый", "восьмидесятый", "девяностый"];
function rOrd(n) {
  if (n < 20) return R_ORD[n];
  if (n === 100) return "сотый";
  const t = Math.floor(n / 10), o = n % 10;
  return o ? `${R_TENS[t]} ${R_ORD[o]}` : R_ORD_T[t];
}

/* typical spelling mistakes of Russian learners */
const MISSPELL = {
  three: "tree", four: "for", five: "fiv", eight: "eigth", nine: "nain", twelve: "twelf",
  thirteen: "threeteen", fourteen: "forteen", fifteen: "fiveteen", eighteen: "eightteen", nineteen: "ninteen",
  twenty: "twendy", thirty: "threety", forty: "fourty", fifty: "fivety", sixty: "sixsty", seventy: "seventhy", eighty: "eightty", ninety: "ninty",
  zero: "ziro", one: "wan", two: "tow", six: "sics", seven: "sevn", ten: "tenn", eleven: "elewen", sixteen: "sixsteen", seventeen: "seventeen".replace("teen","ten"),
  first: "oneth", sixth: "sixt", seventh: "sevenst", tenth: "tenht", eleventh: "elevenst", thirteenth: "thirdteenth", fourteenth: "forteenth", fifteenth: "fiveteenth", sixteenth: "sixsteenth", seventeenth: "seventeeth", eighteenth: "eightteenth", nineteenth: "ninteenth", second: "twoth", third: "threeth", fourth: "forth", fifth: "fiveth", eighth: "eightth", ninth: "nineth", twelfth: "twelveth",
  twentieth: "twentyth", thirtieth: "thirtyth", fortieth: "fourtieth", fiftieth: "fivetieth", ninetieth: "ninetyth",
  "one hundred": "one houndred", "one hundredth": "one hundreth"
};
function misspell(w) {
  if (MISSPELL[w]) return MISSPELL[w];
  const parts = w.split("-");
  for (let i = parts.length - 1; i >= 0; i--) {
    if (MISSPELL[parts[i]]) { const q = [...parts]; q[i] = MISSPELL[parts[i]]; return q.join("-"); }
  }
  return null;
}

/* Build P for a page. kind: "card" | "ord" */
function numP(list, kind) {
  return list.map(n => kind === "ord"
    ? { id: "o" + n, n, phrase: oWord(n), ans: altAns(oWord(n)), ru: oDig(n), en: rOrd(n) }
    : { id: "n" + n, n, phrase: nWord(n), ans: altAns(nWord(n)), ru: String(n), en: rWord(n) });
}
function altAns(w) {
  const a = [w];
  if (w.includes("-")) a.push(w.replace(/-/g, " "));
  if (/^one hundred/.test(w)) a.push(w.replace(/^one /, "a "), w.replace(/^one /, ""));
  return a.join("/");
}
/* numbers that sound/look alike: 13/30, 14/40, 6/16/60, 21/12 … */
function confusers(n, kind, pool) {
  const c = new Set();
  const o = n % 10, t = Math.floor(n / 10);
  if (n >= 13 && n <= 19) { c.add(o * 10); c.add(o); }
  if (n >= 20 && n < 100 && o === 0) { c.add(10 + t); c.add(t); }
  if (n >= 21 && n < 100 && o) { c.add(o * 10 + t); c.add(t * 10); c.add(10 + o); }
  if (n < 10 && n > 0) { c.add(10 + n); if (n > 1) c.add(n * 10); }
  if (n === 12) { c.add(20); c.add(2); }
  if (n === 11) { c.add(1); c.add(10); }
  if (n === 100) { c.add(10); c.add(90); }
  c.delete(n);
  const out = [...c].filter(x => x >= 0 && x <= 100 && (kind !== "ord" || x > 0));
  const extra = shuffle(pool.map(p => p.n).filter(x => x !== n && !out.includes(x)));
  return [...shuffle(out), ...extra].slice(0, 3);
}
const lab = (n, kind) => kind === "ord" ? oWord(n) : nWord(n);
const dig = (n, kind) => kind === "ord" ? oDig(n) : String(n);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
