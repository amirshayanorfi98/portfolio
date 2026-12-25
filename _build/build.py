#!/usr/bin/env python3
"""Build amirshayanorfi.com ("The site is a door") from films.json and src/.

    python3 _build/build.py            writes into the site root (the folder above this one)
    python3 _build/build.py <out_dir>  writes somewhere else

Writes index.html, films/<slug>/index.html, showreel/index.html, 404.html, sitemap.xml, robots.txt and the
styles and scripts. Pictures and films (a/, d/, f/, previews/, v*.mp4, posters, assets/stills/) are not built here.

The email address is never stored in this script: the page reads /contact.json, which the owner keeps.
/assets/site.css, /assets/site.js and /assets/fonts/ belong to the private page only. Leave them as they are.
"""
import hashlib, html, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(HERE)
SITE = 'https://www.amirshayanorfi.com'
esc = lambda s: html.escape(s, quote=True)
F = json.load(open(os.path.join(HERE, 'films.json'), encoding='utf-8'))
N = len(F)
SRC = {n: open(os.path.join(HERE, 'src', n), encoding='utf-8').read() for n in ('site.css', 'worlds.js', 'dive.js', 'sound.js', 'site.js')}
V = hashlib.sha1(''.join(SRC.values()).encode()).hexdigest()[:8]
WORDS = {17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty', 21: 'Twenty-one', 22: 'Twenty-two', 23: 'Twenty-three', 24: 'Twenty-four', 25: 'Twenty-five'}
COUNT = WORDS.get(N, str(N))

cap = lambda s: s[:1].upper() + s[1:]
PROPER = {w.lower(): w for w in ('AI', 'Persian', 'Hasidic', 'Chladni')}
low = lambda s: ' '.join(PROPER.get(w.lower(), w.lower()) for w in s.split(' '))
mm = lambda t: str(int(t.split(':')[0])) + ':' + t.split(':')[1]


def iso(t):
    m, s = map(int, t.split(':')); return f'PT{m}M{s}S' if m else f'PT{s}S'


def credit(f):
    """'Directed · edit & grade · music: X — 2026' becomes sentences that read like a credit line."""
    main, _, year = f['credit'].rpartition(' — ')
    return '. '.join(cap(x.strip()) for x in main.replace(' & ', ' and ').split(' · ') if x.strip()), year.strip()


for f in F:
    f['href'] = f'/films/{f["slug"]}/'
    f['line'], f['year'] = credit(f)
    f['credits'] = f['line'] + '. ' + f['year'] if f['year'] else f['line']
BY = {f['slug']: f for f in F}
REEL = dict(title='Showreel', slug='showreel', fa='', time='01:21', src='showreel.mp4', poster='showreel_poster.jpg', logline='Eighty-one seconds from the films, cut to the beat.',
            line='Original score', year='2026', credits='', loop='previews/showreel.mp4', href='/showreel/', hatch=[51, 34, 44], uploaded='2026-12-14')
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2314171a'/%3E"
        "%3Crect x='12' y='11' width='8' height='8' fill='%23fff1d6'/%3E%3C/svg%3E")


def head(title, desc, path, image, kind='website', extra='', cls='', card='summary_large_image'):
    return f'''<!doctype html>
<html lang="en"{f' class="{cls}"' if cls else ''} data-tone="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{SITE}{path}">
<meta name="theme-color" content="#0c0d0e">
<meta property="og:type" content="{kind}">
<meta property="og:site_name" content="Amirshayan Orfi">
<meta property="og:url" content="{SITE}{path}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{SITE}/{image}">
<meta name="twitter:card" content="{card}">
<link rel="icon" href="{ICON}">
<link rel="preload" href="/f/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css?v={V}">
{extra}</head>
'''


def door(f, k, reel=False, label=''):
    cx, cy, s = f.get('hatch', (50, 40, 46)); hs = s * .5625; l = cx - s / 2; t = cy - hs / 2; px = l / (100 - s) * 100; py = t / (100 - hs) * 100
    st = f'--s:{s}%;--l:{l:.2f}%;--t:{t:.2f}%;--px:{px:.2f}%;--py:{py:.2f}%;--bx:{(k * 37) % 100}%'
    live = '' if label else f'<video data-src="{f["loop"]}" muted loop playsinline preload="none"></video>'
    data = '' if label else f' data-film="{f["slug"]}"'
    name = f'<b>{esc(f["title"])}</b><i>{label or mm(f["time"])}</i>'
    return (f'<li{" class=\"reel\"" if reel else ""}><a class="door"{data} href="{f["href"]}"><span class="bay" style="{st}"><span class="in"><img src="/d/{f["slug"]}.webp" alt="" width="480" height="848" loading="lazy" decoding="async">{live}</span>'
            f'<span class="leaf"><span class="wood"></span><span class="sill"></span><span class="hinge"></span><span class="hinge"></span></span></span><span class="cap">{name}</span></a></li>')


# ---------- the home page ----------
def world(i, id_, hold, go, tone, body, cls='', wash='', bg='', extra=0, shade=''):
    st = f'--h:{hold};--g:{go + extra}' + (f';--wash:{wash}' if wash else '') + (f';--shade:{shade}' if shade else '')
    pic = f'<picture class="plate"><source media="(max-aspect-ratio:86/100)" srcset="a/{bg}_t.webp"><img src="a/{bg}_w.webp" alt="" loading="{"eager" if i == 0 else "lazy"}"></picture>' if bg else ''
    return f'<section class="w" id="{id_}" data-hold="{hold}" data-go="{go}" data-tone="{tone}" style="{st}">{pic}<div class="copy{cls}">{body}</div></section>'


def film_world(i, slug, tone='dark', **kw):
    f = BY[slug]; hint = {3: 'Touch the water.', 4: 'Rub the rust.', 5: 'Play the strings.'}.get(i, '')
    tip = f'<span class="tip">{hint}</span>' if hint else ''
    body = (f'<p class="fa t" lang="fa" aria-hidden="true">{f["fa"]}</p><h2>{esc(f["title"])}</h2><p>{esc(f["short"])}</p><div class="row"><a class="btn" data-film="{slug}" href="{f["href"]}">Watch the film '
            f'<span>{mm(f["time"])}</span></a>{tip}</div>')
    return world(i, slug, .34, .6, tone, body, **kw)


WORLDS = [
    world(0, 'night', .18, .9, 'dark', '<h1><span class="vh">Amirshayan Orfi, AI artist and film director. </span>Who is it?</h1><p>Worlds built frame by frame by Amirshayan Orfi, AI artist, video creator and motion designer in London.</p>'
          '<div class="row"><button class="btn" data-go="the-hatch" data-knock="2">It’s me. Let me in.</button><a class="btn quiet" data-film="showreel" href="/showreel/">Showreel, 1:21</a></div>', bg='night'),
    world(1, 'the-hatch', .32, .55, 'dark', '<p class="fa" lang="fa">هنوز وقتش نشده.<br>اول یه نگاهی بنداز.</p><p>Not yet. Have a look around first.</p><div class="row"><button class="btn" data-go="the-eye">Look around</button></div>', ' say', bg='hatch'),
    world(2, 'the-eye', .32, .62, 'dark', '<p style="font-size:clamp(20px,1.75vw,27px);line-height:1.32;max-width:27ch;margin:0">I build cinematic worlds with machines: generated frame by frame, then directed, graded and cut by hand.</p>', bg='eye'),
    film_world(3, 'the-password', bg='password'), film_world(4, 'the-rust', cls=' r', bg='rust'), film_world(5, 'the-sound-box', cls=' ink', wash='#b98440f2', bg='guitar'),
    film_world(6, 'glad-tidings', shade='#120907f5', bg='carpet'), film_world(7, 'the-measure', shade='#100c08fa', bg='coat'), film_world(8, 'what-the-fire-took', 'light', wash='#d6d6daf5', bg='fire'),
    film_world(9, 'the-scribe', 'light', cls=' r up', wash='#cfc0b5fa', bg='scribe'), film_world(10, 'the-mountain-carver', cls=' r', bg='carver', extra=.75)]
STOPS = [('night', 'Who Is It?'), ('the-hatch', 'The hatch'), ('the-eye', 'The eye')] + [(s, BY[s]['title']) for s in ('the-password', 'the-rust', 'the-sound-box', 'glad-tidings', 'the-measure', 'what-the-fire-took', 'the-scribe', 'the-mountain-carver')] + [('films', 'All the films')]
DESC = f'Amirshayan Orfi builds cinematic worlds with AI, directed, graded and cut by hand. {COUNT} short films by an AI artist, video creator and motion designer in London.'
LINKS = '''<li hidden data-mail><a href="#">Email</a></li><li><a href="https://www.linkedin.com/in/amirshayanorfi" rel="noopener">LinkedIn</a></li><li><a href="https://www.instagram.com/amirshayanorfi" rel="noopener">Instagram</a></li><li><a href="https://vimeo.com/amirshayanorfi" rel="noopener">Vimeo</a></li>'''


def home():
    squares = ''.join(f'<li><a href="#{a}"><span>{esc(b)}</span></a></li>' for a, b in STOPS)
    doors = door(REEL, 5, True) + ''.join(door(f, k) for k, f in enumerate(F))
    films = {f['slug']: dict(title=f['title'], fa=f['fa'], src=f['src'], poster=f['poster'], logline=f['logline'], credit=f['credits']) for f in F + [REEL]}
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Person", "@id": SITE + "/#me", "name": "Amirshayan Orfi", "jobTitle": "AI artist, video creator and motion designer", "url": SITE + "/", "image": SITE + "/portrait.jpg",
         "address": {"@type": "PostalAddress", "addressLocality": "London", "addressCountry": "GB"}, "knowsLanguage": ["en", "fa"],
         "sameAs": ["https://www.linkedin.com/in/amirshayanorfi", "https://vimeo.com/amirshayanorfi", "https://www.instagram.com/amirshayanorfi"]},
        {"@type": "WebSite", "url": SITE + "/", "name": "Amirshayan Orfi"}]}
    scripts = ''.join(f'<script src="/{n}?v={V}"></script>' for n in ('worlds.js', 'dive.js', 'sound.js', 'site.js'))
    return head('Amirshayan Orfi: AI artist, video creator, motion designer', DESC, '/', 'a/share.jpg', extra=f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n', cls='flat') + f'''<body data-base="">
<a class="skip" href="#films">Skip to the films</a>
<canvas id="gl" aria-hidden="true"></canvas>
<header class="top"><a class="me" href="#night">Amirshayan Orfi</a><nav aria-label="Main"><a href="#films">Films</a><a class="x" href="#about">About</a><a href="#contact">Contact</a><button class="sound" type="button" aria-pressed="false"><i aria-hidden="true"></i><span>Sound <span class="st">off</span></span></button></nav></header>
<ul class="hatches" aria-label="Worlds">{squares}</ul>
<main>
{chr(10).join(WORLDS)}
<section class="wall" id="films"><header><h2>Every door is a film</h2><p>{COUNT} so far, newest first. Open one.</p></header><ul class="doors">{doors}</ul></section>
<section class="about" id="about"><div class="hatch"><img src="/d/portrait.webp" alt="Self-portrait of Amirshayan Orfi, 2026" width="900" height="900" loading="lazy"></div><div><h2>Directing machines, frame by frame</h2><div class="body"><p>I’m Amirshayan Orfi, a generative AI artist and video specialist based in London. I direct generative models the way a filmmaker directs a crew: deliberate lighting, composition, camera movement and pacing, so every sequence reads as authored cinema rather than model output.</p><p>I work with musicians, brands and campaigns on music visuals, title sequences, mood pieces and brand films. The look of every film on this wall is available to commission.</p></div><dl class="facts"><dt>Based in</dt><dd>London, United Kingdom</dd><dt>Status</dt><dd>Available for freelance and full-time roles</dd><dt>Right to work</dt><dd>Full UK authorisation</dd><dt>Languages</dt><dd>English and Persian</dd></dl><div class="row"><a class="btn" href="#contact">Get in touch</a><a class="btn quiet" href="https://www.linkedin.com/in/amirshayanorfi" rel="noopener">LinkedIn</a></div></div></section>
<section class="last" id="contact"><div class="hold"><div class="shut"><h2>Who is it?</h2><button class="btn" type="button">It’s you.</button></div><div class="come"><h2>Come in.</h2><p>Have a world in mind? I make cinematic AI films for music, brands and campaigns: directed, graded and scored, not just generated.</p></div><ul class="links">{LINKS}</ul><p class="end"><span>© 2026 Amirshayan Orfi</span><span>London</span></p></div></section>
</main>
<dialog id="player" aria-label="Film"><div class="p-info"><p class="fa p-fa" lang="fa"></p><h2 class="p-title"></h2><p class="p-log"></p><p class="p-credit"></p></div><video controls playsinline preload="metadata"></video><div class="p-tools"><button class="p-close" type="button">Close</button><div><button class="p-prev" type="button">Previous</button><button class="p-next" type="button">Next film</button></div></div></dialog>
<script>window.FILMS={json.dumps(films, ensure_ascii=False, separators=(',', ':'))}</script>
{scripts}
</body>
</html>
'''


# ---------- a film's own page ----------
BAR = '<header class="top"><a class="me" href="/">Amirshayan Orfi</a><nav aria-label="Main"><a href="/#films">Films</a><a class="x" href="/#about">About</a><a href="/#contact">Contact</a></nav></header>'
FOOT = '<footer class="foot"><span>© 2026 Amirshayan Orfi</span><a href="/#contact">Contact</a></footer>\n</body>\n</html>\n'


def screening(f, i=None):
    film = i is not None
    rows = [('Runtime', mm(f['time'])), ('Year', f['year'])]
    if film: rows += [('Look', cap(', '.join(low(t) for t in f['tags']))), ('Suited to', cap('; '.join(x.strip() for x in f['hire'].replace(' & ', ' and ').split(' · '))))]
    if f.get('played'): rows += [('Score played on', f['played'])]
    facts = ''.join(f'<dt>{a}</dt><dd>{esc(b)}</dd>' for a, b in rows if b)
    fa = f'<p class="fa p-fa" lang="fa">{f["fa"]}</p>' if f['fa'] else ''
    buttons = '<a class="btn" href="/#contact">Commission this look</a>' if film else '<a class="btn" href="/#contact">Get in touch</a>'
    frames = more = ld = ''
    if film:
        lis = ''.join(f'<li><img src="/{s}" alt="Frame {k + 1} from {esc(f["title"])}" width="1080" height="1920" loading="lazy" decoding="async"></li>' for k, s in enumerate(f['stills']))
        frames = f'<section class="frames"><h2>Frames</h2><ul>{lis}</ul></section>\n'
        more = f'<nav class="next" aria-label="More films"><h2>Next doors</h2><ul class="doors">{door(F[(i - 1) % N], i, label="Previous")}{door(F[(i + 1) % N], i + 3, label="Next")}</ul></nav>\n'
        vo = {"@context": "https://schema.org", "@type": "VideoObject", "name": f['title'], "description": f['logline'], "thumbnailUrl": [f"{SITE}/{f['poster']}"], "uploadDate": f['uploaded'],
              "duration": iso(f['time']), "contentUrl": f"{SITE}/{f['src']}", "url": SITE + f['href'], "creator": {"@type": "Person", "name": "Amirshayan Orfi", "url": SITE + "/"}}
        ld = f'<script type="application/ld+json">{json.dumps(vo, ensure_ascii=False)}</script>\n'
    title = f'{f["title"]}, a film by Amirshayan Orfi' if film else 'Showreel, Amirshayan Orfi'
    return head(title, f['logline'], f['href'], f['poster'], 'video.other', ld) + f'''<body class="room">
<a class="skip" href="#film">Skip to the film</a>
{BAR}
<main>
<section class="show" id="film"><div class="p-info">{fa}<h1 class="p-title">{esc(f["title"])}</h1><p class="p-log">{esc(f["logline"])}</p><p class="p-credit">{esc(f["line"])}.</p><div class="row">{buttons}<a class="btn quiet" href="/#films">All the films</a></div></div><video controls playsinline preload="metadata" poster="/{f["poster"]}" src="/{f["src"]}"></video><dl class="side">{facts}</dl></section>
{frames}{more}</main>
''' + FOOT


def notfound():
    return head('Wrong door, Amirshayan Orfi', 'This page does not exist.', '/404', 'a/share.jpg') + f'''<body class="room lost">
{BAR}
<main><picture><source media="(max-aspect-ratio:86/100)" srcset="/a/hatch_t.webp"><img src="/a/hatch_w.webp" alt=""></picture><div><h1>Wrong door.</h1><p>The page you knocked for isn’t here. The films are.</p><a class="btn" href="/#films">See all the films</a></div></main>
</body>
</html>
'''


def write(rel, text):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as fh: fh.write(text)


write('index.html', home())
for i, f in enumerate(F): write(f'films/{f["slug"]}/index.html', screening(f, i))
write('showreel/index.html', screening(REEL))
write('404.html', notfound())
for n, t in SRC.items(): write(n, t)
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITE}{u}</loc></url>\n' for u in ['/', '/showreel/'] + [f['href'] for f in F]) + '</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
print(f'built {N} films into {OUT} (v{V})')
