"""Refresh the shelf from complete releases/Book-NN folders. Standard Python only."""
import argparse
import json
import os
from pathlib import Path
import shutil
import tempfile
import time
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
FIELDS = 'id title status amazon print numberName heading intro description sample'.split()


def load_book(folder, number):
    def require(condition, message):
        if not condition:
            raise ValueError(f'{folder.name}: {message}')

    require(folder.name == f'Book-{number:02d}', f'expected Book-{number:02d}. Add releases in order.')
    path = folder / 'book.json'
    require(not folder.is_symlink() and path.is_file() and not path.is_symlink(), 'missing book.json')
    try:
        data = json.loads(path.read_text(encoding='utf-8-sig'))
    except json.JSONDecodeError as err:
        raise ValueError(f'{folder.name}/book.json, line {err.lineno}: {err.msg}') from err
    require(isinstance(data, dict), 'book.json must contain a book record.')
    for key in FIELDS:
        require(key in data, 'missing ' + key)
    book = {k: data[k] for k in FIELDS}
    require(type(book['id']) is int and book['id'] == number, 'id must match folder number')
    require(book['status'] in ('available', 'preorder', 'forthcoming'), 'check status')
    for field in ['title', 'numberName', 'intro']:
        require(isinstance(book[field], str) and book[field].strip(), 'missing ' + field)
    for key in ['amazon', 'print']:
        address = book[key]
        require(isinstance(address, str), f'{key} must be a quoted link or an empty string')
        if address:
            url = urlsplit(address)
            require(url.scheme == 'https' and url.hostname and not any(c.isspace() for c in address),
                    f'{key} must be a full HTTPS link')
    heading = book['heading']
    require(isinstance(heading, list) and len(heading) == 3 and all(isinstance(h, str) for h in heading),
            'heading needs three parts')
    sample = book['sample']
    require(isinstance(sample, dict) and isinstance(sample.get('chapter'), str) and sample['chapter'].strip(),
            'sample needs a chapter title')
    for field, lines in [('description', book['description']), ('sample', sample.get('text'))]:
        require(isinstance(lines, list) and lines and all(isinstance(s, str) and s.strip() for s in lines),
                f'check {field} paragraphs')
    book['sample'] = {'chapter': sample['chapter'], 'text': sample['text']}
    for key, name in [('cover', 'cover.webp'), ('art', 'panorama.webp')]:
        image = folder / name
        require(image.is_file() and not image.is_symlink(), 'missing ' + name)
        with image.open('rb') as stream:
            header = stream.read(16)
        require(header[:4] == b'RIFF' and header[8:12] == b'WEBP'
                and header[12:] in (b'VP8 ', b'VP8X', b'VP8L')
                and image.stat().st_size == int.from_bytes(header[4:8], 'little') + 8,
                'check for a damaged or incomplete ' + name)
        book[key] = image.relative_to(ROOT).as_posix()
    return book


def build(pages=False):
    folders = sorted((ROOT / 'releases').glob('Book-*'))
    if not folders:
        raise ValueError('No books found in releases.')
    books = [load_book(folder, n) for n, folder in enumerate(folders, 1)]
    records = json.dumps(books, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    with tempfile.TemporaryDirectory(dir=ROOT) as temp:
        temp = Path(temp)
        js = temp / 'books.js'
        js.write_text('// Generated from releases. Edit book.json inside the book folder.\n'
                      + 'window.BOOKS=' + records + ';\n', encoding='utf-8')
        if pages:
            stage = temp / 'staging'
            stage.mkdir()
            for file in ['index.html', 'style.css', 'site.js', '.nojekyll', 'assets/lantern.svg',
                         'assets/art/desk.webp', *(b[k] for b in books for k in ('cover', 'art'))]:
                dest = stage / file
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT / file, dest)
            font_dir = ROOT / 'assets' / 'fonts'
            (stage / 'assets' / 'fonts').mkdir()
            for path in font_dir.iterdir():
                if path.suffix == '.woff' or path.name.endswith('-OFL.txt'):
                    shutil.copyfile(path, stage / 'assets' / 'fonts' / path.name)
            shutil.copyfile(js, stage / 'books.js')
            export = ROOT / '_site'
            if export.exists():
                export.rename(temp / 'old-export')
            stage.rename(export)
        os.replace(js, ROOT / 'books.js')
    print(f'Updated {len(books)} books. Refresh your browser.', flush=True)


def snapshot():
    entries = []
    for folder in sorted((ROOT / 'releases').glob('Book-*')):
        entries.append(folder.name)
        for filename in ['book.json', 'cover.webp', 'panorama.webp']:
            try:
                stat = (folder / filename).stat()
                entries.append((filename, stat.st_size, stat.st_mtime_ns))
            except FileNotFoundError:
                entries.append(None)
    return entries


def watch(pages):
    print('Watching releases. Press Ctrl+C to stop.', flush=True)
    previous = None
    while True:
        current = snapshot()
        if current != previous:
            time.sleep(.6)
            if snapshot() != current:
                continue
            try:
                build(pages)
            except (ValueError, OSError) as err:
                print('Waiting for a complete release:', err, flush=True)
            previous = current
        time.sleep(.8)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pages', action='store_true', help='export public files into _site')
    parser.add_argument('--watch', action='store_true', help='update when release files change')
    args = parser.parse_args()
    try:
        if args.watch:
            watch(args.pages)
        else:
            build(args.pages)
    except KeyboardInterrupt:
        pass
    except (ValueError, OSError) as error:
        raise SystemExit(f'Build stopped. {error}')
