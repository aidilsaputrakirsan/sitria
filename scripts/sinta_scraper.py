"""
SINTA Data Scraper for ITK Lecturers (Per-Prodi v3.0)
======================================================
Script untuk mengambil data lengkap dari SINTA per prodi:
- Profil & Statistik Utama
- Publikasi (Scopus Q1-Q4, SINTA S1-S6, Google Scholar via SINTA, RAMA)
- Penelitian & Pengabdian (dengan detail pendanaan)
- IPR/HKI (Hak Cipta, Paten)

Semua data diambil dari website SINTA (termasuk Google Scholar).
Login otomatis menggunakan kredensial dari file .env di root project.

Usage:
  python scripts/sinta_scraper.py                    # Scrape semua prodi
  python scripts/sinta_scraper.py sistem-informasi   # Scrape 1 prodi

Input:  src/data/prodi/{slug}/lecturers.json
Output: src/data/prodi/{slug}/sinta_data.json

Requires .env file with:
  SINTA_USERNAME=your_email
  SINTA_PASSWORD=your_password
"""

import json
import os
import re
import sys
import time
from datetime import datetime

import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv


# SINTA kadang menempelkan nama skema setelah nama ketua, mis.
# "Dwi Nur Amalia PENILAIAN INTERNAL ( RKS )". Frontend juga membersihkan ini
# (src/data/prodi/index.js) untuk data lama; di sini dibersihkan sejak awal.
LEADER_NOISE = re.compile(r'\s+(PENILAIAN\s+)?(INTERNAL|EKSTERNAL|EXTERNAL|BIMA|SIMLITABMAS)\b.*$')


def clean_leader(name):
    return LEADER_NOISE.sub('', name or '').strip()

# Fix encoding for Windows console
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8')

# Konfigurasi
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRODI_DIR = os.path.join(BASE_DIR, 'src', 'data', 'prodi')

# Load .env
load_dotenv(os.path.join(BASE_DIR, '.env'))

SINTA_BASE_URL = "https://sinta.kemdiktisaintek.go.id/authors/profile"
SINTA_LOGIN_PAGE = "https://sinta.kemdiktisaintek.go.id/logins"
SINTA_LOGIN_URL = "https://sinta.kemdiktisaintek.go.id/logins/do_login"

session = requests.Session()
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    'Referer': 'https://sinta.kemdiktisaintek.go.id/authors',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'same-origin',
    'Sec-Fetch-User': '?1',
}
session.headers.update(HEADERS)


def login_sinta():
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 1: OTENTIKASI KE SINTA
    # -------------------------------------------------------------------------
    # Fungsi ini bertanggung jawab untuk login otomatis ke portal SINTA
    # menggunakan kredensial (email & password) yang disimpan di file .env.
    # Login wajib dilakukan agar sistem bisa mengakses seluruh halaman data
    # (tanpa login, SINTA hanya menampilkan 10 item pertama tanpa pagination).
    # Alur: GET halaman login → ambil session cookie → POST kredensial → verifikasi.
    # -------------------------------------------------------------------------
    """Login ke SINTA menggunakan kredensial dari .env. Wajib untuk akses pagination."""
    username = os.getenv('SINTA_USERNAME')
    password = os.getenv('SINTA_PASSWORD')

    if not username or not password:
        print("ERROR: SINTA_USERNAME dan SINTA_PASSWORD harus diisi di file .env")
        print("Tanpa login, pagination tidak berfungsi (hanya 10 item per view).")
        sys.exit(1)

    print(f"Login ke SINTA sebagai {username}...")

    # GET login page untuk dapat session cookie
    session.get(SINTA_LOGIN_PAGE, timeout=30)

    # POST login
    resp = session.post(
        SINTA_LOGIN_URL,
        data={'username': username, 'password': password},
        headers={**HEADERS, 'Content-Type': 'application/x-www-form-urlencoded',
                 'Referer': SINTA_LOGIN_PAGE},
        timeout=30,
        allow_redirects=True
    )

    # Verifikasi login berhasil
    soup = BeautifulSoup(resp.text, 'html.parser')
    login_form = soup.find('form', action=re.compile(r'do_login'))

    if login_form:
        print("ERROR: Login SINTA gagal. Cek username/password di .env")
        sys.exit(1)

    print("Login SINTA berhasil!")

def get_prodi_folders():
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 2: DETEKSI PRODI YANG TERSEDIA
    # -------------------------------------------------------------------------
    # Fungsi ini memindai folder src/data/prodi/ untuk menemukan semua prodi
    # yang sudah memiliki file lecturers.json (daftar dosen terstruktur).
    # Hasilnya diurutkan alfabetis: ['bisnis-digital', 'sistem-informasi'].
    # Dengan ini, scraper bersifat dinamis — cukup tambah folder prodi baru
    # tanpa perlu ubah kode.
    # -------------------------------------------------------------------------
    """Scan prodi directory for folders with lecturers.json"""
    prodi_folders = []
    if not os.path.exists(PRODI_DIR):
        print(f"Error: {PRODI_DIR} not found.")
        return prodi_folders
    for slug in os.listdir(PRODI_DIR):
        lect_file = os.path.join(PRODI_DIR, slug, 'lecturers.json')
        if os.path.isdir(os.path.join(PRODI_DIR, slug)) and os.path.exists(lect_file):
            prodi_folders.append(slug)
    return sorted(prodi_folders)

def load_lecturers(prodi_slug):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 3: MEMUAT DAFTAR DOSEN
    # -------------------------------------------------------------------------
    # Membaca file lecturers.json milik sebuah prodi, lalu mengekstrak daftar
    # dosen yang memiliki sintaId (ID profil di portal SINTA).
    # Dosen tanpa sintaId otomatis dilewati agar tidak terjadi error saat scraping.
    # Output: list dosen siap-scrape beserta nama prodi.
    # -------------------------------------------------------------------------
    """Load lecturers from a single prodi's lecturers.json"""
    lect_file = os.path.join(PRODI_DIR, prodi_slug, 'lecturers.json')
    with open(lect_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    lecturers = []
    prodi_name = data.get('name', prodi_slug)
    for lecturer in data.get('lecturers', []):
        if lecturer.get('sintaId'):
            lecturers.append({
                'name': lecturer['name'],
                'sintaId': lecturer['sintaId'],
                'prodi': prodi_name
            })
    return lecturers, prodi_name

def scrape_main_page(sinta_id):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 4: SCRAPING HALAMAN PROFIL UTAMA DOSEN
    # -------------------------------------------------------------------------
    # Mengakses URL: sinta.kemdiktisaintek.go.id/authors/profile/{sintaId}
    # Mengambil data ringkasan dari halaman profil seorang dosen, meliputi:
    #   - Foto profil dosen
    #   - Jumlah artikel, sitasi, H-Index, i10-Index, G-Index
    #   - Jumlah dokumen per sumber: Scopus, WoS, Garuda, Google Scholar, RAMA
    #   - Jumlah penelitian, pengabdian, IPR, buku
    # Data diambil dengan cara parsing HTML (BeautifulSoup) pada tabel metrik
    # dan badge navigasi di halaman profil SINTA.
    # -------------------------------------------------------------------------
    """Scrape data dari halaman utama profil (summary)"""
    url = f"{SINTA_BASE_URL}/{sinta_id}"
    stats = {
        'articles': 0, 'citations': 0, 'hIndex': 0, 'i10Index': 0, 'gIndex': 0,
        'scopus': 0, 'wos': 0, 'garuda': 0, 'google': 0, 'sinta': 0, 'rama': 0,
        'research': 0, 'service': 0, 'ipr': 0, 'book': 0,
        # Detailed stats per source
        'scopusArticles': 0, 'scopusCitations': 0, 'scopusHIndex': 0,
        'googleArticles': 0, 'googleCitations': 0, 'googleHIndex': 0,
        'wosArticles': 0, 'wosCitations': 0, 'wosHIndex': 0
    }

    photo = None
    try:
        response = requests.get(url, headers=HEADERS, timeout=30)
        if response.status_code != 200: return stats, photo
        soup = BeautifulSoup(response.text, 'html.parser')

        # Foto profil (dari Google Scholar via SINTA)
        img_tag = soup.find('img', class_='img-thumbnail')
        if img_tag and img_tag.get('src'):
            photo = img_tag['src']

        # SINTA 3 structure typically has nav-items with badges
        nav_tabs = soup.find_all('a', class_='nav-link')
        for nav in nav_tabs:
            text = nav.get_text(strip=True).lower()
            badge = nav.find('span', class_='badge')
            count = 0
            if badge:
                c_text = re.sub(r'[^\d]', '', badge.get_text(strip=True))
                count = int(c_text) if c_text else 0

            if 'scopus' in text: stats['scopus'] = count
            elif 'wos' in text: stats['wos'] = count
            elif 'garuda' in text: stats['garuda'] = count
            elif 'google' in text: stats['google'] = count
            elif 'research' in text: stats['research'] = count
            elif 'service' in text: stats['service'] = count
            elif 'ipr' in text: stats['ipr'] = count
            elif 'book' in text: stats['book'] = count
            elif 'rama' in text: stats['rama'] = count

        # Main metrics table with columns: Label | Scopus | GScholar | WOS
        tables = soup.find_all('table')
        for table in tables:
            rows = table.find_all('tr')
            for row in rows:
                cols = row.find_all(['td', 'th'])
                if len(cols) >= 3:
                    label = cols[0].get_text(strip=True).lower()

                    # Extract values from each column
                    def get_int(col):
                        txt = col.get_text(strip=True)
                        m = re.search(r'\d+', txt)
                        return int(m.group()) if m else 0

                    scopus_val = get_int(cols[1]) if len(cols) > 1 else 0
                    google_val = get_int(cols[2]) if len(cols) > 2 else 0
                    wos_val = get_int(cols[3]) if len(cols) > 3 else 0

                    if 'article' in label:
                        stats['scopusArticles'] = scopus_val
                        stats['googleArticles'] = google_val
                        stats['wosArticles'] = wos_val
                        # Use Google Scholar as primary (more comprehensive for Indonesian researchers)
                        stats['articles'] = google_val if google_val > 0 else scopus_val
                    elif 'citation' in label and 'cited' not in label:
                        stats['scopusCitations'] = scopus_val
                        stats['googleCitations'] = google_val
                        stats['wosCitations'] = wos_val
                        # Use Google Scholar citations as primary
                        stats['citations'] = google_val if google_val > 0 else scopus_val
                    elif 'h-index' in label:
                        stats['scopusHIndex'] = scopus_val
                        stats['googleHIndex'] = google_val
                        stats['wosHIndex'] = wos_val
                        # Use highest H-Index
                        stats['hIndex'] = max(scopus_val, google_val, wos_val)
                    elif 'i10' in label:
                        stats['i10Index'] = google_val if google_val > 0 else scopus_val
                    elif 'g-index' in label:
                        stats['gIndex'] = google_val if google_val > 0 else scopus_val

        return stats, photo
    except Exception as e:
        print(f"  Error scraping main page {sinta_id}: {e}")
        return stats, photo

def scrape_with_pagination(sinta_id, view_type, parser_func, max_pages=50):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 5: ENGINE SCRAPING DENGAN PAGINATION OTOMATIS
    # -------------------------------------------------------------------------
    # Ini adalah fungsi inti / engine utama scraper. Digunakan oleh hampir
    # semua fungsi pengambilan data (Scopus, SINTA, penelitian, pengabdian, dll).
    # Cara kerja:
    #   1. Buka halaman pertama data (page=1)
    #   2. Parse item di halaman tersebut
    #   3. Deteksi apakah ada halaman berikutnya (via elemen pagination)
    #   4. Ulangi sampai halaman terakhir atau data habis (max 50 halaman)
    # Fitur proteksi duplikat: setiap judul dicek, jika sudah ada maka dilewati.
    # Delay antar halaman: 1.5 detik, agar tidak diblokir server SINTA.
    # -------------------------------------------------------------------------
    """Generic helper to scrape paginated SINTA lists with improved pagination"""
    all_items = []
    seen_titles = set()
    consecutive_duplicate_pages = 0  # Track consecutive pages with all duplicates
    
    for page in range(1, max_pages + 1):
        # SINTA uses different pagination URL format
        url = f"{SINTA_BASE_URL}/{sinta_id}/?view={view_type}&page={page}"
        try:
            # Add delay to be polite and avoid rate limits
            if page > 1: time.sleep(1.5)  # Slightly longer delay for reliability
            
            response = session.get(url, headers=HEADERS, timeout=30)
            if response.status_code != 200: 
                print(f"      Page {page}: HTTP {response.status_code}, stopping")
                break
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Check if pagination exists on page - look for pagination element
            pagination_elem = soup.find('ul', class_='pagination')
            total_records_text = soup.find(string=re.compile(r'Total Records\s*:?\s*\d+', re.I))
            
            # Extract total records count if available
            total_records = 0
            if total_records_text:
                match = re.search(r'(\d+)', total_records_text)
                if match: 
                    total_records = int(match.group(1))

            page_items = parser_func(soup)
            
            if not page_items:
                print(f"      Page {page}: No items found, stopping")
                break
            
            # Filter duplicates (pagination cycle detection)
            new_unique = []
            for item in page_items:
                # Use title as unique key (normalized) - use more characters for better uniqueness
                key = item.get('title', '').strip().lower()[:150]  # Increased from 100 to 150
                if not key: key = str(item)
                
                if key not in seen_titles:
                    seen_titles.add(key)
                    new_unique.append(item)
            
            # Track consecutive duplicate pages
            if not new_unique and page > 1:
                consecutive_duplicate_pages += 1
                print(f"      Page {page}: All duplicates ({consecutive_duplicate_pages} consecutive)")
                # Only stop after 2 consecutive all-duplicate pages to avoid false positives
                if consecutive_duplicate_pages >= 2:
                    print(f"      Stopping after {consecutive_duplicate_pages} consecutive duplicate pages")
                    break
            else:
                consecutive_duplicate_pages = 0  # Reset counter
                all_items.extend(new_unique)
                print(f"      Page {page}: Found {len(page_items)} items, {len(new_unique)} new (Total: {len(all_items)})")
            
            # Check for next page link - if no "Next" or page number > current, we're done
            if pagination_elem:
                # Look for next page link or higher page numbers
                next_link = pagination_elem.find('a', string=re.compile(r'Next|»|›'))
                page_links = pagination_elem.find_all('a', href=re.compile(r'page='))
                max_page_in_pagination = 1
                for link in page_links:
                    page_match = re.search(r'page=(\d+)', link.get('href', ''))
                    if page_match:
                        max_page_in_pagination = max(max_page_in_pagination, int(page_match.group(1)))
                
                # If current page >= max page in pagination, we're done
                if page >= max_page_in_pagination and not next_link:
                    print(f"      Reached last page ({page} of {max_page_in_pagination})")
                    break
            
            # If fewer items than expected, likely the last page
            if len(page_items) < 10:
                break
                
        except Exception as e:
            print(f"  Error scraping {view_type} page {page}: {e}")
            break
            
    final_total = max(total_records, len(all_items))
    return all_items, final_total


def scrape_documents(sinta_id):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 6: SCRAPING DATA PUBLIKASI ILMIAH
    # -------------------------------------------------------------------------
    # Mengambil seluruh data publikasi seorang dosen dari 4 sumber sekaligus:
    #   1. Scopus  — dikelompokkan per kuartil: Q1, Q2, Q3, Q4, No-Q
    #   2. SINTA/Garuda — dikelompokkan per peringkat: S1, S2, S3, S4, S5, S6
    #   3. Google Scholar (via SINTA) — total artikel + judul
    #   4. RAMA — repositori mandiri nasional
    # Setiap sumber menggunakan parser khusus (parse_scopus, parse_sinta,
    # parse_google, parse_rama) yang masing-masing memahami struktur HTML
    # halaman SINTA untuk sumber tersebut.
    # Semua publikasi juga disimpan dalam satu list gabungan (docs['list']).
    # -------------------------------------------------------------------------
    """Scrape documents dengan kategori Scopus/SINTA secara spesifik"""
    docs = {
        'scopus': {'q1': 0, 'q2': 0, 'q3': 0, 'q4': 0, 'noq': 0, 'total': 0},
        'sinta': {'s1': 0, 's2': 0, 's3': 0, 's4': 0, 's5': 0, 's6': 0, 'unknown': 0, 'total': 0},
        'googlescholar': {'total': 0, 'list': []},
        'rama': {'total': 0},
        'list': []
    }

    # --- Improved Parsers for each category ---
    
    def parse_scopus(soup):
        """Parse Scopus items using ar-list-item class (more reliable)"""
        # Primary: look for ar-list-item divs
        items = soup.find_all('div', class_='ar-list-item')
        
        # Fallback: look for divs with scopus links
        if not items:
            items = soup.find_all('div', class_=re.compile(r'mb-'))
        
        results = []
        for item in items:
            # Find Scopus link
            scopus_link = item.find('a', href=lambda h: h and 'scopus.com' in str(h))
            if not scopus_link: 
                continue
            
            title = scopus_link.get_text(strip=True)
            if not title or len(title) < 5: 
                continue
            
            # Find Q-index
            text = item.get_text(' ', strip=True).upper()
            q = 'No-Q'
            
            # Look for Q-index pattern
            q_match = re.search(r'Q([1-4])\s*(AS|ARTICLE|CONFERENCE)', text)
            if q_match:
                q = f'Q{q_match.group(1)}'
            elif 'Q1' in text: q = 'Q1'
            elif 'Q2' in text: q = 'Q2'
            elif 'Q3' in text: q = 'Q3'
            elif 'Q4' in text: q = 'Q4'
            elif 'NO-Q' in text or 'NOQ' in text: q = 'No-Q'
            
            # Extract year - look for 4-digit year pattern (2000-2030)
            year = ''
            text_raw = item.get_text(' ', strip=True)
            year_match = re.search(r'(?:📅\s*)?(\b20[0-3]\d\b)', text_raw)
            if year_match:
                year = year_match.group(1)
            
            results.append({'title': title[:200], 'category': 'scopus', 'q': q, 'year': year})
        return results

    def parse_sinta(soup):
        """Parse SINTA/Garuda items using ar-list-item class"""
        # Primary: look for ar-list-item divs
        items = soup.find_all('div', class_='ar-list-item')
        
        # Fallback
        if not items:
            items = soup.find_all(['div', 'li'], class_=re.compile(r'list-group-item|document-item|mb-'))
        
        results = []
        for item in items:
            # Find title - prefer Garuda link
            title_elem = item.find('a', href=re.compile(r'garuda\.kemdiktisaintek'))
            if not title_elem:
                # Try ar-title class
                ar_title = item.find('div', class_='ar-title')
                if ar_title:
                    title_elem = ar_title.find('a')
            if not title_elem:
                title_elem = item.find('a')
            
            if not title_elem:
                continue
                
            title = title_elem.get_text(strip=True)
            if not title or len(title) < 5: 
                continue

            # Find SINTA rank
            text = item.get_text(' ', strip=True).upper()
            rank = ''
            
            # Look for "Accred : Sinta X" pattern (most reliable)
            accred_match = re.search(r'ACCRED\s*:\s*SINTA\s*(\d)', text)
            if accred_match: 
                rank = f'S{accred_match.group(1)}'
            else:
                # Fallback: look for "SINTA X" pattern
                sinta_match = re.search(r'SINTA\s*(\d)', text)
                if sinta_match: 
                    rank = f'S{sinta_match.group(1)}'
            
            # Extract year - look for 4-digit year pattern (2000-2030)
            year = ''
            text_raw = item.get_text(' ', strip=True)
            year_match = re.search(r'(?:📅\s*)?(\b20[0-3]\d\b)', text_raw)
            if year_match:
                year = year_match.group(1)
            
            results.append({'title': title[:200], 'category': 'sinta', 'rank': rank, 'year': year})
        return results

    # Helper for GS Parser (used only if fallback needed)
    def parse_google(soup):
        items = soup.find_all('div', class_='ar-list-item')
        if not items: 
            items = soup.find_all(['div', 'li'], class_=re.compile(r'list-group-item|mb-'))
        results = []
        for item in items:
            title_elem = item.find('div', class_='ar-title')
            if title_elem:
                title_elem = title_elem.find('a')
            if not title_elem:
                title_elem = item.find('a', href=re.compile(r'scholar\.google'))
            if not title_elem:
                title_elem = item.find('a')
            
            if title_elem:
                title = title_elem.get_text(strip=True)
                if title and len(title) >= 4:
                    results.append({'title': title[:300], 'category': 'googlescholar'})
        return results

    def parse_rama(soup):
        items = soup.find_all('div', class_='ar-list-item')
        if not items:
            items = soup.find_all(['div', 'li'], class_=re.compile(r'list-group-item|mb-'))
        results = []
        for item in items:
            title_elem = item.find('div', class_='ar-title')
            if title_elem:
                title_elem = title_elem.find('a')
            if not title_elem:
                title_elem = item.find('a')
            
            if title_elem:
                title = title_elem.get_text(strip=True)
                if title and len(title) >= 4:
                    results.append({'title': title[:300], 'category': 'rama'})
        return results

    # --- Execute Scraping with Pagination ---

    # 1. Scopus
    print("   [Scopus] Scraping with pagination...")
    scopus_list, scopus_total = scrape_with_pagination(sinta_id, 'scopus', parse_scopus)
    docs['scopus']['total'] = scopus_total # Use true total from pagination
    for item in scopus_list:
        q = item.get('q', 'NO-Q')
        # Normalize
        if 'Q1' in q: q = 'Q1'
        elif 'Q2' in q: q = 'Q2'
        elif 'Q3' in q: q = 'Q3'
        elif 'Q4' in q: q = 'Q4'
        else: q = 'No-Q'

        if q == 'Q1': docs['scopus']['q1'] += 1
        elif q == 'Q2': docs['scopus']['q2'] += 1
        elif q == 'Q3': docs['scopus']['q3'] += 1
        elif q == 'Q4': docs['scopus']['q4'] += 1
        else: docs['scopus']['noq'] += 1
        
        # docs['scopus']['total'] += 1  <-- REMOVED, already set to true total
        year = item.get('year', '')
        docs['list'].append({'title': item['title'], 'category': f"Scopus {q}", 'year': year})
        # Add to scopus list for year filtering
        if 'scopusList' not in docs['scopus']:
            docs['scopus']['scopusList'] = []
        docs['scopus']['scopusList'].append({'title': item['title'], 'q': q, 'year': year})

    # 2. SINTA (Garuda)
    print("   [SINTA/Garuda] Scraping with pagination...")
    sinta_list, sinta_total = scrape_with_pagination(sinta_id, 'garuda', parse_sinta)
    docs['sinta']['total'] = sinta_total # Use true total
    for item in sinta_list:
        rank = item.get('rank', '').replace('S', '')
        if rank == '1': docs['sinta']['s1'] += 1
        elif rank == '2': docs['sinta']['s2'] += 1
        elif rank == '3': docs['sinta']['s3'] += 1
        elif rank == '4': docs['sinta']['s4'] += 1
        elif rank == '5': docs['sinta']['s5'] += 1
        elif rank == '6': docs['sinta']['s6'] += 1
        else: docs['sinta']['unknown'] += 1
        
        # docs['sinta']['total'] += 1 <-- REMOVED
        year = item.get('year', '')
        docs['list'].append({'title': item['title'], 'category': f"SINTA S{rank}" if rank else "SINTA", 'year': year})
        # Add to sinta list for year filtering
        if 'sintaList' not in docs['sinta']:
            docs['sinta']['sintaList'] = []
        docs['sinta']['sintaList'].append({'title': item['title'], 'rank': f"S{rank}" if rank else "", 'year': year})

    # 3. Google Scholar (via SINTA)
    print("   [Google Scholar] Scraping via SINTA...")
    google_list, google_total = scrape_with_pagination(sinta_id, 'googlescholar', parse_google)
    docs['googlescholar']['total'] = google_total
    docs['googlescholar']['list'] = google_list
    for item in google_list:
        docs['list'].append({'title': item['title'], 'category': 'Google Scholar', 'year': ''})

    # 4. RAMA
    print("   [RAMA] Scraping...")
    rama_list, rama_total = scrape_with_pagination(sinta_id, 'rama', parse_rama)
    docs['rama']['total'] = rama_total
    for item in rama_list:
        docs['list'].append({'title': item['title'], 'category': 'RAMA', 'year': ''})
    
    return docs

def scrape_list_items(sinta_id, view_type):
    """Scrape Buku (simple format)"""
    url = f"{SINTA_BASE_URL}/{sinta_id}/?view={view_type}"
    results = []
    try:
        response = session.get(url, headers=HEADERS, timeout=30)
        soup = BeautifulSoup(response.text, 'html.parser')
        items = soup.find_all(['div', 'li', 'tr'], class_=re.compile(r'ar-list-item|list-group-item'))
        for item in items:
            title_elem = item.find(['a', 'h5', 'div'], class_=re.compile(r'title|ar-title|item-name'))
            if not title_elem: title_elem = item.find('a')
            if title_elem:
                title = title_elem.get_text(strip=True)
                year_match = re.search(r'20\d{2}', item.get_text())
                year = year_match.group() if year_match else ''
                results.append({'title': title[:300], 'year': year})
        return results
    except: return []


def parse_funding_amount(text):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 7: PARSER NOMINAL DANA
    # -------------------------------------------------------------------------
    # Fungsi pembantu untuk mengekstrak angka dari teks dana seperti
    # "Rp. 17.000.000" → 17000000 (integer).
    # Digunakan saat memproses data penelitian dan pengabdian yang memiliki
    # informasi nominal pendanaan dari SINTA.
    # -------------------------------------------------------------------------
    """Parse funding amount from text like 'Rp. 17.000.000' to integer"""
    match = re.search(r'Rp\.?\s*([\d.,]+)', text)
    if match:
        amount_str = match.group(1).replace('.', '').replace(',', '')
        try:
            return int(amount_str)
        except ValueError:
            return 0
    return 0


def parse_research_item(item):
    """Parse a single research item from the page"""
    research = {
        'title': '',
        'leader': '',
        'members': [],
        'grantType': '',
        'grantCategory': '',
        'year': '',
        'fundingAmount': 0,
        'fundingFormatted': '',
        'status': '',
        'source': ''
    }

    # Title - from ar-title div
    title_elem = item.find('div', class_='ar-title')
    if title_elem:
        title_link = title_elem.find('a')
        research['title'] = title_link.get_text(strip=True) if title_link else title_elem.get_text(strip=True)

    # Get all ar-meta divs
    meta_divs = item.find_all('div', class_='ar-meta')

    for meta in meta_divs:
        text = meta.get_text(' ', strip=True)

        # Leader - contains "Leader :"
        if 'Leader :' in text or 'Leader:' in text:
            leader_match = re.search(r'Leader\s*:\s*(.+?)\s*(?:Penelitian|HIBAH|PKM|Personils|$)', text)
            if leader_match:
                research['leader'] = clean_leader(leader_match.group(1))
            else:
                # Try getting from first link after "Leader :"
                links = meta.find_all('a')
                for link in links:
                    link_text = link.get_text(strip=True)
                    if link_text.startswith('Leader'):
                        continue
                    if 'Penelitian' in link_text or 'HIBAH' in link_text:
                        research['grantType'] = link_text
                        cat_match = re.search(r'\(([^)]+)\)', link_text)
                        if cat_match:
                            research['grantCategory'] = cat_match.group(1).strip()
                    elif link_text and not research['leader']:
                        research['leader'] = clean_leader(link_text)

        # Grant type - contains "Penelitian" or "HIBAH"
        pub_elem = meta.find('a', class_='ar-pub')
        if pub_elem:
            grant_text = pub_elem.get_text(strip=True)
            research['grantType'] = grant_text
            cat_match = re.search(r'\(([^)]+)\)', grant_text)
            if cat_match:
                research['grantCategory'] = cat_match.group(1).strip()

        # Personils/Members - contains "Personils :"
        if 'Personils :' in text or 'Personils:' in text:
            member_links = meta.find_all('a', href=re.compile(r'/authors/profile/'))
            for ml in member_links:
                member_name = ml.get_text(strip=True)
                if member_name and member_name not in research['members']:
                    research['members'].append(member_name)

        # Year, Funding, Status, Source - look for specific patterns
        year_elem = meta.find('a', class_='ar-year')
        if year_elem:
            year_match = re.search(r'20\d{2}', year_elem.get_text())
            if year_match:
                research['year'] = year_match.group()

        # Find all ar-quartile elements for funding, status, source
        quartile_elems = meta.find_all('a', class_='ar-quartile')
        for qe in quartile_elems:
            qe_text = qe.get_text(strip=True)

            if 'Rp' in qe_text:
                research['fundingAmount'] = parse_funding_amount(qe_text)
                research['fundingFormatted'] = qe_text
            elif qe_text in ['Approved', 'Pending', 'Rejected', 'On Going']:
                research['status'] = qe_text
            elif 'SOURCE' in qe_text.upper():
                research['source'] = qe_text

    return research


def scrape_research_detailed(sinta_id):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 8: SCRAPING DATA PENELITIAN LENGKAP
    # -------------------------------------------------------------------------
    # Mengambil seluruh data penelitian seorang dosen dengan detail penuh:
    #   - Judul penelitian
    #   - Ketua & anggota peneliti
    #   - Jenis & kategori hibah (misal: Hibah BRIN, DIPA, dll)
    #   - Tahun pelaksanaan
    #   - Nominal dana penelitian (Rp)
    #   - Status (Approved / On Going / dll)
    # Menggunakan pagination agar semua data terambil, bukan hanya 10 pertama.
    # Data ini penting untuk keperluan akreditasi prodi (kelengkapan Tridharma).
    # -------------------------------------------------------------------------
    """Scrape penelitian dengan detail lengkap untuk keperluan akreditasi (WITH PAGINATION)"""
    
    def parse_research_page(soup):
        """Parser function for scrape_with_pagination"""
        items = soup.find_all('div', class_='ar-list-item')
        results = []
        for item in items:
            research = parse_research_item(item)
            if research['title']:
                results.append(research)
        return results
    
    print("   [Research] Scraping with pagination...")
    return scrape_with_pagination(sinta_id, 'researches', parse_research_page)


def parse_service_item(item):
    """Parse a single service item from the page"""
    service = {
        'title': '',
        'leader': '',
        'members': [],
        'grantType': '',
        'grantCategory': '',
        'year': '',
        'fundingAmount': 0,
        'fundingFormatted': '',
        'status': '',
        'source': ''
    }

    # Title - from ar-title div
    title_elem = item.find('div', class_='ar-title')
    if title_elem:
        title_link = title_elem.find('a')
        service['title'] = title_link.get_text(strip=True) if title_link else title_elem.get_text(strip=True)

    # Get all ar-meta divs
    meta_divs = item.find_all('div', class_='ar-meta')

    for meta in meta_divs:
        text = meta.get_text(' ', strip=True)

        # Leader - contains "Leader :"
        if 'Leader :' in text or 'Leader:' in text:
            leader_match = re.search(r'Leader\s*:\s*(.+?)\s*(?:Pengabdian|HIBAH|PKM|Personils|$)', text)
            if leader_match:
                service['leader'] = clean_leader(leader_match.group(1))
            else:
                links = meta.find_all('a')
                for link in links:
                    link_text = link.get_text(strip=True)
                    if link_text.startswith('Leader'):
                        continue
                    if 'Pengabdian' in link_text or 'HIBAH' in link_text or 'PKM' in link_text:
                        service['grantType'] = link_text
                        cat_match = re.search(r'\(([^)]+)\)', link_text)
                        if cat_match:
                            service['grantCategory'] = cat_match.group(1).strip()
                    elif link_text and not service['leader']:
                        service['leader'] = clean_leader(link_text)

        # Grant type
        pub_elem = meta.find('a', class_='ar-pub')
        if pub_elem:
            grant_text = pub_elem.get_text(strip=True)
            service['grantType'] = grant_text
            cat_match = re.search(r'\(([^)]+)\)', grant_text)
            if cat_match:
                service['grantCategory'] = cat_match.group(1).strip()

        # Personils/Members
        if 'Personils :' in text or 'Personils:' in text:
            member_links = meta.find_all('a', href=re.compile(r'/authors/profile/'))
            for ml in member_links:
                member_name = ml.get_text(strip=True)
                if member_name and member_name not in service['members']:
                    service['members'].append(member_name)

        # Year
        year_elem = meta.find('a', class_='ar-year')
        if year_elem:
            year_match = re.search(r'20\d{2}', year_elem.get_text())
            if year_match:
                service['year'] = year_match.group()

        # Funding, Status, Source
        quartile_elems = meta.find_all('a', class_='ar-quartile')
        for qe in quartile_elems:
            qe_text = qe.get_text(strip=True)

            if 'Rp' in qe_text:
                service['fundingAmount'] = parse_funding_amount(qe_text)
                service['fundingFormatted'] = qe_text
            elif qe_text in ['Approved', 'Pending', 'Rejected', 'On Going']:
                service['status'] = qe_text
            elif 'SOURCE' in qe_text.upper():
                service['source'] = qe_text

    return service


def scrape_services_detailed(sinta_id):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 9: SCRAPING DATA PENGABDIAN MASYARAKAT LENGKAP
    # -------------------------------------------------------------------------
    # Sama seperti scrape_research_detailed, namun untuk data pengabdian kepada
    # masyarakat (PKM). Mengambil detail:
    #   - Judul kegiatan pengabdian
    #   - Ketua & anggota tim
    #   - Jenis & kategori hibah pengabdian
    #   - Tahun pelaksanaan & nominal dana (Rp)
    #   - Status kegiatan
    # Dengan pagination agar data lengkap per dosen.
    # -------------------------------------------------------------------------
    """Scrape pengabdian dengan detail lengkap untuk keperluan akreditasi (WITH PAGINATION)"""
    
    def parse_service_page(soup):
        """Parser function for scrape_with_pagination"""
        items = soup.find_all('div', class_='ar-list-item')
        results = []
        for item in items:
            service = parse_service_item(item)
            if service['title']:
                results.append(service)
        return results
    
    print("   [Services] Scraping with pagination...")
    return scrape_with_pagination(sinta_id, 'services', parse_service_page)

IPR_SKIP = ['article', 'citation', 'h-index', 'i10-index', 'g-index',
            'document', 'scopus', 'garuda', 'google scholar', 'wos',
            'research', 'service', 'book', 'menu', 'home', 'author',
            'affiliation', 'department', 'overall', 'score', 'metric',
            'index', 'total', 'sinta score', 'profile']
IPR_YEAR = re.compile(r'(?:tahun|year|permohonan|filing|application|tgl|tanggal)[^0-9]{0,40}((?:19|20)\d{2})', re.I)


def parse_ipr_page(soup):
    """Parse satu halaman daftar HKI (view=iprs). Dipakai oleh scrape_with_pagination."""
    items = soup.find_all(['div', 'li', 'tr', 'article'], class_=re.compile(r'ar-list-item|list-group-item|document-item|ipr-item|mb-'))
    if not items:
        items = soup.find_all('div', class_=re.compile(r'mb-3|mb-4|card'))
    items = list(items) + list(soup.find_all('tr'))

    out, seen = [], set()
    for item in items:
        if item.find('th'):
            continue
        raw = item.get_text(' ', strip=True)
        text = raw.lower()
        if any(x in text for x in IPR_SKIP):
            continue

        title_elem = item.find(['a', 'h5', 'h6', 'div', 'td'], class_=re.compile(r'title|item-name'))
        if not title_elem:
            cols = item.find_all('td')
            if cols:
                title_elem = cols[0]
        if not title_elem:
            title_elem = item.find('a')
        if not title_elem:
            continue
        title = title_elem.get_text(strip=True)
        if not title or len(title) < 5 or title.lower() in seen:
            continue
        seen.add(title.lower())

        if any(x in text for x in ['hak cipta', 'copyright', 'ciptaan']):
            cat = 'hakCipta'
        elif any(x in text for x in ['paten', 'patent']):
            cat = 'paten'
        else:
            cat = 'other'
        m = IPR_YEAR.search(raw)
        out.append({'title': title[:200], 'category': cat, 'year': m.group(1) if m else None})
    return out


def scrape_ipr(sinta_id):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 10: SCRAPING DATA HKI (HAK KEKAYAAN INTELEKTUAL)
    # -------------------------------------------------------------------------
    # Mengambil HKI (hak cipta, paten, lainnya) dari SINTA, SEMUA halaman.
    # Dulu hanya halaman pertama (maks. 10 item) yang terbaca sehingga HKI
    # banyak dosen terpotong. Endpoint dicoba 'iprs' lalu 'ipr'.
    # Output: dict jumlah per kategori + list {title, category, year}.
    # -------------------------------------------------------------------------
    items = []
    for view in ['iprs', 'ipr']:
        items, _ = scrape_with_pagination(sinta_id, view, parse_ipr_page)
        if items:
            break
    ipr = {'hakCipta': 0, 'paten': 0, 'other': 0, 'total': len(items), 'list': items}
    for it in items:
        ipr[it['category']] += 1
    return ipr

_EXISTING = None


def existing_sinta_index():
    """SINTA ID -> entri dosen dari semua sinta_data.json yang sudah ada (untuk --reuse).
    Dibuat SEKALI sebelum file mana pun ditimpa, supaya data dosen pindahan tidak hilang."""
    global _EXISTING
    if _EXISTING is not None:
        return _EXISTING
    index = {}
    for slug in os.listdir(PRODI_DIR):
        path = os.path.join(PRODI_DIR, slug, 'sinta_data.json')
        if not os.path.isfile(path):
            continue
        with open(path, encoding='utf-8') as f:
            for l in json.load(f).get('lecturers', []):
                prev = index.get(str(l.get('sintaId')))
                if not prev or (l.get('scrapedAt') or '') > (prev.get('scrapedAt') or ''):
                    index[str(l.get('sintaId'))] = l
    _EXISTING = index
    return index


def scrape_prodi(prodi_slug):
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 11: ORKESTRATOR SCRAPING PER PRODI
    # -------------------------------------------------------------------------
    # Fungsi utama yang mengkoordinasikan seluruh proses scraping untuk SATU prodi.
    # Alur kerja untuk setiap dosen:
    #   1. Load daftar dosen dari lecturers.json
    #   2. Scraping profil utama (foto, metrik, indeks)
    #   3. Scraping semua publikasi (Scopus, SINTA, GScholar, RAMA)
    #   4. Scraping penelitian + detail pendanaan
    #   5. Scraping pengabdian + detail pendanaan
    #   6. Scraping buku & HKI
    #   7. Hitung ringkasan dana per dosen (fundingSummary)
    # Setelah semua dosen selesai, hitung ringkasan prodi (prodiSummary)
    # dan simpan semua data ke file sinta_data.json prodi tersebut.
    # Jeda 2 detik antar dosen untuk menghindari rate-limiting SINTA.
    # -------------------------------------------------------------------------
    """Scrape all lecturers for a single prodi and save to per-prodi sinta_data.json"""
    reuse = '--reuse' in sys.argv
    existing = existing_sinta_index() if reuse else {}
    lecturers, prodi_name = load_lecturers(prodi_slug)
    if not lecturers:
        print(f"  No lecturers with sintaId found in {prodi_slug}")
        return None

    output_file = os.path.join(PRODI_DIR, prodi_slug, 'sinta_data.json')
    all_data = {
        'metadata': {
            'generatedAt': datetime.now().isoformat(),
            'source': 'SINTA 3',
            'version': '2.3',
            'prodi': prodi_name,
            'description': 'Data SINTA dengan detail pendanaan untuk akreditasi'
        },
        'lecturers': []
    }

    for lec in lecturers:
        old = existing.get(str(lec['sintaId']))
        if old:
            # --reuse: pakai data yang sudah ada (mis. dosen pindah prodi); hanya label prodi diperbarui
            print(f"  Reuse  {lec['name']} ({lec['sintaId']}) dari data {old.get('prodi')}")
            all_data['lecturers'].append({**old, 'name': lec['name'], 'prodi': lec['prodi']})
            continue
        print(f"  Scraping {lec['name']} ({lec['sintaId']})...")
        stats, photo = scrape_main_page(lec['sintaId'])
        docs = scrape_documents(lec['sintaId'])

        print(f"    - Scraping detailed research...")
        research, research_total = scrape_research_detailed(lec['sintaId'])
        print(f"    - Scraping detailed services...")
        services, services_total = scrape_services_detailed(lec['sintaId'])

        print(f"    - Scraping books...")
        books = scrape_list_items(lec['sintaId'], 'books')
        books_total = max(len(books), stats.get('book', 0))
        ipr = scrape_ipr(lec['sintaId'])

        docs['sinta']['total'] = max(docs['sinta']['total'], stats.get('garuda', 0))
        docs['scopus']['total'] = max(docs['scopus']['total'], stats.get('scopus', 0))
        docs['rama']['total'] = max(docs['rama']['total'], stats.get('rama', 0))
        research_total = max(research_total, stats.get('research', 0))
        services_total = max(services_total, stats.get('service', 0))

        total_research_funding = sum(r.get('fundingAmount', 0) for r in research)
        total_service_funding = sum(s.get('fundingAmount', 0) for s in services)

        all_data['lecturers'].append({
            'name': lec['name'],
            'sintaId': lec['sintaId'],
            'prodi': lec['prodi'],
            'photo': photo,
            'scrapedAt': datetime.now().isoformat(),
            'stats': stats,
            'documents': docs,
            'research': research,
            'researchTotal': research_total,
            'services': services,
            'servicesTotal': services_total,
            'books': books,
            'booksTotal': books_total,
            'ipr': ipr,
            'fundingSummary': {
                'totalResearchFunding': total_research_funding,
                'totalServiceFunding': total_service_funding,
                'totalFunding': total_research_funding + total_service_funding,
                'researchCount': len(research),
                'serviceCount': len(services)
            }
        })
        time.sleep(2)

    # Prodi-level summary
    summary = {
        'lecturerCount': len(all_data['lecturers']),
        'totalResearchFunding': sum(l['fundingSummary']['totalResearchFunding'] for l in all_data['lecturers']),
        'totalServiceFunding': sum(l['fundingSummary']['totalServiceFunding'] for l in all_data['lecturers']),
        'totalResearchCount': sum(l['fundingSummary']['researchCount'] for l in all_data['lecturers']),
        'totalServiceCount': sum(l['fundingSummary']['serviceCount'] for l in all_data['lecturers'])
    }
    if summary['lecturerCount'] > 0:
        summary['avgResearchFundingPerLecturer'] = summary['totalResearchFunding'] / summary['lecturerCount']
        summary['avgServiceFundingPerLecturer'] = summary['totalServiceFunding'] / summary['lecturerCount']
        summary['avgResearchCountPerLecturer'] = summary['totalResearchCount'] / summary['lecturerCount']
        summary['avgServiceCountPerLecturer'] = summary['totalServiceCount'] / summary['lecturerCount']
    all_data['prodiSummary'] = summary

    print(f"  Saving to {output_file}...")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_data, f, indent=2, ensure_ascii=False)

    return summary


def main():
    # -------------------------------------------------------------------------
    # TAHAP 2 - Fungsi 12: ENTRY POINT / TITIK MASUK PROGRAM
    # -------------------------------------------------------------------------
    # Fungsi yang pertama kali dijalankan saat script dipanggil dari terminal.
    # Mendukung dua mode:
    #   python scripts/sinta_scraper.py                   → scrape semua prodi
    #   python scripts/sinta_scraper.py sistem-informasi  → scrape 1 prodi saja
    #   ... --reuse  → dosen yang sudah punya data (di prodi mana pun) tidak di-scrape ulang;
    #                  dipakai setelah daftar dosen berubah (pindah homebase / dosen baru)
    # Urutan eksekusi:
    #   1. Deteksi prodi yang tersedia
    #   2. Login ke SINTA
    #   3. Jalankan scraping per prodi (memanggil scrape_prodi)
    #   4. Tampilkan SUMMARY akhir di terminal (jumlah dosen, total dana, rata-rata)
    # -------------------------------------------------------------------------
    prodi_folders = get_prodi_folders()
    if not prodi_folders:
        print("No prodi folders with lecturers.json found!")
        return

    # Allow filtering by prodi slug via CLI argument
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    target = args[0] if args else None
    if target:
        if target not in prodi_folders:
            print(f"Error: '{target}' not found. Available: {', '.join(prodi_folders)}")
            return
        prodi_folders = [target]

    # Login ke SINTA (wajib untuk pagination); dilewati bila --reuse dan semua dosen sudah punya data
    if '--reuse' in sys.argv:
        idx = existing_sinta_index()
        need = [l for slug in prodi_folders for l in load_lecturers(slug)[0] if str(l['sintaId']) not in idx]
        print(f"--reuse: {len(need)} dosen perlu di-scrape: {', '.join(l['name'] for l in need) or '-'}")
        if need:
            login_sinta()
    else:
        login_sinta()

    print("=" * 60)
    print("SINTA Scraper - Per Prodi")
    print(f"Target: {', '.join(prodi_folders)}")
    print("=" * 60)

    all_summaries = {}
    for slug in prodi_folders:
        print(f"\n{'='*60}")
        print(f"Prodi: {slug}")
        print(f"{'='*60}")
        summary = scrape_prodi(slug)
        if summary:
            all_summaries[slug] = summary

    # Print overall summary
    print("\n" + "=" * 60)
    print("SUMMARY PER PRODI (untuk Akreditasi)")
    print("=" * 60)
    for slug, data in all_summaries.items():
        print(f"\n{slug}:")
        print(f"  Jumlah Dosen: {data['lecturerCount']}")
        print(f"  Total Dana Penelitian: Rp {data['totalResearchFunding']:,.0f}")
        print(f"  Total Dana Pengabdian: Rp {data['totalServiceFunding']:,.0f}")
        print(f"  Rata-rata Penelitian/Dosen: {data.get('avgResearchCountPerLecturer', 0):.2f}")
        print(f"  Rata-rata Pengabdian/Dosen: {data.get('avgServiceCountPerLecturer', 0):.2f}")

    print("\nDONE!")

if __name__ == "__main__":
    main()
