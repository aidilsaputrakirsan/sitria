"""
Sinkron publikasi dosen FSTI dari OpenAlex (https://openalex.org), lalu gabungkan
dengan daftar karya SINTA menjadi satu daftar karya unik per prodi.

    source .venv/bin/activate
    python scripts/openalex_sync.py                 # semua prodi (pakai cache OpenAlex bila ada)
    python scripts/openalex_sync.py sistem-informasi
    python scripts/openalex_sync.py --refresh       # unduh ulang karya ITK dari OpenAlex

Alur:
  1. fetch  : semua karya berafiliasi ITK (I4210113440) → cache/openalex_itk_works.json
  2. match  : cocokkan dosen SITRIA ↔ penulis OpenAlex (nama + bukti judul yang sama di SINTA)
  3. merge  : gabung karya SINTA + OpenAlex → src/data/prodi/<slug>/publications.json

Aturan penggabungan (lihat docs/PANDUAN_DATA.md bagian OpenAlex):
  - DOI sama → karya sama
  - tanpa DOI → judul dinormalisasi; judul Scholar yang terpotong "…" dicocokkan sebagai awalan
  - kemiripan judul ≥ 0.92 dan tahun selisih ≤ 1 → karya sama
  - sitasi TIDAK dijumlahkan antar-sumber; OpenAlex punya kolom sitasinya sendiri

Override manual (opsional) di src/data/shared/openalex_overrides.json:
  { "<sintaId>": { "include": ["A123..."], "exclude": ["A456..."] } }
"""

import json
import re
import sys
import time
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
PRODI_DIR = ROOT / "src/data/prodi"
SHARED_DIR = ROOT / "src/data/shared"
CACHE = ROOT / "cache/openalex_itk_works.json"
ITK = "I4210113440"
API = "https://api.openalex.org/works"
# User-Agent generik (tanpa email/identitas pribadi)
HEADERS = {"User-Agent": "SITRIA-dashboard/1.0 (academic dashboard)"}

SELECT = ",".join([
    "id", "doi", "title", "publication_year", "type", "cited_by_count",
    "open_access", "primary_location", "authorships", "primary_topic",
])


# ───────────────────────── util teks ─────────────────────────
def strip_accents(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


def fix_mojibake(t):
    """Perbaiki teks UTF-8 yang terbaca sebagai Latin-1/CP1252 (bisa berlapis): StudentsÃ¢â¬â¢ → Students’."""
    for _ in range(3):
        if not re.search(r"[ÃÂâ][\x80-\xbf\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192\u02c6\u02dc\u2013-\u203a\u20ac\u2122]", t):
            break
        for enc in ("cp1252", "latin-1"):
            try:
                t = t.encode(enc).decode("utf-8")
                break
            except (UnicodeEncodeError, UnicodeDecodeError):
                continue
        else:
            break
    return t


def norm_title(t):
    t = fix_mojibake(t or "")
    t = re.sub(r"[ÃÂâ¢¬€™‚„]+", " ", t)         # sisa mojibake berlapis yang tak bisa dipulihkan
    t = re.sub(r"â[\x80-\x9f]*|[\x80-\x9f]", " ", t)   # mojibake dari SINTA: âOJEK GTâ → OJEK GT
    t = strip_accents(t.lower())
    t = re.sub(r"<[^>]+>", " ", t)             # tag HTML (mis. <i>) dari OpenAlex
    t = t.replace("…", " ").replace("...", " ")
    t = re.sub(r"[^a-z0-9]+", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return re.sub(r"^the (?=\w+ )", "", t)     # OpenAlex kadang menambah "The " di depan judul Indonesia


# Bukan karya ilmiah: halaman depan prosiding, ralat, dsb.
NOT_A_WORK = re.compile(
    r"^(peer[- ]?review statements?|preface|foreword|front ?matter|back ?matter|table of contents|"
    r"(organi[sz]ing )?committees?|editorial board|list of (participants|reviewers)|author index|"
    r"conference organizers?|title page|cover)\b", re.I)
SKIP_TYPES = {"paratext", "erratum", "retraction", "peer-review", "supplementary-materials"}


TITLES = {"dr", "ir", "prof", "drs", "st", "mt", "mkom", "msc", "phd", "se", "mm", "ssi", "msi", "skom",
          "mcs", "meng", "ma", "mba", "spd", "mpd", "m", "s", "h"}


def name_tokens(name):
    n = strip_accents((name or "").lower())
    n = n.split(",")[0]                         # buang gelar di belakang koma
    toks = [t for t in re.split(r"[^a-z]+", n) if t and t not in TITLES]
    return toks


def name_match(a, b):
    """Skor 0..1 kecocokan dua nama orang (toleran inisial & urutan)."""
    ta, tb = name_tokens(a), name_tokens(b)
    if not ta or not tb:
        return 0.0
    full_a = {t for t in ta if len(t) > 1}
    full_b = {t for t in tb if len(t) > 1}
    common = full_a & full_b
    if not common:
        return 0.0
    # setiap token pendek (inisial) di satu sisi harus cocok dengan awalan token di sisi lain
    def initials_ok(x, y):
        for t in x:
            if len(t) == 1 and not any(u.startswith(t) for u in y):
                return False
        return True
    if not (initials_ok(ta, tb) and initials_ok(tb, ta)):
        return 0.0
    return len(common) / max(1, min(len(full_a), len(full_b)))


# ───────────────────────── 1. fetch ─────────────────────────
def fetch_itk_works(refresh=False):
    if CACHE.exists() and not refresh:
        return json.loads(CACHE.read_text())
    CACHE.parent.mkdir(exist_ok=True)
    # Paginasi `page=` (tanpa API key; maks. 10.000 hasil). Paginasi `cursor` kini butuh API key.
    works, page, total = [], 1, None
    while total is None or len(works) < total:
        for attempt in range(4):
            r = requests.get(API, headers=HEADERS, timeout=60, params={
                "filter": f"authorships.institutions.id:{ITK}",
                "select": SELECT, "per-page": 200, "page": page, "sort": "publication_year:desc",
            })
            if r.status_code in (429, 500, 502, 503):
                time.sleep(2 ** attempt)
                continue
            r.raise_for_status()
            break
        d = r.json()
        total = min(d["meta"]["count"], 10_000)
        if not d["results"]:
            break
        works += d["results"]
        print(f"  halaman {page}: {len(works)} / {total}", end="\r")
        page += 1
        time.sleep(0.2)
    # buang duplikat bila urutan bergeser antar-halaman
    works = list({w["id"]: w for w in works}.values())
    print()
    CACHE.write_text(json.dumps(works, ensure_ascii=False))
    return works



# ───────────────────────── 2. match ─────────────────────────
def strict_name_match(lecturer, candidate):
    """
    True bila nama penulis di karya OpenAlex adalah dosen ini.
      - nama 1 kata ("Adam", "Winarni"): kandidat hanya boleh berisi kata itu (boleh berulang: "Adam Adam")
      - nama ≥2 kata: semua kata panjang di nama yang lebih pendek ada di nama lain, minimal 2 kata sama,
        dan inisial harus cocok ("M. Ihsan Alfani Putera" = "Muhammad Ihsan Alfani Putera")
    """
    ta, tb = name_tokens(lecturer), name_tokens(candidate)
    fa, fb = {t for t in ta if len(t) > 1}, {t for t in tb if len(t) > 1}
    if not fa or not fb:
        return False
    if len(fa) == 1 or len(fb) == 1:
        return fa == fb and len({t for t in ta if len(t) == 1} | {t for t in tb if len(t) == 1}) == 0
    short, long_ = (fa, fb) if len(fa) <= len(fb) else (fb, fa)
    if not short <= long_ or len(short & long_) < 2:
        return False
    return name_match(lecturer, candidate) > 0


def same_title(a, b):
    """a, b sudah dinormalisasi. Judul Scholar sering terpotong → cocokkan sebagai awalan."""
    if not a or not b:
        return False
    if a == b or a.replace(" ", "") == b.replace(" ", ""):
        return True
    short, long_ = (a, b) if len(a) <= len(b) else (b, a)
    if len(short) >= 30 and (long_.startswith(short)
                             or SequenceMatcher(None, short, long_[:len(short)]).ratio() >= 0.95):
        return True   # judul terpotong (Scholar "…")
    if abs(len(a) - len(b)) > 0.3 * max(len(a), len(b)):
        return False
    return SequenceMatcher(None, a, b).ratio() >= 0.92


class TitleIndex:
    """Pencarian judul cepat lewat dua kunci (2 kata pertama, 12 huruf pertama tanpa spasi), lalu cek detail."""
    def __init__(self):
        self.buckets = {}

    @staticmethod
    def keys(t):
        words = [re.sub(r"\d", "", w) for w in t.split()]
        return {"w:" + " ".join(words[:2]), "c:" + re.sub(r"[\d ]", "", t)[:12],
                "m:" + " ".join(words[1:4]), "n:" + " ".join(words[2:5])}   # tahan salah ketik di kata awal

    def add(self, t, item):
        for k in self.keys(t):
            self.buckets.setdefault(k, []).append((t, item))

    def find(self, t):
        for k in self.keys(t):
            for cand, item in self.buckets.get(k, []):
                if same_title(t, cand):
                    return item
        return None


def sinta_docs(lec):
    """Karya dosen dari SINTA: [{title, year, sources:set, category}]."""
    d = lec.get("documents") or {}
    out = []
    for x in d.get("list") or []:
        cat = x.get("category") or ""
        src = "scopus" if cat.lower().startswith("scopus") else "scholar" if "scholar" in cat.lower() else "garuda" if "garuda" in cat.lower() else "sinta"
        out.append({"title": x["title"], "year": x.get("year"), "source": src, "category": cat})
    for x in (d.get("scopus") or {}).get("scopusList") or []:
        out.append({"title": x["title"], "year": x.get("year"), "source": "scopus", "category": f"Scopus {x.get('q') or 'No-Q'}"})
    for x in (d.get("sinta") or {}).get("sintaList") or []:
        out.append({"title": x["title"], "year": x.get("year"), "source": "sinta", "category": f"SINTA {x.get('rank') or ''}".strip()})
    for x in (d.get("googlescholar") or {}).get("list") or []:
        out.append({"title": x["title"], "year": x.get("year"), "source": "scholar", "category": "Google Scholar"})
    return [o for o in out if o["title"]]


def match_lecturer(lec, works, overrides):
    """Kembalikan (daftar (work, authorship), info) karya OpenAlex milik dosen ini."""
    ov = overrides.get(str(lec.get("sintaId")), {})
    include, exclude = set(ov.get("include", [])), set(ov.get("exclude", []))
    sinta_idx = TitleIndex()
    for doc in sinta_docs(lec):
        sinta_idx.add(norm_title(doc["title"]), True)

    # kandidat per author id: karya yang NAMA DI KARYANYA cocok dengan dosen
    by_author = {}
    for w in works:
        for a in w["authorships"]:
            aid = short_id((a.get("author") or {}).get("id"))
            if not aid:
                continue
            if aid in exclude:
                continue
            names = [(a.get("author") or {}).get("display_name") or "", a.get("raw_author_name") or ""]
            if aid in include or any(strict_name_match(lec["name"], n) for n in names if n):
                by_author.setdefault(aid, []).append((w, a))

    accepted, evidence = [], {}
    for aid, items in by_author.items():
        hits = sum(1 for w, _ in items if sinta_idx.find(norm_title(w["title"] or "")))
        evidence[aid] = hits
        if aid in include or hits > 0:
            accepted.append(aid)
    confidence = "judul" if any(evidence[a] for a in accepted) else ("manual" if accepted else None)
    # Tanpa bukti judul (judul SINTA biasanya karya lama sebelum di ITK): terima akun yang
    # NAMA LENGKAPNYA IDENTIK (≥2 kata, tanpa kata tambahan) dengan dosen. Ditandai "nama"
    # agar terlihat di UI dan bisa dikoreksi lewat openalex_overrides.json (exclude).
    if not accepted:
        full = {t for t in name_tokens(lec["name"]) if len(t) > 1}
        def exact(aid):
            return any({t for t in name_tokens(n) if len(t) > 1} == full and not any(len(t) == 1 for t in name_tokens(n))
                       for w, a in by_author[aid]
                       for n in ((a.get("author") or {}).get("display_name") or "", a.get("raw_author_name") or "") if n)
        if len(full) >= 2:
            accepted = [aid for aid in by_author if exact(aid)]
            if accepted:
                confidence = "nama"
    candidates = sorted(a for a in by_author if a not in accepted)

    seen, mine = set(), []
    for aid in accepted:
        for w, a in by_author[aid]:
            if w["id"] not in seen:
                seen.add(w["id"])
                mine.append((w, a))
    mine = [(w, a) for w, a in mine
            if w.get("type") not in SKIP_TYPES and not NOT_A_WORK.match((w.get("title") or "").strip())
            # volume prosiding (dosen sebagai editor), bukan makalah
            and not (w.get("type") == "book" and re.search(r"conference|proceedings|prosiding", w.get("title") or "", re.I))]
    info = {
        "openalexIds": sorted(accepted),
        "pendingIds": candidates if not accepted else [],
        "confidence": confidence,                       # judul | nama | manual | None
        "titleEvidence": sum(evidence.get(a, 0) for a in accepted),
    }
    return mine, info


# ───────────────────────── 3. merge ─────────────────────────
SOURCE_ORDER = ["scopus", "sinta", "garuda", "scholar", "openalex"]


def short_id(url):
    return (url or "").rsplit("/", 1)[-1]


def oa_record(w):
    loc = w.get("primary_location") or {}
    src = loc.get("source") or {}
    ext_inst, countries = set(), set()
    for a in w["authorships"]:
        for inst in a.get("institutions") or []:
            if short_id(inst.get("id")) != ITK and inst.get("display_name"):
                ext_inst.add(inst["display_name"])
            if inst.get("country_code"):
                countries.add(inst["country_code"])
    topic = w.get("primary_topic") or {}
    return {
        "title": re.sub(r"<[^>]+>", "", w.get("title") or "").strip(),
        "year": w.get("publication_year"),
        "doi": (w.get("doi") or "").replace("https://doi.org/", "") or None,
        "openalexId": short_id(w["id"]),
        "type": w.get("type"),
        "venue": src.get("display_name"),
        "citedByOpenAlex": w.get("cited_by_count") or 0,
        "openAccess": (w.get("open_access") or {}).get("oa_status"),
        "topic": topic.get("display_name"),
        "field": (topic.get("field") or {}).get("display_name"),
        "authorCount": len(w["authorships"]),
        "partners": sorted(ext_inst)[:12],
        "countries": sorted(countries),
    }


def build_prodi(slug, works, overrides, log):
    sinta_path = PRODI_DIR / slug / "sinta_data.json"
    if not sinta_path.exists():
        return None
    lecturers = json.loads(sinta_path.read_text())["lecturers"]

    entries = []            # karya unik
    by_doi, idx = {}, TitleIndex()
    lec_info = {}

    def upsert(rec, source, sinta_id, category=None):
        t = norm_title(rec["title"])
        if not t:
            return
        e = by_doi.get(rec.get("doi")) if rec.get("doi") else None
        if e is None:
            e = idx.find(t)
            # Judul identik = karya sama (OpenAlex kadang mencatat tahun terbit ulang).
            # Judul hanya MIRIP + tahun beda > 1 → anggap karya berbeda.
            if (e and SequenceMatcher(None, norm_title(e["title"]), t).ratio() < 0.97
                    and rec.get("year") and e.get("year")
                    and abs(int(e["year"]) - int(rec["year"])) > 1):
                e = None
        if e is None:
            e = {"title": fix_mojibake(rec["title"]), "year": None, "doi": None, "sources": [], "categories": [], "authors": []}
            entries.append(e)
            idx.add(t, e)
        # OpenAlex lebih lengkap & rapi → isi field yang masih kosong
        for k, v in rec.items():
            if v not in (None, "", []) and e.get(k) in (None, "", []):
                e[k] = v
        if source == "openalex":
            e["title"] = rec["title"] or e["title"]   # judul OpenAlex tidak terpotong
        if rec.get("doi"):
            by_doi[rec["doi"]] = e
        if source not in e["sources"]:
            e["sources"].append(source)
        if category and category not in e["categories"]:
            e["categories"].append(category)
        if sinta_id not in e["authors"]:
            e["authors"].append(sinta_id)

    for lec in lecturers:
        sid = str(lec["sintaId"])
        for doc in sinta_docs(lec):
            y = doc.get("year")
            upsert({"title": doc["title"], "year": int(y) if str(y or "").isdigit() else None},
                   doc["source"], sid, doc["category"])
        mine, info = match_lecturer(lec, works, overrides)
        for w, _ in mine:
            upsert(oa_record(w), "openalex", sid)
        info["openalexWorks"] = len(mine)
        lec_info[sid] = info
        if info["confidence"] == "nama":
            log.append(f"  • {slug}: {lec['name']} (sintaId {sid}) → dicocokkan dari nama lengkap: "
                       f"{', '.join(info['openalexIds'])} ({len(mine)} karya)")
        if info["pendingIds"]:
            log.append(f"  ⚠ {slug}: {lec['name']} (sintaId {sid}) → kandidat {', '.join(info['pendingIds'])}")

    for e in entries:
        e["sources"].sort(key=SOURCE_ORDER.index)
        e["onlyOpenAlex"] = e["sources"] == ["openalex"]
    entries.sort(key=lambda e: (-(e.get("year") or 0), e["title"].lower()))

    return {
        "metadata": {
            "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "sources": "SINTA (sinta_data.json) + OpenAlex (institusi ITK I4210113440)",
            "rules": "DOI sama, atau judul ternormalisasi sama/awalan/≥0.92 mirip dengan tahun selisih ≤1",
        },
        "lecturers": lec_info,
        "works": entries,
    }


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    works = fetch_itk_works(refresh="--refresh" in sys.argv)
    print(f"OpenAlex: {len(works)} karya berafiliasi ITK")
    ov_path = SHARED_DIR / "openalex_overrides.json"
    overrides = json.loads(ov_path.read_text()) if ov_path.exists() else {}
    slugs = args or sorted(p.name for p in PRODI_DIR.iterdir() if (p / "sinta_data.json").exists())
    log = []
    for slug in slugs:
        out = build_prodi(slug, works, overrides, log)
        if not out:
            print(f"– {slug}: belum ada sinta_data.json, dilewati")
            continue
        (PRODI_DIR / slug / "publications.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
        ws = out["works"]
        both = sum(1 for w in ws if "openalex" in w["sources"] and len(w["sources"]) > 1)
        only = sum(1 for w in ws if w["onlyOpenAlex"])
        print(f"✓ {slug}: {len(ws)} karya unik · {both} terkonfirmasi SINTA+OpenAlex · {only} hanya di OpenAlex")
    if log:
        print("\nPerlu dicek (tanpa judul yang sama di SINTA). Cek akun di https://openalex.org/authors/<id>;\n"
              "koreksi lewat src/data/shared/openalex_overrides.json (include / exclude):")
        print("\n".join(log))
    print("\nLanjut: npm run upload-data")


if __name__ == "__main__":
    if "--fetch-only" in sys.argv:
        print(len(fetch_itk_works(refresh="--refresh" in sys.argv)), "karya ITK di cache")
    else:
        main()
