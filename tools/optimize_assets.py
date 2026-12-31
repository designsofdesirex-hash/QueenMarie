"""Build the gallery library and fill in missing responsive WebP sizes.

Requires Pillow. Existing width-labelled WebPs are supplied originals.
"""
import argparse
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import quote

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'


def pixels(path):
    with Image.open(path) as image:
        return image.size, image.mode, hashlib.sha256(image.tobytes()).digest()


def rebuild_selection(missing_only=False):
    from urllib.parse import unquote
    entries = json.loads((ROOT / 'tools' / 'photo_selection.json').read_text(encoding='utf-8'))
    for entry in entries:
        source = (ROOT / unquote(entry['src'])).resolve()
        if not source.is_relative_to(ASSETS.resolve()) or 'To be deleted' in source.parts:
            raise ValueError('Invalid photo source')
        with Image.open(source) as image:
            for key, size in [('preview', (640, 800)), ('mobile', (1440, 1440)), ('display', (1920, 1920))]:
                target = (ROOT / unquote(entry[key])).resolve()
                if target == source:
                    continue
                if not target.is_relative_to(ASSETS.resolve()) or 'To be deleted' in target.parts:
                    raise ValueError('Invalid output path')
                width = re.search(r'-(\d+)w\.webp$', target.name)
                if (missing_only or width) and target.is_file():
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                resized = image.copy()
                if width:
                    size = (int(width.group(1)), image.height)
                resized.thumbnail(size, Image.Resampling.LANCZOS)
                resized.save(target, 'WEBP', quality=92, method=6)
    (ROOT / 'media.js').write_text(
        'const photoLibrary = ' + json.dumps(entries, ensure_ascii=True, indent=2) + ';\n',
        encoding='utf-8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--jpegtran', type=Path)
    parser.add_argument('--missing-only', action='store_true', help='Keep existing curated derivatives')
    args = parser.parse_args()
    if (ROOT / 'tools' / 'photo_selection.json').exists():
        rebuild_selection(args.missing_only)
        return
    previews, displays, mobiles = ASSETS / 'previews', ASSETS / 'display', ASSETS / 'mobile'
    previews.mkdir(exist_ok=True)
    displays.mkdir(exist_ok=True)
    mobiles.mkdir(exist_ok=True)

    def order(path):
        date = re.search(r'_(\d{4}-\d\d-\d\d)', path.name).group(1)
        return -int(date.replace('-', '')), path.name

    entries = []
    for number, path in enumerate(sorted(ASSETS.glob('*.jpg'), key=order), 1):
        if args.jpegtran:
            with tempfile.TemporaryDirectory(dir=ASSETS) as temp:
                candidate = Path(temp) / 'candidate.jpg'
                subprocess.run([str(args.jpegtran.resolve()), '-copy', 'all', '-optimize',
                                '-progressive', '-outfile', str(candidate), str(path)], check=True)
                if candidate.stat().st_size < path.stat().st_size and pixels(candidate) == pixels(path):
                    candidate.replace(path)

        src = 'assets/' + quote(path.name)
        display = src
        mobile = None
        preview = previews / f'photo-{number:03}.webp'
        with Image.open(path) as image:
            profile = image.info.get('icc_profile')
            options = {'icc_profile': profile} if profile else {}
            small = image.copy()
            small.thumbnail((1440, 1440), Image.Resampling.LANCZOS)
            mobile_file = mobiles / f'photo-{number:03}.webp'
            small.save(mobile_file, 'WEBP', quality=90, method=4, **options)
            if mobile_file.stat().st_size < path.stat().st_size:
                mobile = 'assets/mobile/' + mobile_file.name
            else:
                mobile_file.unlink()
            large = image.copy()
            large.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
            target = displays / f'photo-{number:03}.webp'
            large.save(target, 'WEBP', quality=92, method=4, **options)
            if target.stat().st_size < path.stat().st_size:
                display = 'assets/display/' + target.name
            else:
                target.unlink()
            image.thumbnail((640, 800), Image.Resampling.LANCZOS)
            image.save(preview, 'WEBP', quality=90, method=4, **options)

        title = re.split(r'_\d{4}-\d\d-\d\d', path.name)[0]
        entry = {'src': src, 'preview': 'assets/previews/' + preview.name, 'display': display}
        if mobile:
            entry['mobile'] = mobile
        entry['alt'] = title
        entries.append(entry)

    (ROOT / 'media.js').write_text(
        'const photoLibrary = ' + json.dumps(entries, ensure_ascii=True, indent=2) + ';\n',
        encoding='utf-8')


if __name__ == '__main__':
    main()
