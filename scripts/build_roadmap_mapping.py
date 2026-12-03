# -*- coding: utf-8 -*-
"""
Build pemetaan judul penelitian prodi -> roadmap (FSTI dan/atau ITK)
====================================================================
Bukti dokumen untuk butir AMI: "Apakah program studi memiliki pemetaan judul
penelitian terhadap roadmap penelitian jurusan / ITK?"

Definisi kategori dan aturan kata kunci tiap acuan ada di scripts/roadmap_refs.py
agar terkumpul di satu tempat dan dapat diaudit/direvisi koorpro.

Usage:
  python scripts/build_roadmap_mapping.py                       # semua prodi, semua acuan
  python scripts/build_roadmap_mapping.py sistem-informasi      # 1 prodi, semua acuan
  python scripts/build_roadmap_mapping.py sistem-informasi ITK  # 1 prodi, 1 acuan

Output:
  src/data/prodi/{slug}/roadmap_mapping.json       (acuan FSTI)
  src/data/prodi/{slug}/roadmap_mapping_itk.json   (acuan ITK)
"""

import io
import json
import os
import re
import sys
import unicodedata
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roadmap_refs import REFERENCES

if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8')

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRODI_DIR = os.path.join(BASE_DIR, 'src', 'data', 'prodi')
# Isi dokumen roadmap (peran prodi per pilar, tahapan, grup riset, target KPI).
# Tidak di-commit; lihat docs/fitur/roadmap-fsti.md.
ROADMAP_DOC = os.path.join(BASE_DIR, 'src', 'data', 'shared', 'roadmap_fsti.json')


def load_roadmap_doc():
    if not os.path.exists(ROADMAP_DOC):
        print('  [info] %s belum ada: peran prodi per pilar tidak disertakan' % ROADMAP_DOC)
        return {}
    return json.load(io.open(ROADMAP_DOC, encoding='utf-8'))


_SHORT_KW = {}


def keyword_in(kw, text):
    """Kata kunci pendek (<= 5 huruf, mis. SPBE, IOT, SISWA) harus diawali batas kata,
    agar tidak cocok di tengah kata lain ("RASPBERRY" bukan SPBE, "MAHASISWA" bukan
    SISWA). Kata kunci yang lebih panjang tetap dicocokkan sebagai potongan teks
    sehingga imbuhan tetap tertangkap ("TELEMEDI" -> TELEMEDISIN)."""
    core = kw.strip()
    if len(core) > 5 or core != kw:
        return kw in text
    pat = _SHORT_KW.get(kw)
    if pat is None:
        pat = _SHORT_KW[kw] = re.compile(r'(?<![A-Z0-9])' + re.escape(kw))
    return bool(pat.search(text))


def classify(title, rules):
    """Kembalikan (kategori_utama, [kategori_pendukung], skor, bukti_kata_kunci).

    `evidence` mencatat kata kunci mana pada judul yang memicu tiap kategori,
    sehingga setiap keputusan pemetaan dapat ditelusuri dan dibantah oleh
    auditor AMI (bukan sekadar angka skor).
    """
    # Diberi spasi di kedua ujung agar kata kunci berakhiran spasi ('KOMPOS ', 'SMP ')
    # tetap cocok di akhir judul, tanpa ikut cocok di tengah kata ('KOMPOSIT').
    up = ' %s ' % title.upper()
    scores = {}
    evidence = {}
    for code, weight, keywords in rules:
        for kw in keywords:
            if keyword_in(kw, up):
                scores[code] = scores.get(code, 0) + weight
                evidence.setdefault(code, []).append({'keyword': kw, 'weight': weight})
    if not scores:
        return None, [], {}, {}
    ranked = sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))
    primary = ranked[0][0]
    supporting = [c for c, s in ranked[1:] if s >= 2]
    return primary, supporting, scores, evidence


def reason_text(primary, evidence, categories, kind='research'):
    """Kalimat alasan siap tampil di web / lembar AMI."""
    if not primary:
        if kind == 'services':
            # Pada Abdimas, judul tanpa kata kunci umumnya bukan karena di luar
            # roadmap, melainkan karena judulnya dirumuskan terlalu umum.
            return ('Judul tidak memuat satu pun kata kunci bidang. Rumusan judul '
                    'masih terlalu umum sehingga fokus kegiatannya tidak dapat '
                    'ditentukan dari judul saja - perlu dilihat laporan kegiatannya '
                    'untuk dipetakan secara manual.')
        return ('Judul tidak memuat satu pun kata kunci dari kategori manapun. '
                'Penelitian ini dapat berupa riset dasar (keilmuan murni) atau topik '
                'di luar bidang fokus roadmap; perlu ditinjau manual bila dirasa '
                'sebenarnya termasuk salah satu kategori.')
    kws = [e['keyword'] for e in evidence.get(primary, [])]
    cat = categories[primary]
    return 'Judul memuat kata kunci %s yang merupakan penanda kategori %s (%s). Acuan: %s.' % (
        ', '.join('"%s"' % k for k in kws), primary, cat['name'], cat['source'])


MUHAMMAD_VARIANTS = {'m', 'muh', 'moh', 'mhd', 'muhamad', 'muhammad', 'mohammad', 'mohamad', 'mochammad',
                     'mochamad', 'muchammad', 'muchamad', 'mohammed', 'muhammed'}


def norm_name(name):
    """Nama tanpa gelar untuk pencocokan. Sama dengan norm_name() di
    build_lecturers_from_fsti.py dan normName() di src/utils/names.js."""
    n = (name or '').split(',')[0]
    n = re.sub(r'(\s+[A-Za-z]{1,5}\.([A-Za-z]{1,5}\.?)*)+\s*$', '', n)
    n = re.sub(r'\b(prof|dr|ir|drs|dra|h|hj|eng)\b\.?', ' ', n, flags=re.I)
    n = unicodedata.normalize('NFKD', n).encode('ascii', 'ignore').decode()
    words = re.sub(r'[^a-zA-Z ]', ' ', n).lower().split()
    if words and words[0] in MUHAMMAD_VARIANTS:
        words[0] = 'muhammad'
    while len(words) > 1 and len(words[-1]) == 1:
        words.pop()
    return ' '.join(words)


def load_roster(slug):
    """Nama dosen yang terdaftar resmi pada prodi (lecturers.json), sudah dinormalisasi."""
    path = os.path.join(PRODI_DIR, slug, 'lecturers.json')
    if not os.path.exists(path):
        return set(), ''
    cfg = json.load(io.open(path, encoding='utf-8'))
    return set(norm_name(l['name']) for l in cfg.get('lecturers', [])), cfg.get('code', '')


def clean_leader(name):
    """Buang sisa teks skema yang ikut tertempel pada nama ketua di SINTA, mis.
    'Nama INTERNAL ( SKEMA )', 'Nama PENELITIAN', 'Nama PROGRAM GRANT RISET SAWIT ( GRS )'.

    Nama ditulis huruf campuran ("Nur Fajri Azhar"), sedangkan sisa skema ditulis KAPITAL,
    jadi nama dipotong mulai kata KAPITAL pertama. Nama yang seluruhnya KAPITAL dibiarkan.
    """
    if not name:
        return name
    for marker in (' INTERNAL ', ' EKSTERNAL '):
        if marker in name:
            name = name.split(marker)[0]
    words = name.split()
    caps = [len(c) >= 3 and c.isupper() for c in (re.sub(r'[^A-Za-z]', '', w) for w in words)]
    for i in range(1, len(words)):
        # kata KAPITAL pertama setelah nama yang belum memuat kata KAPITAL
        if caps[i] and not any(caps[:i]):
            return ' '.join(words[:i]).strip()
    return name.strip()


def collect_unique_items(data, roster, prodi_code, field, kind='research'):
    """Dedup judul: satu kegiatan bisa muncul di beberapa dosen (ketua+anggota).

    Kunci = judul|tahun, sama dengan aturan hitung di seluruh SITRIA: judul yang
    sama pada tahun berbeda (mis. hibah lanjutan) dihitung sebagai kegiatan terpisah.
    """
    unique = {}
    for lec in data['lecturers']:
        for r in lec.get(field, []):
            key = '%s|%s' % (r['title'].strip().upper(), r.get('year') or '')
            if key not in unique:
                unique[key] = {
                    'title': r['title'].strip(),
                    'year': r.get('year'),
                    'leader': clean_leader(r.get('leader')),
                    'grantType': r.get('grantType'),
                    'grantCategory': r.get('grantCategory'),
                    'fundingAmount': r.get('fundingAmount', 0),
                    'lecturers': [],
                    'memberIds': [],
                }
            unique[key]['lecturers'].append(lec['name'])
            if lec.get('sintaId') and str(lec['sintaId']) not in unique[key]['memberIds']:
                unique[key]['memberIds'].append(str(lec['sintaId']))

    for rec in unique.values():
        # Dasar kepemilikan judul oleh prodi: ketua dan/atau anggota ada di roster.
        #
        # Judul dijaring dari profil SINTA dosen prodi, sehingga judul yang
        # ketuanya dosen prodi lain tetap sah dihitung selama ada dosen prodi
        # sebagai anggota - dan itu wajib terlihat agar tidak dianggap klaim.
        role = 'Ketua pelaksana' if kind == 'services' else 'Ketua peneliti'
        members = sorted(set(rec['lecturers']))
        rec['prodiMembers'] = members
        rec['siMembers'] = members  # nama lama, dipertahankan untuk tampilan versi sebelumnya
        # Nama dicocokkan tanpa gelar: roster menulis "Nama, S.T., M.T.", SINTA menulis "Nama".
        # Dulu dicocokkan persis sehingga hampir semua ketua dianggap dari prodi lain.
        rec['leaderIsInternal'] = norm_name(rec['leader']) in roster
        rec['prodiCode'] = prodi_code
        if rec['leaderIsInternal']:
            rec['affiliationBasis'] = (
                '%s adalah dosen program studi %s.' % (role, prodi_code))
        else:
            rec['affiliationBasis'] = (
                '%s berasal dari program studi lain. Program studi %s '
                'terlibat melalui anggota berikut: %s.'
                % (role, prodi_code, ', '.join(members)))
    return unique


KINDS = {
    'research': {
        'field': 'research',
        'label': 'penelitian',
        'outputKey': 'outputFile',
    },
    'services': {
        'field': 'services',
        'label': 'pengabdian kepada masyarakat',
        'outputKey': 'outputFile',
    },
}


def build(slug, ref, kind='research'):
    path = os.path.join(PRODI_DIR, slug, 'sinta_data.json')
    if not os.path.exists(path):
        print('  [skip] %s: sinta_data.json tidak ada' % slug)
        return
    spec = KINDS[kind]

    if kind == 'services':
        cfg = ref.get('abdimas')
        if not cfg:
            print('  [skip] %s/%s: acuan ini belum memiliki roadmap Abdimas yang dapat dibaca'
                  % (ref['key'], slug))
            return
        rules = cfg['rules']
        output_file = cfg['outputFile']
        keyword_basis = cfg['keywordBasis']
    else:
        rules = ref['rules']
        output_file = ref['outputFile']
        keyword_basis = ref['keywordBasis']

    data = json.load(io.open(path, encoding='utf-8'))
    roster, prodi_code = load_roster(slug)
    # Dosen yang tercatat di sinta_data prodi ini juga dihitung sebagai dosen prodi
    roster |= set(norm_name(l['name']) for l in data['lecturers'])
    categories = ref['categories']
    if ref['key'] == 'FSTI':
        # Lengkapi pilar dengan uraian & peran prodi dari dokumen roadmap
        doc_pillars = load_roadmap_doc().get('pillars', {})
        categories = dict((code, dict(cat, **{k: v for k, v in doc_pillars.get(code, {}).items()
                                                if k in ('short', 'focus', 'flagshipDesc', 'roles')}))
                          for code, cat in categories.items())

    unique = collect_unique_items(data, roster, prodi_code, spec['field'], kind)

    items, unmapped = [], []
    counts = dict((c, 0) for c in categories)
    for rec in unique.values():
        rec = dict(rec)
        primary, supporting, scores, evidence = classify(rec['title'], rules)
        rec['pillar'] = primary
        rec['supportingPillars'] = supporting
        rec['matchScore'] = scores
        rec['evidence'] = evidence
        rec['reason'] = reason_text(primary, evidence, categories, kind)
        if primary:
            counts[primary] += 1
        else:
            unmapped.append(rec['title'])
        items.append(rec)

    items.sort(key=lambda x: (x['pillar'] or 'ZZ', -int(x['year'] or 0)))

    # Rekap per tahun - audit AMI berjalan per tahun, sehingga capaian tiap
    # tahun harus dapat dibaca sendiri-sendiri, bukan hanya angka kumulatif.
    per_year = {}
    for it in items:
        y = it.get('year') or 'tidak diketahui'
        bucket = per_year.setdefault(y, {'total': 0, 'mapped': 0, 'perPillar': {}})
        bucket['total'] += 1
        if it['pillar']:
            bucket['mapped'] += 1
            bucket['perPillar'][it['pillar']] = bucket['perPillar'].get(it['pillar'], 0) + 1
    for y, b in per_year.items():
        b['coveragePercent'] = round(b['mapped'] / b['total'] * 100, 1) if b['total'] else 0
        try:
            b['inPeriod'] = ref['validFrom'] <= int(y) <= ref['validTo']
        except (TypeError, ValueError):
            b['inPeriod'] = False
    per_year = dict(sorted(per_year.items(), key=lambda kv: kv[0], reverse=True))

    # Rekap per level di atas kategori (tema / pusat penelitian), bila ada
    per_theme, per_center = {}, {}
    for code, cat in categories.items():
        if cat.get('theme'):
            per_theme[cat['theme']] = per_theme.get(cat['theme'], 0) + counts[code]
        if cat.get('center'):
            per_center[cat['center']] = per_center.get(cat['center'], 0) + counts[code]

    out = {
        'metadata': {
            'generatedAt': datetime.now().isoformat(),
            'prodi': data['metadata'].get('prodi', slug),
            'source': 'sinta_data.json',
            'sourceGeneratedAt': data['metadata'].get('generatedAt'),
            'referenceKey': ref['key'],
            'referenceLabel': ref['label'],
            'reference': ref['reference'],
            'referenceDoc': ref['referenceDoc'],
            'referenceScope': ref['scope'],
            'validFrom': ref['validFrom'],
            'validTo': ref['validTo'],
            'validityNote': ref['validityNote'],
            'categoryLabel': ref['categoryLabel'],
            'keywordBasis': keyword_basis,
            'kind': kind,
            'kindLabel': spec['label'],
            'ownershipRule': ('Judul %s diambil dari profil SINTA seluruh dosen yang '
                              'tercatat pada daftar dosen resmi program studi. Sebuah judul '
                              'dihitung sebagai kegiatan program studi apabila ketua ATAU minimal '
                              'satu anggota pelaksana adalah dosen program studi; peran tersebut '
                              'dicantumkan pada setiap judul.' % spec['label']),
            'method': ('Setiap judul dicocokkan dengan daftar kata kunci penanda milik tiap '
                       'kategori roadmap. Kata kunci yang lebih khas diberi bobot lebih tinggi '
                       '(skala 1 sampai 3). Kategori dengan nilai tertinggi ditetapkan sebagai '
                       'kategori utama, sedangkan kategori lain yang nilainya minimal 2 dicatat '
                       'sebagai kategori pendukung. Kata kunci yang menjadi pemicu ditampilkan '
                       'pada setiap judul sehingga hasilnya dapat diperiksa ulang dan dikoreksi.'),
            'description': 'Pemetaan judul %s prodi terhadap %s' % (spec['label'], ref['reference']),
        },
        'pillars': categories,
        'summary': {
            'totalUniqueResearch': len(items),
            'mapped': len(items) - len(unmapped),
            'unmapped': len(unmapped),
            'perPillar': counts,
            'perYear': per_year,
            'perTheme': per_theme,
            'perCenter': per_center,
            'coveragePercent': round((len(items) - len(unmapped)) / len(items) * 100, 1) if items else 0,
        },
        'items': items,
    }

    dest = os.path.join(PRODI_DIR, slug, output_file)
    with io.open(dest, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print('  [%s/%s] %s: %d judul unik, %d terpetakan (%s%%)' % (
        ref['key'], kind, slug, len(items), out['summary']['mapped'],
        out['summary']['coveragePercent']))
    for c in sorted(categories):
        if counts[c]:
            print('    %-8s %-55s: %d' % (c, categories[c]['name'][:55], counts[c]))
    if unmapped:
        print('    BELUM TERPETAKAN (%d):' % len(unmapped))
        for t in unmapped:
            print('      - %s' % t[:100])


def main():
    args = sys.argv[1:]
    kinds = [a for a in args if a in KINDS]
    ref_keys = [a for a in args if a.upper() in REFERENCES]
    slugs = [a for a in args if a.upper() not in REFERENCES and a not in KINDS]

    if not kinds:
        kinds = list(KINDS)
    if not ref_keys:
        ref_keys = list(REFERENCES)
    if not slugs:
        slugs = [d for d in os.listdir(PRODI_DIR)
                 if os.path.isdir(os.path.join(PRODI_DIR, d))]

    for kind in kinds:
        for key in ref_keys:
            for slug in slugs:
                build(slug, REFERENCES[key.upper()], kind)
    print('Done.')


if __name__ == '__main__':
    main()
