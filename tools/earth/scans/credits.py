"""Generate the globe's small location index and the standalone source page.

Run with --check to verify committed output. --images can additionally check
original JPEGs in the working capture directory (originals/ and london/).
"""

import argparse
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[3]
SOURCES = Path(__file__).with_name('sources.json')
LOCATIONS = ROOT / 'src/data/splatLocations.json'
CREDITS = ROOT / 'public/earth/scans/credits.html'


def city_label(city):
    return {'new-york': 'New York City', 'sao-paulo': 'São Paulo'}.get(
        city, city.replace('-', ' ').title())


def validate(key, source, images):
    city = source['city']
    for slug in (key, city):
        if not re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*', slug):
            raise ValueError(f'Invalid link anchor {slug}')
    if not -90 <= source['lat'] <= 90 or not -180 <= source['lng'] <= 180:
        raise ValueError(f'Invalid coordinates for {key}')
    for field in ('name', 'author', 'license'):
        if not source[field].strip():
            raise ValueError(f'Missing {field} for {key}')
    if not re.fullmatch(r'(?:(?:Uploaded|Published) )?(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) )?20[0-9]{2}', source['sourceDate']):
        raise ValueError(f'Invalid source date for {key}')
    for field in ('source', 'licenseUrl', 'reference'):
        if field in source and not source[field].startswith('https://'):
            raise ValueError(f'Invalid link for {key}: {field}')
    if not re.fullmatch('[a-f0-9]{64}', source['sha256']):
        raise ValueError(f'Invalid source digest for {key}')
    if key == f'{city}-vista':
        path = ROOT / source['file']
        if path != ROOT / f'public/cities/flyovers/{city}-desktop.webp':
            raise ValueError(f'Unexpected image for {key}')
    elif 'file' in source:
        raise ValueError(f'Only a city vista has a repository source file ({key})')
    elif images:
        folder = 'london' if city == 'london' and key != city else 'originals'
        path = images / folder / f'{key}.jpg'
    else:
        return
    if sha256(path.read_bytes()).hexdigest() != source['sha256']:
        raise ValueError(f'Changed source photograph for {key}')


PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Landmark photography · Flow Earth</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#081916;color:#fbf8ed;font:1rem/1.55 system-ui,sans-serif}
main{max-width:48rem;margin:auto;padding:clamp(1.2rem,5vw,3.5rem) 1.2rem 6rem}
a{color:#d9e8af;text-underline-offset:.22em}
a:hover{color:#fff}
a:focus-visible,summary:focus-visible{outline:3px solid #e9cd97;outline-offset:3px}
h1,h2,h3{font:400 1.6rem/1.12 Georgia,serif;letter-spacing:-.035em;margin:0}
h1{font-size:clamp(2.5rem,7vw,4.2rem);margin:.5em 0 .3em}
h2{font-size:2rem;margin:2.2rem 0 1rem}
p{color:#c8d6cd;margin:.65rem 0}
details{margin:1.5rem 0;border-block:1px solid #375248}
summary{cursor:pointer;line-height:3.25rem;color:#d9e8af}
nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(10rem,100%),1fr));padding-bottom:.7rem}
nav a,.links a{display:flex;align-items:center;min-height:44px}
section,article{scroll-margin-top:1rem}
article{padding:1.15rem 0 .65rem;border-top:1px solid #375248;overflow-wrap:anywhere}
article:target{margin-inline:-.75rem;padding-inline:.75rem;background:#14332a;border-color:#d9e8af}
small{color:#d9e8af;display:block;margin-bottom:.5rem;font-weight:650;font-size:.77rem;text-transform:uppercase;letter-spacing:.12em}
.links{display:flex;flex-wrap:wrap;column-gap:1.25rem;font-size:.94rem}
</style>
</head>
<body><main id="top">
<a href="/earth/credits.html">← Flow Earth sources</a>
<h1>Landmark photography</h1>
<p>Each view below starts with one photograph. Flow uses
<a href="https://github.com/DepthAnything/Depth-Anything-V2">Depth Anything V2 Small</a>
to estimate which surfaces are closer to the camera. We sample the colours and estimated
depths to create and compress a 3D scene of soft points called Gaussian splats.</p>
<p>The view can move a short distance around the original angle. Details behind buildings
are missing, depth may be inaccurate and the photographs can predate recent changes.
The location marks the subject, which may be some distance from the photographer.</p>
<p>Previews are cropped, reduced WebP copies of the photographs. Dates come from the linked
source records. We show the year alone where the month is unclear. Upload and publication
dates are labelled separately when the capture date is uncertain.</p>
<p>Adaptations of CC BY and CC BY-SA photographs retain the linked licence,
including ShareAlike where specified. Public domain and CC0 labels refer to the source photographs.</p>
<p>London’s <a href="/earth/credits.html#artillery">Artillery Passage</a> uses David Fletcher’s
separate scan made from many photographs.</p>
"""


def entry(key, source):
    label = city_label(source['city'])
    reference = source.get('reference')
    where = f'<a href="{escape(reference)}">Location reference</a>' if reference else ''
    note = ''
    if key == 'kuala-lumpur-vista':
        note = ('<p>The <a href="https://pixabay.com/photos/kuala-lumpur-petronas-twin-towers-1820944/">original publication</a> '
                'predates the date on Commons. The photograph was released under CC0 as recorded on Commons.</p>')
    if key == 'ho-chi-minh-city':
        note = '<p>The file description and digitisation dates disagree. The upload date is the Commons file history date.</p>'
    return f"""<article id="{key}">
<small>{escape(label)}</small><h3>{escape(source['name'])}</h3>
<p>{escape(source['author'])} · {escape(source['sourceDate'])}</p>{note}
<div class="links"><a href="{escape(source['source'])}">Source photograph</a>
<a href="{escape(source['licenseUrl'])}">{escape(source['license'])}</a>{where}</div>
</article>"""


def page(sources):
    cities = sorted({s['city'] for s in sources.values()}, key=city_label)
    html = [PAGE, '<details><summary>Browse by city</summary><nav aria-label="Cities">']
    for city in cities:
        html.append(f'<a href="#group-{city}">{escape(city_label(city))}</a>')
    html.append('</nav></details>')
    for city in cities:
        html.append(f'<section id="group-{city}"><h2>{escape(city_label(city))}</h2>')
        for key, source in sources.items():
            if source['city'] == city:
                html.append(entry(key, source))
        html.append('</section>')
    html.append('<p><a href="#top">Back to top ↑</a></p></main></body></html>')
    return '\n'.join(html)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--images', type=Path)
    args = parser.parse_args()
    sources = json.loads(SOURCES.read_text(encoding='utf-8'))
    locations = {}
    for key, source in sources.items():
        validate(key, source, args.images)
        locations[key] = {name: source[name] for name in ('lat', 'lng', 'city', 'name', 'sourceDate', 'author')}
    index = json.dumps(locations, separators=(',', ':'), ensure_ascii=False)
    for path, text in ((LOCATIONS, index), (CREDITS, page(sources))):
        if args.check:
            if path.read_text(encoding='utf-8') != text + '\n':
                raise ValueError(f'Outdated {path}. Regenerate with tools/earth/scans/credits.py')
        else:
            path.write_bytes((text + '\n').encode('utf-8'))
    print(f'{len(locations)} landmark views · {len(index.encode("utf-8"))} bytes of location data')


if __name__ == '__main__':
    main()
