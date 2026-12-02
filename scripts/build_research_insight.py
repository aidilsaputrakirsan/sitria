"""
Peta & Arah Riset FSTI (AI) → src/data/shared/research_insight.json
=====================================================================
Menggantikan build_roadmap.py (topik & narasi yang dulu ditulis manual).

    source .venv/bin/activate
    python scripts/build_research_insight.py              # pakai taksonomi tersimpan, klasifikasi judul baru saja
    python scripts/build_research_insight.py --retaxonomy # susun ulang tema dari nol (mis. awal tahun / roadmap baru)
    OPENROUTER_FAKE=true python scripts/build_research_insight.py   # uji alur tanpa API & biaya
    npm run upload-data

Jalankan SETELAH sinta_scraper.py dan openalex_sync.py.

Tahapan
  1. Kumpulkan karya unik FSTI: penelitian & PkM (SINTA) + publikasi (publications.json)
  2. Taksonomi  : AI menyusun 10-14 tema dari seluruh judul, tiap tema dipetakan ke
                  pilar Roadmap FSTI 2025-2029 dan fokus riset ITK (roadmap_refs.py).
                  Disimpan di cache/ai_insight/taxonomy.json agar stabil antar-run.
  3. Klasifikasi: tiap judul → satu tema (batch paralel, di-cache per judul).
  4. Statistik  : DIHITUNG KODE (bukan AI) — jumlah per tema/tahun, dosen kunci, cakupan pilar.
  5. Narasi     : per cakupan (FSTI, jurusan, prodi) AI menulis ringkasan, kekuatan, celah,
                  dan rekomendasi arah riset. Setiap rekomendasi wajib menyebut ID judul
                  sebagai bukti + calon tim; ID yang tidak ada di data dibuang.

Prinsip: angka dari kode, AI hanya mengelompokkan & menarasikan. Hasil tetap ditandai
"disusun dengan bantuan AI" di UI.
"""

import hashlib
import json
import re
import sys
import time
import unicodedata
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ai_client  # noqa: E402
from roadmap_refs import REFERENCES  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
PRODI_DIR = ROOT / "src/data/prodi"
OUT = ROOT / "src/data/shared/research_insight.json"
CACHE_DIR = ROOT / "cache/ai_insight"
TAXONOMY_CACHE = CACHE_DIR / "taxonomy.json"
CLASS_CACHE = CACHE_DIR / "classification.json"

TS = int(time.strftime("%Y"))
YEAR_MIN = 2018
BATCH = 120
KIND_LABEL = {"R": "penelitian", "K": "pkm", "P": "publikasi"}

JURUSAN = {
    "jteib": "Jurusan Teknik Elektro, Informatika, dan Bisnis",
    "jsad": "Jurusan Sains dan Analitika Data",
}


# ───────────────────────── util ─────────────────────────
def norm(t):
    t = unicodedata.normalize("NFKD", (t or "").lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def year_of(y):
    y = str(y or "")
    return int(y) if y.isdigit() and YEAR_MIN - 10 <= int(y) <= TS + 1 else None


def h(s):
    return hashlib.sha1(s.encode()).hexdigest()[:12]


# ───────────────────────── 1. data ─────────────────────────
def collect():
    prodi_meta, lecturers, items = {}, {}, {}

    def add(kind, title, year, sid, prodi, extra=None):
        title = (title or "").strip()
        if len(norm(title)) < 8:
            return
        key = f"{kind}|{norm(title)}|{year or ''}"
        it = items.get(key)
        if not it:
            it = items[key] = {"kind": kind, "title": title, "year": year, "lecturers": [], "prodi": []}
            if extra:
                it.update(extra)
        if sid and sid not in it["lecturers"]:
            it["lecturers"].append(sid)
        if prodi not in it["prodi"]:
            it["prodi"].append(prodi)

    for d in sorted(PRODI_DIR.iterdir()):
        sp = d / "sinta_data.json"
        if not sp.exists():
            continue
        cfg = json.loads((d / "lecturers.json").read_text()) if (d / "lecturers.json").exists() else {}
        jur = cfg.get("jurusan") or ""
        # lecturers.json menyimpan NAMA jurusan; samakan ke slug (jteib / jsad)
        jslug = next((k for k, v in JURUSAN.items() if jur and jur in v), None)
        prodi_meta[d.name] = {"name": cfg.get("name", d.name), "jurusan": jslug}
        for lec in json.loads(sp.read_text())["lecturers"]:
            sid = str(lec["sintaId"])
            lecturers[sid] = {"name": lec["name"].split(",")[0].strip(), "prodi": d.name}
            for r in lec.get("research") or []:
                add("R", r.get("title"), year_of(r.get("year")), sid, d.name)
            for r in lec.get("services") or []:
                add("K", r.get("title"), year_of(r.get("year")), sid, d.name)
        pp = d / "publications.json"
        if pp.exists():
            for w in json.loads(pp.read_text())["works"]:
                for sid in w["authors"]:
                    add("P", w["title"], year_of(w.get("year")), sid, d.name,
                        {"doi": w.get("doi"), "venue": w.get("venue")})

    # ID pendek & stabil per jenis (urut tahun lalu judul)
    out, counters = [], Counter()
    for it in sorted(items.values(), key=lambda x: (x["kind"], -(x["year"] or 0), norm(x["title"]))):
        counters[it["kind"]] += 1
        it["id"] = f"{it['kind']}{counters[it['kind']]}"
        out.append(it)
    return prodi_meta, lecturers, out


# ───────────────────────── 2. taksonomi ─────────────────────────
def frame_text():
    fsti, itk = REFERENCES["FSTI"], REFERENCES["ITK"]
    lines = [f"Roadmap FSTI {fsti['validFrom']}-{fsti['validTo']} ({fsti['reference']}) — 4 pilar:"]
    for code, c in fsti["categories"].items():
        lines.append(f"  {code}: {c['name']} (flagship: {c.get('flagship', '-')})")
    lines.append(f"Fokus riset ITK ({itk['reference']}):")
    for code, c in itk["categories"].items():
        lines.append(f"  {code}: {c['name']}")
    return "\n".join(lines)


def fake_taxonomy(_m):
    fsti = REFERENCES["FSTI"]["categories"]
    themes = [{"code": f"T{i:02d}", "name": f"[Fake] {c['name']}", "description": "Tema tiruan (mode fake).",
               "pillar": code, "itkFocus": [], "keywords": c["name"].lower().split()[:4]}
              for i, (code, c) in enumerate(fsti.items(), 1)]
    themes.append({"code": "T05", "name": "[Fake] Sains & Matematika Dasar", "description": "Tema tiruan.",
                   "pillar": None, "itkFocus": [], "keywords": ["model", "analisis", "metode"]})
    return {"themes": themes}


def build_taxonomy(items):
    sample = [it for it in items if it["kind"] in "RK"] + [it for it in items if it["kind"] == "P"]
    listing = "\n".join(f"{it['kind']}|{it['year'] or '-'}|{it['title'][:160]}" for it in sample)
    sys_msg = (
        "Anda analis riset senior di Fakultas Sains dan Teknologi Informasi (FSTI), Institut Teknologi Kalimantan. "
        "Tugas Anda menyusun peta TEMA riset dari judul karya dosen. Jawab dalam Bahasa Indonesia, hanya JSON."
    )
    user = f"""Kerangka acuan resmi (WAJIB dipakai untuk memetakan tema):
{frame_text()}

Di bawah ini {len(sample)} judul karya dosen FSTI (format: jenis|tahun|judul; R=penelitian, K=pengabdian, P=publikasi).

Susun 10-14 TEMA yang:
- mencakup sebagian besar judul, saling lepas, dan cukup spesifik untuk ditindaklanjuti pimpinan
  (contoh baik: "Analitik Data Kesehatan & Epidemiologi"; contoh buruk: "Teknologi" atau "Penelitian Umum"),
- masing-masing dipetakan ke SATU pilar FSTI (P1-P4) bila relevan, atau null bila memang di luar 4 pilar
  (mis. sains/matematika murni) — jangan dipaksakan,
- menyebut 0-3 kode fokus riset ITK yang relevan.

Format JSON:
{{"themes":[{{"code":"T01","name":"...","description":"1 kalimat","pillar":"P1|P2|P3|P4|null","itkFocus":["SG-PS"],"keywords":["kata kunci khas", "..."]}}]}}

JUDUL:
{listing}"""
    data = ai_client.chat_json([{"role": "system", "content": sys_msg}, {"role": "user", "content": user}],
                               feature="insight_taxonomy", temperature=0.2, max_tokens=6000, fake=fake_taxonomy)
    themes = []
    valid_p = set(REFERENCES["FSTI"]["categories"])
    valid_itk = set(REFERENCES["ITK"]["categories"])
    for i, t in enumerate(data.get("themes") or [], 1):
        if not t.get("name"):
            continue
        p = t.get("pillar")
        themes.append({
            "code": f"T{i:02d}",
            "name": t["name"].strip(),
            "description": (t.get("description") or "").strip(),
            "pillar": p if p in valid_p else None,
            "itkFocus": [c for c in (t.get("itkFocus") or []) if c in valid_itk],
            "keywords": [k for k in (t.get("keywords") or []) if isinstance(k, str)][:8],
        })
    if len(themes) < 4:
        raise ai_client.AiError(f"Taksonomi terlalu sedikit ({len(themes)} tema), coba ulangi.")
    return {"generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S"), "model": ai_client.MODEL, "themes": themes}


# ───────────────────────── 3. klasifikasi ─────────────────────────
def classify(items, taxonomy):
    themes = taxonomy["themes"]
    codes = {t["code"] for t in themes} | {"T00"}
    tax_hash = h(json.dumps([[t["code"], t["name"]] for t in themes]))
    cache = json.loads(CLASS_CACHE.read_text()) if CLASS_CACHE.exists() else {}
    cache = cache if cache.get("_tax") == tax_hash else {"_tax": tax_hash}

    todo = [it for it in items if h(it["kind"] + norm(it["title"])) not in cache]
    theme_list = "\n".join(f"{t['code']}: {t['name']} — {t['description']}" for t in themes)
    theme_list += "\nT00: Lainnya (tidak cocok dengan tema mana pun)"

    def fake_cls(msgs):
        text = msgs[-1]["content"]
        out = {}
        for line in text.splitlines():
            m = re.match(r"^(\w+)\|", line)
            if m:
                tid = m.group(1)
                best = next((t["code"] for t in themes if any(k in line.lower() for k in t["keywords"])), "T00")
                out[tid] = best
        return {"a": out}

    def run(batch):
        listing = "\n".join(f"{it['id']}|{it['title'][:200]}" for it in batch)
        user = f"""Klasifikasikan tiap judul ke SATU kode tema berikut:
{theme_list}

Balas JSON {{"a": {{"<id>": "<kode tema>"}}}} untuk SEMUA id di bawah, tanpa penjelasan.

{listing}"""
        data = ai_client.chat_json([{"role": "user", "content": user}], feature="insight_classify",
                                   temperature=0, max_tokens=4000, fake=fake_cls)
        return batch, data.get("a") or {}

    batches = [todo[i:i + BATCH] for i in range(0, len(todo), BATCH)]
    if batches:
        print(f"  klasifikasi {len(todo)} judul baru dalam {len(batches)} batch…")
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(run, b) for b in batches]
        for n, f in enumerate(as_completed(futs), 1):
            batch, ans = f.result()
            for it in batch:
                code = ans.get(it["id"])
                cache[h(it["kind"] + norm(it["title"]))] = code if code in codes else "T00"
            print(f"    batch {n}/{len(batches)} selesai", end="\r")
    if batches:
        print()
    CLASS_CACHE.parent.mkdir(parents=True, exist_ok=True)
    CLASS_CACHE.write_text(json.dumps(cache, ensure_ascii=False))
    for it in items:
        it["theme"] = cache.get(h(it["kind"] + norm(it["title"])), "T00")


# ───────────────────────── 4. statistik (kode) ─────────────────────────
def scope_stats(items, themes, lecturers, prodi_meta):
    recent = set(range(TS - 2, TS + 1))
    prev = set(range(TS - 5, TS - 2))
    by_theme = defaultdict(list)
    for it in items:
        by_theme[it["theme"]].append(it)
    out = []
    for t in themes + [{"code": "T00", "name": "Lainnya", "pillar": None}]:
        its = by_theme.get(t["code"], [])
        lec = Counter(sid for it in its for sid in it["lecturers"])
        out.append({
            "code": t["code"], "name": t["name"], "pillar": t.get("pillar"),
            "total": len(its),
            "recent": sum(1 for it in its if it["year"] in recent),
            "previous": sum(1 for it in its if it["year"] in prev),
            "byKind": {KIND_LABEL[k]: sum(1 for it in its if it["kind"] == k) for k in "RKP"},
            "topLecturers": [{"sintaId": sid, "name": lecturers[sid]["name"],
                              "prodi": prodi_meta[lecturers[sid]["prodi"]]["name"], "count": c}
                             for sid, c in lec.most_common(5) if sid in lecturers],
            "sample": [f"{it['id']}|{it['year'] or '-'}|{it['title'][:140]}"
                       for it in sorted(its, key=lambda x: -(x["year"] or 0))[:8]],
        })
    return out


# ───────────────────────── 5. narasi ─────────────────────────
def fake_narrative(stats):
    def f(_m):
        top = sorted([s for s in stats if s["code"] != "T00"], key=lambda s: -s["recent"])
        return {
            "summary": "[Fake] Ringkasan tiruan untuk menguji alur. Jalankan tanpa OPENROUTER_FAKE untuk analisis sungguhan.",
            "strengths": [{"theme": s["code"], "reason": "[Fake] Volume tinggi 3 tahun terakhir."} for s in top[:2]],
            "gaps": [{"area": "[Fake] Pilar dengan karya paling sedikit", "pillar": "P4", "reason": "[Fake] Contoh celah."}],
            "recommendations": [{
                "title": f"[Fake] Perkuat {s['name']}", "description": "[Fake] Contoh rekomendasi.",
                "rationale": "[Fake] Contoh alasan.", "themes": [s["code"]], "pillar": s["pillar"],
                "evidence": [x.split("|")[0] for x in s["sample"][:3]],
                "team": [l["sintaId"] for l in s["topLecturers"][:3]], "horizon": "1-2 tahun",
            } for s in top[:3]],
            "downstream": "[Fake] Contoh catatan hilirisasi riset ke PkM.",
        }
    return f


def build_narrative(scope_label, stats, themes, lecturers_in_scope, all_items_ids, lecturer_ids, total_items):
    theme_lines = []
    for s in stats:
        if not s["total"]:
            continue
        theme_lines.append(
            f"- {s['code']} {s['name']} | pilar {s['pillar'] or '-'} | total {s['total']} "
            f"(penelitian {s['byKind']['penelitian']}, PkM {s['byKind']['pkm']}, publikasi {s['byKind']['publikasi']}) | "
            f"{TS - 2}-{TS}: {s['recent']} vs {TS - 5}-{TS - 3}: {s['previous']} | "
            f"dosen kunci: {', '.join(f'{l['name']} [{l['sintaId']}, {l['prodi']}] ({l['count']})' for l in s['topLecturers'])}\n"
            f"  contoh: " + " ; ".join(s["sample"]))
    pillar_cov = Counter()
    for s in stats:
        pillar_cov[s["pillar"] or "di luar pilar"] += s["recent"]

    sys_msg = ("Anda analis kebijakan riset untuk pimpinan FSTI ITK. Tulis dalam Bahasa Indonesia yang lugas dan "
               "profesional. HANYA gunakan angka & fakta yang diberikan; jangan mengarang angka, nama, hibah, atau "
               "kebijakan eksternal yang tidak disebut. Di teks yang dibaca manusia (summary, reason, area, title, "
               "description, rationale, downstream) SEBUT NAMA TEMA, jangan kode Txx; kode hanya untuk field "
               "\"theme\"/\"themes\". Jawab hanya JSON.")
    user = f"""Cakupan: {scope_label}. Tahun berjalan (TS) = {TS}. Total karya unik dalam cakupan: {total_items}.

Kerangka acuan:
{frame_text()}

Karya {TS - 2}-{TS} per pilar FSTI: {dict(pillar_cov)}

Tema riset (statistik dihitung sistem):
{chr(10).join(theme_lines)}

Buat analisis untuk pimpinan dengan format JSON:
{{
 "summary": "3-4 kalimat: profil riset cakupan ini, tema dominan, arah tren",
 "strengths": [{{"theme":"Txx","reason":"1 kalimat berbasis angka di atas"}}],          // 2-4 item
 "gaps": [{{"area":"...","pillar":"P1|P2|P3|P4|null","reason":"mengapa ini celah terhadap roadmap"}}],  // 1-3 item
 "recommendations": [{{
    "title":"arah riset yang konkret & bisa dijadikan skema/hibah",
    "description":"2 kalimat: apa yang dikerjakan",
    "rationale":"mengapa cocok untuk masa depan: kaitkan dengan pilar/flagship roadmap & kekuatan yang ada",
    "themes":["Txx"], "pillar":"Px|null",
    "evidence":["ID judul pendukung dari contoh di atas, 2-4 buah"],
    "team":["sintaId dosen dari daftar dosen kunci, 2-4 orang, utamakan lintas prodi bila relevan"],
    "horizon":"1-2 tahun|3-5 tahun"
 }}],                                                                                     // 3-5 item
 "downstream": "1-2 kalimat: seberapa jauh riset sudah diturunkan menjadi PkM, dan peluangnya"
}}"""
    data = ai_client.chat_json([{"role": "system", "content": sys_msg}, {"role": "user", "content": user}],
                               feature="insight_narrative", temperature=0.4, max_tokens=4000,
                               fake=fake_narrative(stats))

    # Validasi: buang referensi yang tidak ada di data (anti-halusinasi)
    codes = {t["code"] for t in themes}
    names = {t["code"]: t["name"] for t in themes}

    def clean(text):
        """Ganti kode tema yang lolos di teks dengan namanya: "(T14, 294 karya)" → "(294 karya)"."""
        if not isinstance(text, str):
            return text
        text = re.sub(r"\s*\(\s*T\d{2}\s*\)", "", text)
        text = re.sub(r"\(\s*T\d{2}\s*[,;:]\s*", "(", text)
        return re.sub(r"\bT\d{2}\b", lambda m: f"“{names.get(m.group(0), 'Lainnya')}”", text)

    for f in ("summary", "downstream"):
        data[f] = clean(data.get(f))
    for s in data.get("strengths") or []:
        s["reason"] = clean(s.get("reason"))
    for g in data.get("gaps") or []:
        g["area"], g["reason"] = clean(g.get("area")), clean(g.get("reason"))
    for r in data.get("recommendations") or []:
        for f in ("title", "description", "rationale"):
            r[f] = clean(r.get(f))
    for r in data.get("recommendations") or []:
        # AI kadang menyalin seluruh baris contoh ("K9|2026|JUDUL…") → ambil ID-nya saja
        ev = [m.group(1) for e in (r.get("evidence") or []) if (m := re.match(r"\s*([RKP]\d+)", str(e)))]
        r["evidence"] = list(dict.fromkeys(e for e in ev if e in all_items_ids))[:4]
        tm = [m.group(1) for t in (r.get("team") or []) if (m := re.search(r"(\d{4,})", str(t)))]
        r["team"] = list(dict.fromkeys(t for t in tm if t in lecturer_ids))[:5]
        r["themes"] = [c for c in (r.get("themes") or []) if c in codes]
        if r.get("pillar") not in REFERENCES["FSTI"]["categories"]:
            r["pillar"] = None
    data["recommendations"] = [r for r in data.get("recommendations") or [] if r.get("title") and r["evidence"]]
    data["strengths"] = [s for s in data.get("strengths") or [] if s.get("theme") in codes]
    for g in data.get("gaps") or []:
        if g.get("pillar") not in REFERENCES["FSTI"]["categories"]:
            g["pillar"] = None
    return data


# ───────────────────────── main ─────────────────────────
def main():
    t0 = time.time()
    print(f"Model: {ai_client.MODEL}{' (MODE FAKE)' if ai_client.is_fake() else ''}")
    prodi_meta, lecturers, items = collect()
    kinds = Counter(it["kind"] for it in items)
    print(f"Karya unik FSTI: {len(items)} (penelitian {kinds['R']}, PkM {kinds['K']}, publikasi {kinds['P']})")

    if TAXONOMY_CACHE.exists() and "--retaxonomy" not in sys.argv and not ai_client.is_fake():
        taxonomy = json.loads(TAXONOMY_CACHE.read_text())
        print(f"Taksonomi tersimpan: {len(taxonomy['themes'])} tema (disusun {taxonomy['generatedAt']})")
    else:
        print("Menyusun taksonomi tema dari seluruh judul…")
        taxonomy = build_taxonomy(items)
        if not ai_client.is_fake():
            TAXONOMY_CACHE.parent.mkdir(parents=True, exist_ok=True)
            TAXONOMY_CACHE.write_text(json.dumps(taxonomy, ensure_ascii=False, indent=1))
        print(f"  {len(taxonomy['themes'])} tema")
    themes = taxonomy["themes"]

    if ai_client.is_fake():
        # jangan mencemari cache klasifikasi asli
        global CLASS_CACHE
        CLASS_CACHE = CACHE_DIR / "classification_fake.json"
    classify(items, taxonomy)
    dist = Counter(it["theme"] for it in items)
    print("  sebaran: " + ", ".join(f"{c} {n}" for c, n in sorted(dist.items())))

    # Cakupan: FSTI, jurusan, prodi
    scopes = {"fsti": ("Seluruh FSTI", lambda it: True)}
    for j, label in JURUSAN.items():
        slugs = {s for s, m in prodi_meta.items() if m["jurusan"] == j}
        scopes[j] = (label, lambda it, slugs=slugs: any(p in slugs for p in it["prodi"]))
    for s, m in prodi_meta.items():
        scopes[s] = (f"Program Studi {m['name']}", lambda it, s=s: s in it["prodi"])

    item_ids = {it["id"] for it in items}
    narratives = {}

    def run_scope(key):
        label, pred = scopes[key]
        its = [it for it in items if pred(it)]
        lec_ids = {sid for it in its for sid in it["lecturers"]}
        stats = scope_stats(its, themes, lecturers, prodi_meta)
        nar = build_narrative(label, stats, themes, lec_ids, {it["id"] for it in its} & item_ids, lec_ids, len(its))
        nar["label"] = label
        return key, nar

    print(f"Menulis narasi untuk {len(scopes)} cakupan…")
    with ThreadPoolExecutor(max_workers=4) as ex:
        for f in as_completed([ex.submit(run_scope, k) for k in scopes]):
            key, nar = f.result()
            narratives[key] = nar
            print(f"  ✓ {nar['label']}: {len(nar.get('recommendations', []))} rekomendasi")

    out = {
        "metadata": {
            "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "model": ai_client.MODEL,
            "fake": ai_client.is_fake(),
            "taxonomyGeneratedAt": taxonomy["generatedAt"],
            "ts": TS,
            "frame": {
                "fsti": {c: {"name": v["name"], "flagship": v.get("flagship")} for c, v in REFERENCES["FSTI"]["categories"].items()},
                "fstiLabel": f"Roadmap FSTI {REFERENCES['FSTI']['validFrom']}-{REFERENCES['FSTI']['validTo']}",
                "itk": {c: v["name"] for c, v in REFERENCES["ITK"]["categories"].items()},
            },
            "method": "Tema & klasifikasi oleh AI berbasis seluruh judul; statistik dihitung sistem; "
                      "narasi AI dibatasi pada angka sistem dan wajib menyebut judul pendukung.",
        },
        "themes": themes,
        "lecturers": {sid: {"name": v["name"], "prodi": v["prodi"]} for sid, v in lecturers.items()},
        "items": [{k: it.get(k) for k in ("id", "kind", "title", "year", "theme", "prodi", "lecturers", "doi")}
                  for it in items],
        "scopes": narratives,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False))
    print(f"\n✓ {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB) dalam {time.time() - t0:.0f} detik")
    u = ai_client.usage_summary()
    if u and not ai_client.is_fake():
        print(f"Pemakaian AI kumulatif (cache/ai_usage.jsonl): {u['calls']} panggilan, "
              f"{u['prompt']:,} token masuk, {u['completion']:,} token keluar, biaya ≈ ${u['cost']:.4f}")
    print("Lanjut: npm run upload-data")


if __name__ == "__main__":
    try:
        main()
    except ai_client.AiError as e:
        print(f"\n✗ {e}")
        sys.exit(1)
