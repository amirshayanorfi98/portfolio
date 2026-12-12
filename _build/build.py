#!/usr/bin/env python3
"""Build amirshayanorfi.com — The Screening Room — from films.json.

Usage: python3 build.py <out_dir>
Writes index.html, films/<slug>/index.html, showreel/index.html, 404.html,
sitemap.xml, robots.txt and assets/site.css|site.js into <out_dir>.
Media (v*.mp4, posters, stills, previews, portrait) sit in the same site root.

The contact address is never stored in this script: it is read from the
CONTACT_EMAIL environment variable. Without it, the Email link is a marked
placeholder that the owner fills in.
"""
import hashlib, html, json, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out')
SITE = 'https://www.amirshayanorfi.com'
FILMS = json.load(open(os.path.join(HERE, 'films.json'), encoding='utf-8'))
N = len(FILMS)
WORDS = {10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen', 20: 'twenty'}
CONTACT = os.environ.get('CONTACT_EMAIL', '').strip()
E = lambda s: html.escape(s, quote=True)

css = open(os.path.join(HERE, 'src', 'site.css'), encoding='utf-8').read()
js = open(os.path.join(HERE, 'src', 'site.js'), encoding='utf-8').read()
VER = hashlib.sha1((css + js).encode()).hexdigest()[:8]

ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23000'/%3E"
        "%3Cpath d='M10 27V14a6 6 0 0 1 12 0v13' fill='none' stroke='%23ECECE8' stroke-width='2'/%3E%3C/svg%3E")
PLAY = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0l10 6-10 6z"/></svg>'
BACK = '<svg viewBox="0 0 14 10" aria-hidden="true"><path d="M5 1L1 5l4 4M1 5h12" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
I_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5l9 5.5-9 5.5z"/></svg>'
I_SOUND = ('<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3.5v11L5 10H2z"/><path d="M11 5.2a4 4 0 0 1 0 5.6M12.8 3.5a6.5 6.5 0 0 1 0 9" '
           'fill="none" stroke="currentColor" stroke-width="1.2"/></svg>')
I_FS = ('<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" '
        'stroke-width="1.3"/></svg>')
SPEC = ('<script type="speculationrules">{"prerender":[{"where":{"or":[{"href_matches":"/films/*"},{"href_matches":"/showreel/"},'
        '{"href_matches":"/"}]},"eagerness":"moderate"}]}</script>')


def tc(t):
    m, s = t.split(':'); return f'{int(m)}:{s}'


def iso(t):
    m, s = map(int, t.split(':')); return f'PT{m}M{s}S' if m else f'PT{s}S'


def cap(s):
    return s[:1].upper() + s[1:]


def credits(f):
    main, _, year = f['credit'].rpartition(' — ')
    return [cap(x.strip()) for x in main.split(' · ') if x.strip()], year.strip()


def suited(f):
    return [cap(x.strip()) for x in f['hire'].split(' · ') if x.strip()]


def email_item():
    # The address is never written by this script: /contact.json (owned by the site owner) fills it in at runtime.
    if CONTACT:
        return f'<li><a href="mailto:{E(CONTACT)}"><span class="l">Email</span><span class="d">Commissions and projects</span></a></li>'
    return '<li data-contact hidden><a href="#contact"><span class="l">Email</span><span class="d">Commissions and projects</span></a></li>'


def head(title, desc, path, og_image, og_type='website', extra=''):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{SITE}{path}">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Amirshayan Orfi">
<meta property="og:url" content="{SITE}{path}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{SITE}/{og_image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{ICON}">
<link rel="preload" href="/assets/fonts/cormorant-garamond-latin-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/archivo-latin-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v={VER}">
{SPEC}
{extra}</head>
'''


def foot():
    return f'''<footer class="foot"><span>Amirshayan Orfi</span><span>Moving image, London, © 2026</span></footer>
<script src="/assets/site.js?v={VER}" defer></script>
</body>
</html>
'''


def scene(i, f):
    n = f'{i + 1:02d}'; s = f['slug']; t = E(f['title'])
    tags = ''.join(f'<li>{E(x)}</li>' for x in f['tags'])
    return f'''  <article class="scene" id="{s}" data-n="{n}" aria-labelledby="h-{s}">
    <div class="screen" style="view-transition-name:screen-{s}">
      <img src="/{f['poster']}" alt="" width="720" height="1280" loading="lazy" decoding="async">
      <video muted loop playsinline preload="none" data-src="/{f['loop']}" aria-hidden="true" tabindex="-1"></video>
      <a href="/films/{s}/" tabindex="-1" aria-hidden="true"></a>
    </div>
    <div class="scene-text">
      <h3 id="h-{s}"><a href="/films/{s}/" style="view-transition-name:title-{s}">{t}</a></h3>
      <p class="logline">{E(f['logline'])}</p>
    </div>
    <div class="scene-side">
      <p class="no num" aria-hidden="true">{n}<span>/{N:02d}</span></p>
      <dl class="facts"><dt>Runtime</dt><dd class="num">{tc(f['time'])}</dd><dt>Look</dt><dd><ul class="tags">{tags}</ul></dd></dl>
      <a class="btn primary" href="/films/{s}/">{PLAY}Watch with sound<span class="vh"> — {t}</span></a>
    </div>
  </article>'''


def home():
    scenes = []
    for i, f in enumerate(FILMS):
        scenes.append(scene(i, f))
        if f['slug'] == 'the-roof-of-the-world':
            scenes.append('  <figure class="intertitle"><blockquote><p>He always knew the sky would fall.</p></blockquote>'
                          '<figcaption>The Roof of the World, 1:02</figcaption></figure>')
    rows = ''.join(f'      <li><a href="/films/{f["slug"]}/" data-poster="/{f["poster"]}"><span class="i-no num">{i + 1:02d}</span>'
                   f'<span class="i-title">{E(f["title"])}</span><span class="i-time num">{tc(f["time"])}</span></a></li>\n'
                   for i, f in enumerate(FILMS))
    person = {"@context": "https://schema.org", "@type": "Person", "name": "Amirshayan Orfi", "url": SITE + "/",
              "jobTitle": "AI Artist, Video Creator, Motion Designer",
              "address": {"@type": "PostalAddress", "addressLocality": "London", "addressCountry": "GB"},
              "sameAs": ["https://www.linkedin.com/in/amirshayanorfi", "https://vimeo.com/amirshayanorfi", "https://www.instagram.com/amirshayanorfi/"]}
    ld = f'<script type="application/ld+json">{json.dumps(person, ensure_ascii=False)}</script>\n'
    return head('Amirshayan Orfi — AI Artist · Video Creator · Motion Designer',
                'Amirshayan Orfi builds cinematic worlds with AI — directed, graded and cut by hand. AI artist, video creator, motion designer.',
                '/', FILMS[0]['poster'], extra=ld) + f'''<body>
<a class="skip" href="#reel">Skip to the films</a>
<canvas id="ambient" width="24" height="42" aria-hidden="true"></canvas>
<header class="bar">
  <a class="mark" href="/">Amirshayan Orfi</a>
  <nav aria-label="Main"><ul><li><a href="#reel">Films</a></li><li><a href="#credits">About</a></li><li><a href="#contact">Contact</a></li></ul></nav>
  <p class="counter num" aria-hidden="true"><b>01</b> / {N:02d}</p>
</header>
<main>
  <section class="hero" aria-label="Introduction">
    <h1><span class="w w1">Amirshayan</span> <span class="w w2">Orfi</span></h1>
    <div class="screen" style="view-transition-name:screen-showreel">
      <img src="/showreel_poster.jpg" alt="" width="720" height="1280" fetchpriority="high">
      <video muted loop playsinline preload="none" data-src="/previews/showreel.mp4" aria-hidden="true" tabindex="-1"></video>
    </div>
    <div class="hero-foot">
      <p class="role">AI artist, video creator and motion designer.</p>
      <p class="tag">Worlds built frame by frame.</p>
      <p class="actions"><a class="btn primary" href="/showreel/">{PLAY}Play the showreel <span class="t num">1:00</span></a><a class="btn" href="#contact">Start a project</a></p>
    </div>
  </section>

  <section class="intertitle" aria-label="Statement"><p>I build cinematic worlds with machines — generated frame by frame, then directed, graded and cut by hand.</p></section>

  <section class="reel" id="reel" aria-labelledby="reel-h">
  <h2 class="vh" id="reel-h">Films</h2>
{chr(10).join(scenes)}
  </section>

  <section class="index" id="index" aria-labelledby="index-h">
    <h2 id="index-h">All films</h2>
    <ol>
{rows}    </ol>
    <div class="peek" aria-hidden="true"><img alt=""></div>
  </section>

  <section class="credits" id="credits" aria-labelledby="credits-h">
    <h2 id="credits-h">Directing machines, frame by frame.</h2>
    <figure>
      <div class="arch"><img src="/portrait.jpg" alt="Amirshayan Orfi, self-portrait" width="1088" height="1344" loading="lazy" decoding="async"></div>
      <figcaption>Self-portrait, 2026</figcaption>
    </figure>
    <p class="bio">I'm Amirshayan Orfi — a generative AI artist and video specialist based in London. I direct generative models the way a filmmaker directs a crew: deliberate lighting, composition, camera movement and pacing, so every sequence reads as authored cinema rather than model output. A background in architecture — BSc Architecture, MA Interior Design, and an RICS-accredited MSc — trained the eye that now builds these worlds.</p>
    <dl class="roll">
      <div><dt>Based in</dt><dd>London, United Kingdom</dd></div>
      <div><dt>Status</dt><dd>Available — freelance &amp; full-time roles</dd></div>
      <div><dt>Right to work</dt><dd>Full UK authorisation</dd></div>
      <div><dt>Languages</dt><dd>English, Persian</dd></div>
    </dl>
    <dl class="roll figures">
      <div><dt>Self-authored cinematic films</dt><dd class="big num">{N}</dd></div>
      <div><dt>LinkedIn connections</dt><dd class="big num">10,000+</dd></div>
      <div><dt>Weekly impressions</dt><dd class="big num">1,600+</dd></div>
      <div><dt>Stock footage licensed on Adobe Stock</dt><dd class="big">4K</dd></div>
    </dl>
    <div class="method">
      <p class="lead">The method: a proprietary pipeline built and refined over two years, every frame art-directed, every sequence hand-finished. The tools change constantly; the craft doesn't.</p>
      <ol class="steps">
        <li><span class="n num">01</span><h3>Worldbuilding</h3><p>Concept<br>Art direction<br>World consistency</p></li>
        <li><span class="n num">02</span><h3>Direction</h3><p>Lighting<br>Lensing<br>Continuity</p></li>
        <li><span class="n num">03</span><h3>Motion</h3><p>Camera movement<br>Pacing<br>Frame-level control</p></li>
        <li><span class="n num">04</span><h3>Edit</h3><p>Colour grade<br>Sound design<br>Final finish</p></li>
      </ol>
    </div>
    <p class="statement">The tools are new. The instinct — light, rhythm, story — is not.</p>
  </section>

  <section class="contact" id="contact" aria-labelledby="contact-h">
    <div>
      <h2 id="contact-h">Have a world in mind?</h2>
      <p class="sub">Cinematic AI films for music, brands and campaigns — mood pieces, music visuals, title sequences, brand atmosphere. Directed, graded and scored, not just generated. Every look in these {WORDS.get(N, str(N))} films is available to commission. Based in London with full UK right to work — commissions open.</p>
    </div>
    <ul class="links">
      {email_item()}
      <li><a href="https://www.linkedin.com/in/amirshayanorfi" target="_blank" rel="noopener noreferrer"><span class="l">LinkedIn</span><span class="d">in/amirshayanorfi</span></a></li>
      <li><a href="https://vimeo.com/amirshayanorfi" target="_blank" rel="noopener noreferrer"><span class="l">Vimeo</span><span class="d">vimeo.com/amirshayanorfi</span></a></li>
      <li><a href="https://www.instagram.com/amirshayanorfi/" target="_blank" rel="noopener noreferrer"><span class="l">Instagram</span><span class="d">@amirshayanorfi</span></a></li>
    </ul>
  </section>
</main>
''' + foot()


def screening(f, i=None):
    """Screening page for a film (i = its index) or for the showreel (i = None)."""
    s = f['slug']; t = E(f['title']); is_film = i is not None
    path = f'/films/{s}/' if is_film else '/showreel/'
    back = f'/#{s}' if is_film else '/'
    counter = f'<p class="counter num" aria-hidden="true"><b>{i + 1:02d}</b> / {N:02d}</p>' if is_film else '<p class="counter"></p>'
    rows = [f'<dt>Runtime</dt><dd class="num">{tc(f["time"])}</dd>']
    if is_film:
        items, year = credits(f)
        if year:
            rows.append(f'<dt>Year</dt><dd class="num">{E(year)}</dd>')
        rows.append('<dt>Credits</dt><dd><ul>' + ''.join(f'<li>{E(x)}</li>' for x in items) + '</ul></dd>')
        rows.append('<dt>Look</dt><dd><ul class="tags">' + ''.join(f'<li>{E(x)}</li>' for x in f['tags']) + '</ul></dd>')
        rows.append('<dt>Suited to</dt><dd><ul>' + ''.join(f'<li>{E(x)}</li>' for x in suited(f)) + '</ul></dd>')
        actions = '<a class="btn primary" href="/#contact">Commission this look</a><a class="btn" href="/#reel">All films</a>'
        no = f'<p class="no num">Film {i + 1:02d} of {N:02d}</p>'
    else:
        rows.append(f'<dt>Credits</dt><dd><ul><li>{E(f["credit"])}</li></ul></dd>')
        actions = '<a class="btn primary" href="/#reel">Watch the films</a><a class="btn" href="/#contact">Start a project</a>'
        no = '<p class="no">Showreel</p>'
    frames = more = ld = lightbox = ''
    if is_film:
        lis = ''.join(f'<li><button type="button" aria-label="Open frame {k + 1} of {len(f["stills"])}"><img src="/{st}" alt="Frame {k + 1} from {t}" '
                      f'width="1080" height="1920" loading="lazy" decoding="async"></button></li>' for k, st in enumerate(f['stills']))
        frames = f'''  <section class="frames" aria-labelledby="fr-h">
    <h2 id="fr-h">Frames</h2>
    <ul>{lis}</ul>
  </section>
'''
        p, q = FILMS[(i - 1) % N], FILMS[(i + 1) % N]
        adj = lambda g, k: (f'<a href="/films/{g["slug"]}/"><img src="/{g["poster"]}" alt="" width="720" height="1280" loading="lazy">'
                            f'<span><span class="k">{k}</span><span class="t">{E(g["title"])}</span></span></a>')
        more = f'''  <nav class="more" aria-labelledby="more-h">
    <h2 id="more-h">More films</h2>
    <div class="adjacent">{adj(p, 'Previous film')}{adj(q, 'Next film')}</div>
  </nav>
'''
        vo = {"@context": "https://schema.org", "@type": "VideoObject", "name": f['title'], "description": f['logline'],
              "thumbnailUrl": [f"{SITE}/{f['poster']}"], "uploadDate": f['uploaded'], "duration": iso(f['time']),
              "contentUrl": f"{SITE}/{f['src']}", "url": SITE + path,
              "creator": {"@type": "Person", "name": "Amirshayan Orfi", "url": SITE + "/"}}
        ld = f'<script type="application/ld+json">{json.dumps(vo, ensure_ascii=False)}</script>\n'
        lightbox = '''<dialog class="lightbox" aria-label="Frame viewer">
  <div class="lb-inner"><button class="btn lb-prev" type="button">Previous</button><img alt=""><button class="btn lb-next" type="button">Next</button></div>
  <p class="lb-k num"></p>
  <button class="btn lb-close" type="button">Close</button>
</dialog>
'''
    title = f'{f["title"]} — a film by Amirshayan Orfi' if is_film else 'Showreel — Amirshayan Orfi'
    return head(title, f['logline'], path, f['poster'], 'video.other', ld) + f'''<body class="page-film">
<a class="skip" href="#player">Skip to the film</a>
<canvas id="ambient" width="24" height="42" aria-hidden="true"></canvas>
<header class="bar">
  <a class="back" href="{back}">{BACK}All films</a>
  <a class="mark" href="/">Amirshayan Orfi</a>
  {counter}
</header>
<main>
  <section class="screening" aria-labelledby="t">
    <div class="screen player" id="player" style="view-transition-name:screen-{s}">
      <img src="/{f['poster']}" alt="" width="720" height="1280" fetchpriority="high">
      <video playsinline preload="metadata" poster="/{f['poster']}" src="/{f['src']}"></video>
      <button class="btn big" type="button">{PLAY}Play with sound <span class="t num">{tc(f['time'])}</span></button>
      <div class="controls">
        <button class="tgl" type="button" aria-label="Play">{I_PLAY}</button>
        <span class="time num"><span class="cur">0:00</span> / <span class="dur">{tc(f['time'])}</span></span>
        <input class="seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek">
        <button class="mute" type="button" aria-label="Mute">{I_SOUND}</button>
        <button class="fs" type="button" aria-label="Full screen">{I_FS}</button>
      </div>
    </div>
    <div class="card">
      {no}
      <h1 id="t" style="view-transition-name:title-{s}">{t}</h1>
      <p class="logline">{E(f['logline'])}</p>
      <dl class="facts">{''.join(rows)}</dl>
      <p class="actions">{actions}</p>
    </div>
  </section>
{frames}{more}</main>
{lightbox}''' + foot()


def notfound():
    return head('Not found — Amirshayan Orfi', 'This page does not exist.', '/404', FILMS[0]['poster']) + '''<body>
<main class="missing">
  <h1>This reel is missing.</h1>
  <p><a class="btn primary" href="/">Back to the films</a></p>
</main>
</body>
</html>
'''


def write(rel, text):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8', newline='\n').write(text)


write('index.html', home())
for i, f in enumerate(FILMS):
    write(f'films/{f["slug"]}/index.html', screening(f, i))
REEL = {"slug": "showreel", "title": "Showreel", "time": "01:00", "src": "showreel.mp4", "poster": "showreel_poster.jpg",
        "logline": "Thirteen films, one cut.", "credit": "Original score"}
write('showreel/index.html', screening(REEL))
write('404.html', notfound())
write('assets/site.css', css)
write('assets/site.js', js)
os.makedirs(os.path.join(OUT, 'assets', 'fonts'), exist_ok=True)
for fn in os.listdir(os.path.join(HERE, 'src', 'fonts')):
    shutil.copy2(os.path.join(HERE, 'src', 'fonts', fn), os.path.join(OUT, 'assets', 'fonts', fn))
urls = ['/', '/showreel/'] + [f'/films/{f["slug"]}/' for f in FILMS]
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + ''.join(f'  <url><loc>{SITE}{u}</loc></url>\n' for u in urls) + '</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
print(f'built {N} films into {OUT} (assets v{VER}); contact email {"set" if CONTACT else "placeholder"}')
