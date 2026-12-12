# Builds every page of the Numbers site.  usage: python3 src/build.py   (from repo root)
import os, json, html
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = os.path.join(R, 'src', 'engine')
rd = lambda f: open(os.path.join(E, f), encoding='utf-8').read()
CSS, ENG, LIB, ND = rd('style.css'), rd('engine.js'), rd('numlib.js'), rd('numdrills.js')
ENG = ENG.replace('function startDrill(', ND + '\nfunction startDrill(', 1)
assert 'RENDER.speed' in ENG
e = html.escape

W = ['zero','one','two','three','four','five','six','seven','eight','nine','ten']

def card_drills(lo, hi, step=1, tens=False, mixed=False):
    D = [
        dict(type='match', title='Найди пару', short='Пары', instr='Нажми на число словами, потом на эти же цифры.'),
        dict(type='w2d', title='Слово → цифры', short='Слово → цифры', instr='Прочитай число словами и выбери, как оно пишется цифрами.'),
        dict(type='d2w', title='Цифры → слово', short='Цифры → слово', instr='Посмотри на цифры и выбери правильное слово. Будь внимателен: thirteen — 13, thirty — 30.'),
        dict(type='hear', title='Послушай и выбери', short='Слушаем', instr='Нажми 🔊, послушай число и выбери цифры. Не расслышал — нажми ещё раз или «показать слово».'),
        dict(type='dict', title='Диктант', short='Диктант', instr='Нажми 🔊, послушай число и напиши его цифрами. Потом нажми «Проверить».',
             **({'random': [21, 99, 8]} if mixed else {})),
        dict(type='letters', title='Собери слово из букв', short='Буквы', instr='Нажимай на буквы по порядку, чтобы получилось число словами.'),
        dict(type='write', title='Напиши словом', short='Пишем', instr='Напиши число английским словом. Дефис можно ставить или не ставить: twenty-one = twenty one.'),
        dict(type='spellTF', title='Правильно написано?', short='Ошибки', instr='Посмотри, как написано число. Если есть ошибка — нажми «Неверно».'),
        dict(type='next', title='Какое число дальше?', short='Дальше', instr='Прочитай ряд чисел и выбери, какое число идёт следующим.', range=[lo, hi], step=step),
        dict(type='math', title='Посчитай по-английски', short='Примеры', instr='Реши пример и выбери ответ словом. plus — плюс, minus — минус.', range=[lo, hi], tens=tens, count=10),
    ]
    if mixed:
        D.insert(7, dict(type='spellw', title='Новые числа словами', short='Новые числа', instr='Здесь каждый раз новые числа! Напиши их английскими словами. Нажми «Начать заново» — получишь другие.', count=4, random=[21, 99, 8]))
    D.append(dict(type='speed', title='На скорость: 60 секунд', short='На скорость', instr='Нажми «Старт!» и отвечай как можно быстрее. Ошибка отнимает 2 секунды. Попробуй побить свой рекорд!',
                  **({'random': [21, 99]} if mixed else {})))
    return D

def ord_drills(lo, hi, mixed=False):
    D = [
        dict(type='match', title='Найди пару', short='Пары', instr='Нажми на порядковое число словами, потом на его запись цифрами (1st, 2nd…).'),
        dict(type='w2d', title='Слово → цифры', short='Слово → цифры', instr='Прочитай слово и выбери запись цифрами.'),
        dict(type='d2w', title='Цифры → слово', short='Цифры → слово', instr='Посмотри на запись и выбери правильное слово.'),
        dict(type='suffix', title='st, nd, rd или th?', short='Окончания', instr='1st, 2nd, 3rd — а дальше почти всегда th. Выбери правильное окончание.',
             **({'random': [21, 99, 6]} if mixed else {})),
        dict(type='hear', title='Послушай и выбери', short='Слушаем', instr='Нажми 🔊, послушай и выбери запись цифрами.'),
        dict(type='dict', title='Диктант', short='Диктант', instr='Нажми 🔊, послушай и напиши цифрами с окончанием: 1st, 2nd, 3rd, 4th…',
             **({'random': [21, 99, 6]} if mixed else {})),
        dict(type='letters', title='Собери слово из букв', short='Буквы', instr='Нажимай на буквы по порядку, чтобы получилось порядковое число.'),
        dict(type='write', title='Напиши словом', short='Пишем', instr='Напиши порядковое число английским словом.'),
        dict(type='spellTF', title='Правильно написано?', short='Ошибки', instr='Посмотри, как написано слово. Если есть ошибка — нажми «Неверно».'),
        dict(type='next', title='Что дальше?', short='Дальше', instr='Прочитай ряд и выбери, что идёт следующим.', range=[lo, hi], step=1 if not mixed else 10),
        dict(type='dates', title='Даты, этажи, места', short='В предложении', instr='Прочитай по-русски и выбери слово для пропуска. Помни: в датах говорим the fifth of May.'),
    ]
    D.append(dict(type='speed', title='На скорость: 60 секунд', short='На скорость', instr='Нажми «Старт!» и отвечай как можно быстрее. Ошибка отнимает 2 секунды.',
                  **({'random': [1, 100]} if mixed else {})))
    return D

MIXED = [21, 28, 33, 36, 42, 45, 47, 54, 59, 64, 68, 71, 73, 82, 86, 90, 93, 97, 99, 100]
OMIXED = [21, 22, 23, 24, 30, 31, 32, 40, 43, 50, 55, 60, 62, 70, 73, 80, 88, 90, 99, 100]
PAGES = [
    # folder, file, kind, nums, title, eyebrow, sub, drills, nav label
    ('cardinal', '0-10.html', 'card', list(range(0, 11)), 'Numbers 0–10', 'Numbers · количественные · 1',
     'Числа от zero до ten: карточки (слово — цифра), озвучка и 12 заданий.', card_drills(0, 10), '0–10'),
    ('cardinal', '11-20.html', 'card', list(range(11, 21)), 'Numbers 11–20', 'Numbers · количественные · 2',
     'Числа от eleven до twenty. Запомни -teen: thirteen, fourteen… Карточки и 12 заданий.', card_drills(10, 20), '11–20'),
    ('cardinal', 'tens.html', 'card', list(range(10, 101, 10)), 'Tens 10–100', 'Numbers · количественные · 3',
     'Десятки: ten, twenty, thirty… one hundred. Не путай thirteen (13) и thirty (30)!', card_drills(10, 100, 10, tens=True), 'Десятки'),
    ('cardinal', 'mixed.html', 'card', MIXED, 'Numbers 21–100', 'Numbers · количественные · 4',
     'Числа вперемешку: twenty-eight, sixty-four, ninety-nine… Диктант и письмо каждый раз с новыми числами.', card_drills(21, 100, mixed=True), 'Вперемешку'),
    ('ordinal', '1-10.html', 'ord', list(range(1, 11)), 'Ordinals 1st–10th', 'Numbers · порядковые · 1',
     'Порядковые числа: first, second, third… tenth. Карточки и 12 заданий.', ord_drills(1, 10), '1st–10th'),
    ('ordinal', '11-20.html', 'ord', list(range(11, 21)), 'Ordinals 11th–20th', 'Numbers · порядковые · 2',
     'eleventh, twelfth, thirteenth… twentieth. Карточки и 12 заданий.', ord_drills(10, 20), '11th–20th'),
    ('ordinal', 'mixed.html', 'ord', OMIXED, 'Ordinals to 100th', 'Numbers · порядковые · 3',
     '20 порядковых чисел до ста: twenty-first, forty-third, one hundredth…', ord_drills(10, 100, mixed=True), 'Вперемешку'),
]
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Young+Serif&family=Figtree:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500&display=swap">')
NAVCSS = ('<style>.parts-nav{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 14px}'
          '.parts-nav a{font-size:14px;font-weight:600;text-decoration:none;padding:5px 12px;border-radius:999px;border:1.5px solid var(--line);color:var(--ink);background:var(--card)}'
          '.parts-nav a.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}'
          '.parts-nav .home{border:none;background:none;color:var(--accent);padding-left:0}</style>')

def page(folder, fn, kind, nums, title, eyebrow, sub, drills, _lab):
    group = [p for p in PAGES if p[0] == folder]
    gname = 'Количественные' if folder == 'cardinal' else 'Порядковые'
    links = ''.join(f'<a href="{g[1]}"{" class=\"on\"" if g[1] == fn else ""}>{e(g[8])}</a>' for g in group)
    nav = f'{NAVCSS}<nav class="parts-nav" aria-label="Разделы"><a class="home" href="../index.html">← Numbers</a>{links}</nav>'
    meta = {'ls': f'numbers-{folder}-{fn[:-5]}', 'kind': kind, 'boardLabel': 'Числа'}
    pack = (f'const META = {json.dumps(meta, ensure_ascii=False)};\n'
            f'const P = numP({json.dumps(nums)}, "{kind}");\n'
            f'const DRILLS = {json.dumps(drills, ensure_ascii=False, indent=1)};\n')
    return f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} · Numbers</title>
{FONTS}
<style>
{CSS}</style>
</head>
<body>
<header class="hero wrap">
{nav}
  <p class="eyebrow">{e(eyebrow)}</p>
  <h1>{e(title)}</h1>
  <p class="sub">{e(sub)}</p>
</header>

<div class="bar">
  <div class="wrap">
    <nav class="nav" id="nav" aria-label="Задания"></nav>
    <div class="progress" aria-live="polite">
      <div class="track"><div class="fill" id="fill"></div></div>
      <span><b id="mastered">0</b> / <b id="ptotal">0</b> выучено</span>
    </div>
  </div>
</div>

<main class="wrap" id="main">
  <section id="board-sec">
    <h2>{gname} числа</h2>
    <p class="lead">Каждый правильный ответ — одна точка. Все точки зелёные — число выучено. Красная рамка — повтори это число.</p>
    <div class="board" id="board"></div>
    <div class="board-foot">
      <span>Прогресс сохраняется в этом браузере.</span>
      <button class="btn small" type="button" id="reset-all">Сбросить прогресс</button>
    </div>
  </section>
</main>

<script>
{LIB}
{pack}
{ENG}
</script>
</body>
</html>
'''

for p in PAGES:
    os.makedirs(os.path.join(R, p[0]), exist_ok=True)
    open(os.path.join(R, p[0], p[1]), 'w', encoding='utf-8').write(page(*p))

# hub
def hubcard(p, step):
    return (f'<a class="card" href="{p[0]}/{p[1]}"><div class="top"><span class="step">{step}</span>'
            f'<span class="pill">{len(p[3])} чисел</span></div><h2>{e(p[4])}</h2><p>{e(p[6])}</p></a>')
cards = [p for p in PAGES if p[0] == 'cardinal']; ords = [p for p in PAGES if p[0] == 'ordinal']
hub = f'''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Numbers · Числа по-английски</title><style>
:root{{--paper:#f1f4f0;--card:#fff;--ink:#1b2733;--muted:#5b6977;--line:#d6dcd5;--accent:#2a55c9;--green:#1d8455}}
@media (prefers-color-scheme:dark){{:root{{--paper:#11171d;--card:#19212a;--ink:#e4eaf0;--muted:#9aa7b4;--line:#2b3642;--accent:#8aa8ff;--green:#62d39f}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--paper);color:var(--ink);font:17px/1.6 system-ui,-apple-system,sans-serif}}.wrap{{max-width:760px;margin:auto;padding:22px 18px 65px}}a{{color:var(--accent)}}.eyebrow{{color:var(--muted);font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin:38px 0 8px}}h1{{font:normal clamp(32px,6vw,47px)/1.15 Georgia,serif;margin:0 0 12px}}h2{{font:normal 24px Georgia,serif;margin:0 0 6px}}.sec{{font:normal 26px Georgia,serif;margin:34px 0 4px}}.sec-sub{{color:var(--muted);margin:0 0 14px;font-size:15px}}.intro{{color:var(--muted);margin:0 0 10px}}.cards{{display:grid;gap:12px}}.card{{display:block;text-decoration:none;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:13px;padding:18px 20px}}.card:hover{{border-color:var(--accent)}}.top{{display:flex;justify-content:space-between;gap:10px}}.step{{font-size:12px;font-weight:700;color:var(--accent);letter-spacing:.06em}}.pill{{font-size:13px;border:1px solid var(--green);color:var(--green);border-radius:30px;padding:1px 10px}}.card p{{margin:7px 0 0;color:var(--muted);font-size:14px}}.note{{font-size:14px;color:var(--muted);margin-top:24px}}
</style></head><body><main class="wrap"><p class="eyebrow">Vocabulary · Numbers</p><h1>Numbers · Числа</h1><p class="intro">Учим числа по-английски: карточки (на одной стороне число словом, на другой — цифрами и по-русски), озвучка, диктант, письмо, игра на скорость.</p>
<h2 class="sec">Количественные числа</h2><p class="sec-sub">one, two, three… — сколько?</p><div class="cards">
{"".join(hubcard(p, f"ШАГ {i+1}") for i, p in enumerate(cards))}</div>
<h2 class="sec">Порядковые числа</h2><p class="sec-sub">first, second, third… — который по счёту?</p><div class="cards">
{"".join(hubcard(p, f"ШАГ {i+1}") for i, p in enumerate(ords))}</div>
<p class="note">Прогресс сохраняется в браузере отдельно для каждого раздела. Начните с шага 1.</p></main></body></html>
'''
open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(hub)
open(os.path.join(R, '.nojekyll'), 'w').close()
print('built', len(PAGES), 'pages + index')
