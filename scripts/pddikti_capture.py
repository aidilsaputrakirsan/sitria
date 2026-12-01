"""
Perekam data PDDikti saat browsing MANUAL
=========================================
API PDDikti mewajibkan reCAPTCHA, jadi pengambilan otomatis tidak dipakai.
Script ini hanya membuka Chrome biasa di layar Anda; ANDA yang mencari dan membuka
halaman dosen di PDDikti (termasuk menyelesaikan captcha bila muncul). Script cukup
menyimpan respons JSON dari API PDDikti yang memang dikirim ke browser Anda.

Yang disimpan  : respons JSON api-pddikti.kemdiktisaintek.go.id (profil, riwayat studi,
                 riwayat mengajar, paten, hasil pencarian).
Yang TIDAK disimpan: cookie, sesi, token, atau halaman lain.
Lokasi         : cache/pddikti/  (folder cache/ sudah di .gitignore)

Persiapan (sekali):
  pip install playwright          # memakai Google Chrome yang sudah terpasang

Pemakaian:
  python scripts/pddikti_capture.py
  -> Chrome terbuka di https://pddikti.kemdiktisaintek.go.id
  -> Cari nama dosen / buka prodi, lalu buka halaman detail tiap dosen
     (scroll sampai riwayat mengajar tampil).
  -> Tutup jendela Chrome bila selesai.
  python scripts/pddikti_import.py   # olah hasil rekaman

CARA B — Chrome biasa + file HAR (disarankan bila pencarian di cara A error/captcha gagal):
  1. Buka Chrome biasa, tekan Cmd+Option+I (DevTools) → tab Network → centang "Preserve log".
  2. Browsing PDDikti seperti biasa: cari ITK, buka prodi, buka detail tiap dosen
     (scroll sampai riwayat mengajar tampil).
  3. Di tab Network klik ikon unduh (Export HAR) → simpan, mis. ~/Downloads/pddikti.har
  4. python scripts/pddikti_capture.py --har ~/Downloads/pddikti.har
     (boleh beberapa file sekaligus; hanya respons JSON api-pddikti yang diambil)

Rekaman bersifat kumulatif: boleh dijalankan berkali-kali, hasil lama tidak hilang.
"""

import hashlib
import json
import os
import re
import sys
from datetime import datetime
from urllib.parse import unquote, urlparse

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAPTURE_DIR = os.path.join(BASE_DIR, 'cache', 'pddikti')
API_HOST = 'api-pddikti.kemdiktisaintek.go.id'
START_URL = 'https://pddikti.kemdiktisaintek.go.id/'

# endpoint dosen yang dibutuhkan -> nama jenis rekaman.
# Format lama : GET  /dosen/profile/<id>
# Format baru : POST /api/dosen/profile  body {"id": "<id>"}, respons {"status","data"}  (Des 2026)
DOSEN_ENDPOINTS = [
    (re.compile(r'^(?:/api)?/dosen/profile(?:/(.+))?$'), 'profile'),
    (re.compile(r'^(?:/api)?/dosen/study-history(?:/(.+))?$'), 'study-history'),
    (re.compile(r'^(?:/api)?/dosen/teaching-history(?:/(.+))?$'), 'teaching-history'),
    (re.compile(r'^(?:/api)?/dosen/portofolio/paten(?:/(.+))?$'), 'paten'),
]


# daftar homebase per prodi (halaman prodi) & indeks prodi -> dipakai untuk cek homebase semua dosen
PRODI_ENDPOINTS = [
    (re.compile(r'^/api/dosen/homebase$'), 'homebase'),                  # POST body {"id": <id prodi>}
    (re.compile(r'^/api/pt/prodi/([^/]+)/([^/]+)$'), 'prodi-index'),       # daftar prodi suatu PT
    (re.compile(r'^/api/prodi/detail/([^/]+)$'), 'prodi-index'),           # detail satu prodi
]


def classify(path, body_id=None):
    for rx, kind in PRODI_ENDPOINTS:
        m = rx.match(path)
        if m:
            if kind == 'homebase':
                return (kind, body_id) if body_id else ('other', None)
            return kind, unquote(path)
    for rx, kind in DOSEN_ENDPOINTS:
        m = rx.match(path)
        if m:
            dosen_id = unquote(m.group(1)) if m.group(1) else body_id
            return (kind, dosen_id) if dosen_id else ('other', None)
    return 'other', None


def id_from_body(text):
    """ID dosen dari body POST format baru ({"id": "..."})."""
    try:
        return (json.loads(text or '') or {}).get('id')
    except (ValueError, AttributeError):
        return None


def unwrap(data):
    """Format baru membungkus isi dalam {"status": "success", "data": ...}."""
    if isinstance(data, dict) and 'status' in data and 'data' in data:
        return data['data']
    return data


def save(url, data, body_id=None):
    path = urlparse(url).path
    kind, dosen_id = classify(path, body_id)
    data = unwrap(data) if kind != 'other' else data
    if kind == 'homebase':
        # satu rekaman per prodi per semester
        sem = re.search(r'semester=(\d+)', urlparse(url).query or '')
        dosen_id = f"{dosen_id}|{sem.group(1) if sem else ''}"
    key = dosen_id or (path + '?' + (urlparse(url).query or ''))
    name = hashlib.sha1(key.encode()).hexdigest()[:16] + '.json'
    folder = os.path.join(CAPTURE_DIR, kind)
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, name), 'w', encoding='utf-8') as f:
        json.dump({'url': url, 'path': path, 'dosenId': dosen_id,
                   'capturedAt': datetime.now().isoformat(timespec='seconds'),
                   'data': data}, f, ensure_ascii=False, indent=1)
    return kind, data


def describe(kind, data):
    if kind == 'profile' and isinstance(data, dict):
        return f"profil  : {data.get('nama_dosen')} — homebase {data.get('nama_prodi')}"
    if kind == 'teaching-history' and isinstance(data, list):
        return f"mengajar: {len(data)} kelas"
    if kind == 'homebase' and isinstance(data, list):
        return f"homebase: {len(data)} dosen (daftar prodi)"
    if kind in ('study-history', 'paten') and isinstance(data, list):
        return f"{kind}: {len(data)} entri"
    return None


def import_har(paths):
    """Ambil respons JSON api-pddikti dari file HAR hasil ekspor DevTools."""
    import base64
    counts = {}
    for har_path in paths:
        with open(os.path.expanduser(har_path), encoding='utf-8') as f:
            entries = json.load(f).get('log', {}).get('entries', [])
        for e in entries:
            url = e.get('request', {}).get('url', '')
            resp = e.get('response', {})
            content = resp.get('content', {})
            if urlparse(url).hostname != API_HOST or resp.get('status') != 200:
                continue
            if 'json' not in (content.get('mimeType') or ''):
                continue
            text = content.get('text')
            if not text:
                continue
            if content.get('encoding') == 'base64':
                text = base64.b64decode(text).decode('utf-8', 'replace')
            try:
                data = json.loads(text)
            except ValueError:
                continue
            if isinstance(data, dict) and data.get('status') == 'error':
                continue
            body_id = id_from_body((e.get('request', {}).get('postData') or {}).get('text'))
            kind, data = save(url, data, body_id)
            counts[kind] = counts.get(kind, 0) + 1
            msg = describe(kind, data)
            if msg:
                print('  ✓ ' + msg)
    print('\nSelesai:', ', '.join(f'{k}={v}' for k, v in sorted(counts.items())) or 'tidak ada respons api-pddikti di file HAR')
    print('Lanjutkan dengan: python scripts/pddikti_import.py')


def main():
    if '--har' in sys.argv:
        files = [a for a in sys.argv[sys.argv.index('--har') + 1:] if not a.startswith('--')]
        if not files:
            sys.exit('Sebutkan file HAR, mis.: python scripts/pddikti_capture.py --har ~/Downloads/pddikti.har')
        return import_har(files)
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit('Playwright belum terpasang. Jalankan: pip install playwright')

    counts = {}

    def on_response(response):
        try:
            if urlparse(response.url).hostname != API_HOST or response.status != 200:
                return
            if 'json' not in (response.headers.get('content-type') or ''):
                return
            data = response.json()
            if isinstance(data, dict) and data.get('status') == 'error':
                return
            kind, data = save(response.url, data, id_from_body(response.request.post_data))
            counts[kind] = counts.get(kind, 0) + 1
            msg = describe(kind, data)
            if msg:
                print('  ✓ ' + msg)
        except Exception:
            pass  # respons yang tidak bisa dibaca dilewati saja

    print('Membuka Chrome. Silakan browsing PDDikti seperti biasa; tutup jendela bila selesai.')
    print(f'Rekaman disimpan ke {CAPTURE_DIR}\n')
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=False)
        context = browser.new_context()  # profil sementara: tidak memakai/menyimpan cookie Anda
        context.on('response', on_response)
        page = context.new_page()
        page.goto(START_URL)
        try:
            while context.pages:
                context.pages[0].wait_for_event('close', timeout=0)
        except KeyboardInterrupt:
            pass
        finally:
            browser.close()

    print('\nSelesai merekam:', ', '.join(f'{k}={v}' for k, v in sorted(counts.items())) or 'tidak ada data')
    print('Lanjutkan dengan: python scripts/pddikti_import.py')


if __name__ == '__main__':
    main()
