# -*- coding: utf-8 -*-
"""
Definisi acuan roadmap untuk pemetaan judul penelitian prodi.
=============================================================
Satu modul berisi SEMUA acuan agar aturan pemetaan terkumpul di satu tempat
dan dapat diaudit/direvisi koorpro tanpa menyentuh mesin pemetaannya.

Acuan yang tersedia:
  FSTI - Roadmap Penelitian, PkM, dan Renstra FSTI ITK 2025-2029 (versi draft
         selaras Renstra, 2026), Bab 4 (4 Pilar Strategis), hal. 10-12.
         Dokumen: Roadmap_FSTI_terbaru_sesuai_draft_Renstra.pdf.
         CATATAN: dokumen FSTI memuat narasi pilar dan PERAN TIAP PRODI, tetapi
         TIDAK memuat daftar topik. Kata kunci di bawah adalah turunan
         operasional dari narasi & peran prodi tersebut - bukan kutipan dokumen.
         Isi dokumen lainnya (peran prodi, tahapan 2025-2029, grup riset,
         target KPI) ada di src/data/shared/roadmap_fsti.json (tidak di-commit
         karena repo publik dan dokumen masih draft).

  ITK  - Panduan Penelitian dan PkM ITK Edisi X 2026, Bab 1.1 Fokus Riset
         Penelitian Institut. Dokumen memuat Tabel 1 (Bidang Fokus Riset) dan
         Tabel 3 (Roadmap Pusat Penelitian TIK Smart City) yang MENCANTUMKAN
         topik per sub tema secara eksplisit. Kata kunci di bawah karenanya
         diturunkan langsung dari kolom TOPIK dokumen - dasar yang lebih kuat
         daripada acuan FSTI.

Struktur tiap acuan:
  categories : dict kode -> deskripsi kategori acuan
  rules      : list (kode, bobot, [kata kunci judul])
"""

# =============================================================================
# ACUAN 1: Roadmap FSTI 2025-2029 - 4 Pilar Strategis (Bab 4, hal. 10-12)
# -----------------------------------------------------------------------------
# Flagship hanya diisi bila dokumen menyebut "Proyek Unggulan" untuk pilar itu
# (versi draft Renstra hanya menyebutnya untuk Pilar 1 dan Pilar 3).
# Peran tiap prodi per pilar ada di roadmap_fsti.json (`pillars.<kode>.roles`).
# =============================================================================
FSTI_CATEGORIES = {
    'P1': {
        'name': 'Smart Governance dan Transformasi Digital Perkotaan',
        'flagship': 'GovTech Nusantara',
        'source': 'Roadmap FSTI 2025-2029, Bab 4.1 (hal. 10)',
    },
    'P2': {
        'name': 'Smart Education (Edukasi Cerdas dan Inklusif)',
        'flagship': None,
        'source': 'Roadmap FSTI 2025-2029, Bab 4.2 (hal. 10-11)',
    },
    'P3': {
        'name': 'Smart Living dan Lingkungan Kesehatan Cerdas',
        'flagship': 'Bio-Smart Living System',
        'source': 'Roadmap FSTI 2025-2029, Bab 4.3 (hal. 11)',
    },
    'P4': {
        'name': 'Smart Grid, Energi Cerdas, dan Mobilitas Berkelanjutan',
        'flagship': None,
        'source': 'Roadmap FSTI 2025-2029, Bab 4.4 (hal. 11-12)',
    },
}

# Aturan awal (disusun dari narasi versi pertama, condong ke judul Sistem Informasi)
# dipertahankan; aturan "PERAN PRODI" di bagian bawah menambahkan kosakata dari peran
# tiap prodi pada versi draft Renstra agar judul prodi lain juga terbaca.
FSTI_RULES = [
    ('P1', 3, ['E-GOVERNMENT', 'PEMERINTAH', 'KELURAHAN', 'PERIZINAN', 'DPMPTSP',
               'PELAYANAN SATU PINTU', 'UNIT LAYANAN TERPADU', 'LAYANAN MASYARAKAT',
               'TATA KELOLA', 'COBIT', 'TOGAF', 'ARSITEKTUR SISTEM', 'ENTERPRISE',
               'MANAJEMEN RISIKO', 'ISO 31000', 'JUSTIFIKASI TEKNIS', 'DATA CENTER',
               'DISASTER RECOVERY', 'PROSES BISNIS', 'BUSINESS PROCESS',
               'E-READINESS', 'TRANSPARANSI', 'TJSLP', 'PAJAK DAERAH',
               'KRIPTOSISTEM', 'KEAMANAN DATA',
               'COMPANY PROFILE PEMERINTAHAN', 'HUKUM']),
    ('P1', 2, ['SISTEM INFORMASI PROFIL', 'SIMPAS', 'SIMLAB', 'ADMINISTRASI',
               'CUTI PEGAWAI', 'EMPLOYEE INFORMATION SYSTEM', 'APPROVAL WORKFLOW',
               'PENDAFTARAN SANTRI', 'PENELITIAN DAN PENGABDIAN MASYARAKAT', 'PARIWISATA', 'FESTIVAL', 'E-COMMERCE',
               'UMKM', 'MOBILE PAYMENT', 'FINANCIAL TECHNOLOGY', 'SMART ECONOMY']),
    ('P2', 3, ['PEMBELAJARAN', 'BELAJAR MENGAJAR', 'LEARNING MANAGEMENT',
               'E-LEARNING', 'SEKOLAH', 'SMART-SCHOOL', 'SIAKAD', 'AKADEMIK',
               'TUGAS AKHIR', 'PENJADWALAN PEMBELAJARAN', 'GAMIFICATION',
               'MEDIA PEMBELAJARAN', 'ADAPTIVE LEARNING', 'DISABILITAS',
               'PESERTA DIDIK', 'LITERASI', 'DISCRETE TRIAL TRAINING',
               'SISTEM INFORMASI COURSE', 'PERPUSTAKAAN', 'SMART LIBRARY',
               'HERBARIUM', 'METAVERSE', 'BEL SEKOLAH',
               'SIMSIS', 'PUBLISHING APPS']),
    ('P3', 3, ['KESEHATAN', 'KLINIK', 'GIZI', 'BALITA', 'POSTPARTUM', 'REKAM MEDIS',
               'KEMATIAN IBU', 'SAMPAH', 'TPS 3R', 'TEMPAT PEMBUANGAN AKHIR', 'KUALITAS UDARA', 'KUALITAS AIR',
               'KOMPOS ', 'KOMPOSTING', 'PENGOMPOSAN', 'PENGOLAHAN LIMBAH', 'PENGELOLAAN LIMBAH',
               'LIMBAH CAIR', 'LIMBAH DOMESTIK', 'KEBISINGAN', 'KEBAKARAN', 'KESELAMATAN',
               'LIVABLE HOME', 'BATIMETRI', 'KESEHATAN MENTAL',
               'KESELAMATAN BERKENDARA', 'PEMANTAUAN KESELAMATAN']),
    ('P4', 3, ['ENERGI LISTRIK', 'ENERGI HIJAU', 'TURBIN ANGIN', 'ELECTRICITY',
               'SAKELAR LISTRIK', 'SAKLAR LISTRIK', 'MONITORING DATA ENERGI']),
    # Konteks pendukung lintas pilar
    ('P3', 1, ['IOT', 'SMART HOME', 'MONITORING']),
    ('P1', 1, ['IKN', 'IBU KOTA NEGARA', 'SMART CITY', 'SMART SOCIETY', 'AGILE', 'SCRUM', 'WATERFALL', 'EXTREME PROGRAMMING',
               'ICONIX', 'PROTOTYPING', 'RAPID APPLICATION DEVELOPMENT', 'UI/UX']),

    # --- PERAN PRODI (draft Renstra, Bab 4) ---------------------------------
    # P1: IF (kriptografi, keamanan siber, blockchain), BD (digital supply chain,
    #     e-procurement, GCG), MMT (risiko adopsi teknologi, kebijakan publik)
    ('P1', 3, ['KRIPTOGRAFI', 'CRYPTOGRAPHY', 'KEAMANAN SIBER', 'CYBER SECURITY',
               'CYBERSECURITY', 'KEAMANAN JARINGAN', 'NETWORK SECURITY', 'BLOCKCHAIN',
               'ENKRIPSI', 'ENCRYPTION', 'STEGANOGRAF', 'INTRUSION', 'MALWARE', 'PHISHING',
               'E-GOV', 'GOVTECH', 'LAYANAN PUBLIK', 'PUBLIC SERVICE', 'SPBE',
               'E-PROCUREMENT', 'PENGADAAN', 'SUPPLY CHAIN', 'RANTAI PASOK',
               'GOOD CORPORATE GOVERNANCE', 'GCG', 'KEBIJAKAN PUBLIK', 'PUBLIC POLICY']),
    ('P1', 2, ['ADOPSI TEKNOLOGI', 'TECHNOLOGY ADOPTION', 'TRANSFORMASI DIGITAL',
               'DIGITAL TRANSFORMATION', 'ENTERPRISE RESOURCE PLANNING', 'ERP ',
               'FINTECH', 'DIGITAL BUSINESS', 'BISNIS DIGITAL', 'KEUANGAN DIGITAL']),
    # P2: IF (LMS adaptif berbasis ML), MAT (optimasi rute pembelajaran),
    #     STAT (educational data mining, prediksi kelulusan), AKT (risiko drop-out, beasiswa)
    ('P2', 3, ['LEARNING MANAGEMENT SYSTEM', ' LMS', 'EDUCATIONAL DATA MINING',
               'LEARNING ANALYTICS', 'ANALITIK PEMBELAJARAN', 'HASIL BELAJAR',
               'PRESTASI BELAJAR', 'PRESTASI AKADEMIK', 'KELULUSAN', 'PUTUS STUDI',
               'DROP OUT', 'DROP-OUT', 'DROPOUT', 'BEASISWA', 'PENDIDIKAN', 'EDUCATION',
               'EDUCATIONAL', 'KURIKULUM', 'CURRICULUM', 'PEMBELAJARAN ADAPTIF',
               'PENDIDIKAN INKLUSIF', 'INKLUSIF', 'SISWA', 'GURU']),
    ('P2', 2, ['MAHASISWA', 'STUDENT', 'TEACHING', 'BELAJAR']),
    # P3: TB (wearable biosensor, telemedisin, tanda vital), FIS (sensor, optik,
    #     akustik lingkungan, polusi, kualitas air), TE (IoT sensor kesehatan/lingkungan),
    #     MAT & STAT (prediksi anomali lingkungan, wabah)
    ('P3', 3, ['WEARABLE', 'BIOSENSOR', 'TELEMEDI', 'TANDA VITAL', 'VITAL SIGN',
               'DETAK JANTUNG', 'HEART RATE', 'ELEKTROKARDIOGRA', 'ELECTROCARDIOGRA',
               'ECG', 'EKG', 'EEG', 'EMG', 'SINYAL BIOMEDIS', 'BIOMEDICAL SIGNAL',
               'BIOMEDIS', 'BIOMEDICAL', 'BIOMEKANIKA', 'BIOMECHANIC', 'MEDIS', 'MEDICAL',
               'PASIEN', 'PATIENT', 'HEALTHCARE', 'HEALTH CARE', 'PUBLIC HEALTH',
               'MENTAL HEALTH', 'HEALTH SERVICE', 'HEALTH INFORMATION', 'DIGITAL HEALTH',
               'E-HEALTH', 'RUMAH SAKIT', 'HOSPITAL', 'PENYAKIT',
               'DISEASE', 'EPIDEMI', 'EPIDEMIC', 'WABAH', 'OUTBREAK', 'COVID',
               'DEMAM BERDARAH', 'DENGUE', 'TUBERKULOSIS', 'TUBERCULOSIS', 'MALARIA',
               'STUNTING', 'DIABETES', 'KANKER', 'CANCER', 'JANTUNG', 'CARDIAC',
               'POLUSI', 'POLLUTION', 'PENCEMARAN', 'AIR QUALITY', 'WATER QUALITY',
               'AKUSTIK', 'ACOUSTIC', 'MITIGASI BENCANA', 'RISIKO BENCANA',
               'DISASTER MITIGATION', 'DISASTER RISK', 'BANJIR', 'FLOOD', 'GEMPA',
               'EARTHQUAKE', 'LONGSOR', 'LANDSLIDE', 'TSUNAMI', 'KEKERINGAN', 'DROUGHT']),
    # "Limbah" pada judul penelitian sering hanya bahan baku ("anoda dari limbah TKKS"),
    # jadi bobotnya di bawah topik utama; pengolahan limbah tetap bobot 3 di atas.
    ('P3', 2, ['LIMBAH', 'WASTE']),
    ('P3', 2, ['RAMAH LINGKUNGAN', 'PEMANTAUAN LINGKUNGAN', 'MONITORING LINGKUNGAN',
               'KUALITAS LINGKUNGAN', 'LINGKUNGAN HIDUP', 'ENVIRONMENTAL', 'GEOFISIKA', 'GEOPHYSIC', 'GEOLISTRIK',
               'AIR TANAH', 'GROUNDWATER', 'SENSOR', 'INTERNET OF THINGS', 'IKLIM',
               'CLIMATE', 'CURAH HUJAN', 'RAINFALL', 'SUHU', 'TEMPERATURE', 'EROSI',
               'EROSION', 'SEDIMENTASI', 'SEDIMENTATION', 'HIDROLOGI', 'HYDROLOG',
               'DAERAH ALIRAN SUNGAI']),
    # P4: TE (smart grid, microgrid, elektronika daya, EV charging), FIS (material
    #     panel surya, baterai), AKT (risiko investasi energi), BD & MMT (karbon, green economy)
    ('P4', 3, ['SMART GRID', 'MICROGRID', 'MIKROGRID', 'ELEKTRONIKA DAYA',
               'POWER ELECTRONIC', 'INVERTER', 'KONVERTER', 'CONVERTER', 'KENDARAAN LISTRIK',
               'ELECTRIC VEHICLE', 'MOBIL LISTRIK', 'MOTOR LISTRIK', 'CHARGING',
               'PENGISIAN DAYA', 'PANEL SURYA', 'SEL SURYA', 'SOLAR', 'PLTS', 'FOTOVOLTAIK',
               'PHOTOVOLTAIC', 'BATERAI', 'BATTERY', 'STATE OF HEALTH', 'STATE OF CHARGE',
               'SUPERKAPASITOR', 'SUPERCAPACITOR',
               'ENERGI TERBARUKAN', 'ENERGI BARU', 'RENEWABLE', 'ENERGI', 'ENERGY',
               'PEMBANGKIT', 'POWER PLANT', 'SISTEM TENAGA', 'POWER SYSTEM', 'TENAGA LISTRIK',
               'JARINGAN DISTRIBUSI', 'TRANSMISI LISTRIK', 'BEBAN LISTRIK', 'LOAD FORECAST',
               'KARBON', 'CARBON', 'EMISI', 'EMISSION', 'GREEN ECONOMY', 'EKONOMI HIJAU',
               'HIDROGEN', 'HYDROGEN', 'BIOMASSA', 'BIOMASS', 'BIOGAS', 'TENAGA ANGIN',
               'WIND TURBINE', 'WIND ENERGY', 'MIKROHIDRO', 'MICROHYDRO']),
    ('P4', 2, ['LISTRIK', 'KELISTRIKAN', 'ELECTRIC', 'ELEKTRODA', 'ELECTRODE', 'MOBILITAS',
               'MOBILITY', 'TRANSPORTASI', 'TRANSPORTATION', 'LALU LINTAS']),
]


# =============================================================================
# ATURAN ABDIMAS - acuan FSTI
# -----------------------------------------------------------------------------
# Bab 4 Roadmap FSTI berjudul "Pilar Strategis Integratif Riset & Abdimas",
# sehingga 4 pilar yang sama berlaku untuk penelitian DAN pengabdian.
#
# Kosakata judul Abdimas sangat berbeda dari penelitian (pelatihan, pendampingan,
# bank sampah, kelompok tani, UMKM), karena itu daftar kata kuncinya disusun
# terpisah. Kata lokasi (kelurahan, RT, Balikpapan) sengaja TIDAK dipakai sebagai
# penanda karena muncul di hampir semua judul dan akan menyesatkan pemetaan.
#
# CATATAN PENTING: Roadmap FSTI tidak memiliki pilar ekonomi/pariwisata. Kegiatan
# penguatan UMKM, pemasaran digital, dan wisata karenanya dipetakan ke Pilar 1
# sebagai "transformasi digital" - dokumen FSTI hal. 10 menyebut pilar ini
# mencakup manajemen proses bisnis "untuk institusi pemerintah maupun korporasi".
# Keterbatasan ini disampaikan terbuka pada halaman web.
#
# Draft Renstra menambahkan fokus PkM per grup riset (Bab 6.1): desa digital,
# smart farming, PLTS off-grid, layanan kesehatan digital, mitigasi bencana,
# literasi digital sekolah 3T, dan digitalisasi UMKM. Kata kuncinya ditambahkan
# di bagian "FOKUS PkM GRUP RISET".
# =============================================================================
FSTI_ABDIMAS_RULES = [
    ('P1', 3, ['SMART RT', 'DIGITALISASI LAYANAN', 'LAYANAN DI RT',
               'PERANGKAT DAERAH', 'BIZAGI', 'PROSES BISNIS', 'DASHBOARD',
               'PENGELOLAAN DATA MASYARAKAT', 'PENATAAN KAWASAN',
               'PEMUKIMAN', 'SISTEM PENDATAAN']),
    ('P1', 2, ['DIGITAL MARKETING', 'PEMASARAN DIGITAL', 'BRANDING', 'UMKM',
               'PROMOSI', 'KEWIRAUSAHAAN', 'MEDIA SOSIAL', 'WISATA',
               'PARIWISATA', 'AGROWISATA', 'EKONOMI', 'ETALASE PRODUK',
               'COMPANY PROFILE', 'E-SPORT', 'INFRASTRUKTUR']),
    ('P2', 3, ['PEMBELAJARAN', 'PEMROGRAMAN', 'KODING', 'SCRATCH',
               'MIT APP INVENTOR', 'SISWA', 'SEKOLAH', 'SDN ', 'SMP ',
               'SMAN ', 'SMP NEGERI', 'PERPUSTAKAAN', 'INTERNET SEHAT',
               'KELAS DIGITAL', 'TRY OUT', 'GURU', 'DARING', 'PENGAJARAN',
               'LOGIKA BERPIKIR', 'EDUKASI PEMROGRAMAN', 'SEKOLAH DASAR',
               'KOMPETENSI GURU', 'WISATA EDUKATIF', 'WISATA EDUKASI']),
    ('P3', 3, ['BANK SAMPAH', 'SAMPAH', 'BIOPORI', 'LIMBAH', 'PUPUK', 'KOMPOS ', 'KOMPOSTING', 'PENGOMPOSAN',
               'AKUAPONIK', 'BUDIDAYA', 'BUDIKDAMBER', 'HIDROPONIK',
               'URBAN FARMING', 'KELOMPOK TANI', 'WANITA TANI', 'KEBUN',
               'PERKEBUNAN', 'IRIGASI', 'RAINWATER', 'MANGROVE',
               'HUTAN LINDUNG', 'HUTAN KOTA', 'HUTAN MERANTI', 'LINGKUNGAN',
               'PANGAN', 'KERIPIK', 'JAMBU', 'PEPAYA', 'MELON', 'KANGKUNG',
               'ECOPRINT', 'MEDIA TANAM', 'GARDEN INFORMATION']),
    ('P4', 3, ['BIOGAS', 'ENERGI TERBARUKAN', 'PANEL SURYA']),

    # --- FOKUS PkM GRUP RISET (draft Renstra, Bab 6.1) -----------------------
    ('P1', 3, ['DESA DIGITAL', 'SISTEM INFORMASI DESA', 'ADMINISTRASI DESA',
               'PEMERINTAH DESA', 'APARAT DESA', 'KEAMANAN DATA', 'KEAMANAN SIBER',
               'KEAMANAN DIGITAL', 'E-COMMERCE', 'MARKETPLACE', 'LAYANAN PUBLIK']),
    ('P1', 2, ['LITERASI KEUANGAN', 'PENCATATAN KEUANGAN', 'LAPORAN KEUANGAN',
               'SERTIFIKASI HALAL', 'LEGALITAS USAHA', 'NIB ', 'PERIZINAN']),
    ('P2', 3, ['LITERASI DIGITAL', 'LITERASI SAINS', 'OLIMPIADE', 'SMA ', 'SMK ',
               'SMAN', 'SMKN', 'MADRASAH', 'PESANTREN', 'SANTRI', 'PAUD', 'TAMAN KANAK',
               'PELAJAR', 'MATEMATIKA', 'STATISTIKA', 'FISIKA', 'SAINS', 'ROBOTIK',
               'CALISTUNG', 'BACA TULIS',
               'MICROSOFT OFFICE', 'KOMPUTER']),
    ('P3', 3, ['KESEHATAN', 'POSYANDU', 'PUSKESMAS', 'STUNTING', 'GIZI', 'LANSIA',
               'SANITASI', 'AIR BERSIH', 'PENJERNIH', 'MITIGASI BENCANA', 'BENCANA',
               'BANJIR', 'TANGGAP DARURAT', 'P3K', 'SMART FARMING', 'PERTANIAN',
               'PERIKANAN', 'NELAYAN', 'TAMBAK', 'PETERNAK']),
    ('P4', 3, ['PLTS', 'SURYA', 'ENERGI', 'LISTRIK', 'HEMAT ENERGI', 'POMPA AIR',
               'INSTALASI LISTRIK', 'KENDARAAN LISTRIK']),
]

# =============================================================================
# ACUAN 2: Panduan Penelitian & PkM ITK Edisi X 2026 - Fokus Riset Institut
# -----------------------------------------------------------------------------
# Level 1 = Pusat Penelitian (6 pusat, Tabel 1 hal. 5-11)
# Level 2 = Tema (khusus Pusat TIK Smart City: 6 dimensi smart city)
# Level 3 = Sub Tema (Tabel 3, hal. 20-25) <- unit pemetaan yang dipakai
#
# Nilai `topik` di bawah adalah KUTIPAN kolom TOPIK dokumen, sehingga tiap
# kategori dapat ditelusuri langsung ke halaman panduan.
# =============================================================================
ITK_CATEGORIES = {
    # --- Pusat Penelitian TIK Smart City -> SMART GOVERNANCE ---
    'SG-PS': {
        'name': 'Smart Governance / Public Service (Layanan Publik)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Governance',
        'topik': ('Pelayanan Administrasi; Sarana prasarana & Monitoring bahan pokok '
                  'dan jasa pokok untuk masyarakat'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 20)',
    },
    'SG-BR': {
        'name': 'Smart Governance / Bureaucracy (Birokrasi)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Governance',
        'topik': ('Pembangunan birokrasi; Inisiasi SIM SPBE (kepegawaian, keamanan, '
                  'perijinan, dsb); aset TIK, data, dan manajemen layanan'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 20)',
    },
    'SG-PP': {
        'name': 'Smart Governance / Public Policy (Kebijakan Publik)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Governance',
        'topik': ('Pembangunan budaya dan praktik citizen-centered policy; '
                  'pengembangan strategi reformasi kebijakan publik, khususnya '
                  'data dan sistem data terbuka'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 20)',
    },
    # --- SMART BRANDING ---
    'SB-TO': {
        'name': 'Smart Branding / Tourism (Pariwisata Daerah)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Branding',
        'topik': ('Pengembangan destinasi wisata daerah; pembangunan infrastruktur '
                  'kenyamanan wisatawan (amenities); budaya ramah (hospitality); '
                  'inisiasi virtual tour'),
        'source': 'Panduan P2M ITK 2026, Tabel 1 (hal. 7) & Tabel 3 (hal. 21)',
    },
    'SB-BB': {
        'name': 'Smart Branding / Business Branding (Bisnis Daerah)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Branding',
        'topik': ('Pembangunan dan pasar perdagangan (market place); ekosistem '
                  'investasi daerah; produk dan jasa industri khas daerah'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 21)',
    },
    'SB-CA': {
        'name': 'Smart Branding / City Appearance (Wajah Kota)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Branding',
        'topik': ('Perwujudan penataan kembali wajah kota; pembangunan batas wilayah '
                  '(edge), landmark, signage, path, node; SIG kota'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 21-22)',
    },
    # --- SMART ECONOMY ---
    'SE-IN': {
        'name': 'Smart Economy / Industry (Ekosistem Industri)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Economy',
        'topik': 'Pembangunan daya saing industri daerah; sentra produksi dan inovasi',
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 22)',
    },
    'SE-WE': {
        'name': 'Smart Economy / Welfare (Kesejahteraan Rakyat)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Economy',
        'topik': ('Peningkatan pendapatan rumah tangga (income); penyerapan angkatan '
                  'kerja (employment); pemberdayaan ekonomi masyarakat (empowerment); '
                  'UMKM dan inkubator bisnis'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 22-23)',
    },
    'SE-TR': {
        'name': 'Smart Economy / Transaction (Transaksi Keuangan)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Economy',
        'topik': ('Pembangunan ekosistem transaksi keuangan digital; masyarakat '
                  'bankable dan akses permodalan; perwujudan ekonomi digital '
                  '(e-commerce & market place); QRIS dan e-money'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 23)',
    },
    # --- SMART LIVING ---
    'SL-HA': {
        'name': 'Smart Living / Harmony (Harmonisasi Tata Ruang Wilayah)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Living',
        'topik': ('Perwujudan tata ruang wilayah yang nyaman dan harmonis; pemetaan '
                  'infrastruktur (perumahan, kesehatan, RTH, utilitas); image '
                  'processing dalam pemetaan'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 23)',
    },
    'SL-HE': {
        'name': 'Smart Living / Health (Sarana Prasarana Kesehatan)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Living',
        'topik': ('Penyediaan akses ketersediaan makan minum sehat (food), pelayanan '
                  'kesehatan (healthcare) dan prasarana olahraga (sport); inisiasi '
                  'SIM kesehatan (rekomendasi pola, pemetaan)'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 24)',
    },
    'SL-BU': {
        'name': 'Smart Living / Building (Sarana Prasarana Bangunan)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Living',
        'topik': ('Perwujudan bangunan yang efisien dan nyaman; pengembangan konsep '
                  'infrastruktur dan sensor; inisiasi sensor terkait bangunan'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 24)',
    },
    # --- SMART SOCIETY ---
    'SS-CO': {
        'name': 'Smart Society / Community (Interaksi Masyarakat)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Society',
        'topik': ('Perwujudan kemudahan interaksi sosial secara paralel; pemetaan '
                  'keahlian dan keterampilan masyarakat; pengembangan platform '
                  'digital dan creative hub'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 24)',
    },
    'SS-LE': {
        'name': 'Smart Society / Learning (Ekosistem Belajar)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Society',
        'topik': ('Perwujudan ekosistem pendidikan formal dan non-formal; '
                  'pengembangan kurikulum; pembentukan e-learning; integrasi program '
                  'merdeka belajar'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 25)',
    },
    'SS-SE': {
        'name': 'Smart Society / Security (Keamanan Masyarakat)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Society',
        'topik': ('Perwujudan sistem atau manajemen keamanan dan keselamatan '
                  'masyarakat; e-parking, CCTV, pemetaan risiko bencana; integrasi '
                  'sistem keamanan kota'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 25)',
    },
    # --- SMART ENVIRONMENT ---
    'SV-PR': {
        'name': 'Smart Environment / Protection (Proteksi Lingkungan)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Environment',
        'topik': ('Pengembangan sistem tata kelola perlindungan air, udara dan '
                  'mengintegrasi dengan teknologi; basis data dan sistem kontrol; '
                  'smart water operation management; identifikasi RTH'),
        'source': 'Panduan P2M ITK 2026, Tabel 3 (hal. 25)',
    },
    'SV-WA': {
        'name': 'Smart Environment / Waste (Pengelolaan Sampah dan Limbah)',
        'center': 'Pusat Penelitian TIK Smart City',
        'theme': 'Smart Environment',
        'topik': ('Pengembangan sistem tata kelola limbah industri dan domestik '
                  'berbasis TI untuk monitoring, pemilahan, daur ulang, komposting, '
                  'serta evaluasi kebijakan dalam kerangka circular economy'),
        'source': 'Panduan P2M ITK 2026, Tabel 1 (hal. 8) & Tabel 3 (hal. 25)',
    },
    # --- Pusat Penelitian LAIN (di luar TIK Smart City) ---
    'PP1-EM': {
        'name': 'Energi Terbarukan / Energy Management and Policy',
        'center': 'Pusat Penelitian Energi Terbarukan',
        'theme': 'Energy management and policy',
        'topik': ('Energy forecasting, energy auditing, optimization for smart grid, '
                  'environmental management; smart monitoring and flow control; '
                  'wind turbine system'),
        'source': 'Panduan P2M ITK 2026, Tabel 1 (hal. 5-6)',
    },
    'PP4-MA': {
        'name': 'Infrastruktur Berkelanjutan / Teknologi Maritim',
        'center': 'Pusat Penelitian Infrastruktur Berkelanjutan dan Teknologi Maritim',
        'theme': 'Teknologi Perlindungan dan Pemanfaatan Sumber Daya Maritim',
        'topik': ('Teknologi pengawasan laut; teknologi pemanfaatan sumber daya laut; '
                  'pengembangan teknologi dan manajemen pulau-pulau kecil dan pesisir'),
        'source': 'Panduan P2M ITK 2026, Tabel 1 (hal. 6)',
    },
    'PP5-K3': {
        'name': 'Manufaktur dan Industri Ramah Lingkungan / Tata Kelola Industri dan K3L',
        'center': 'Pusat Penelitian Manufaktur dan Industri Ramah Lingkungan',
        'theme': 'Tata Kelola Industri dan K3L',
        'topik': ('Analisis kebijakan K3L; analisis risiko kecelakaan industri; sistem '
                  'monitoring K3 berbasis sensor; evaluasi K3L pada industri'),
        'source': 'Panduan P2M ITK 2026, Tabel 1 (hal. 10)',
    },
}

ITK_RULES = [
    ('SG-PS', 3, ['PELAYANAN ADMINISTRASI', 'UNIT LAYANAN TERPADU',
                  'PELAYANAN SATU PINTU', 'LAYANAN MASYARAKAT', 'PERIZINAN',
                  'DPMPTSP', 'KELURAHAN', 'SILURAH', 'LIVABLE HOME',
                  'PENDAFTARAN SANTRI', 'SIMPAS', 'SIMLAB', 'PUSAT LAYANAN HUKUM',
                  'PENELITIAN DAN PENGABDIAN MASYARAKAT', 'SISTEM INFORMASI PROFIL',
                  'COMPANY PROFILE PEMERINTAHAN']),
    ('SG-BR', 3, ['CUTI PEGAWAI', 'EMPLOYEE INFORMATION SYSTEM', 'APPROVAL WORKFLOW',
                  'PROSES BISNIS', 'BUSINESS PROCESS', 'TATA KELOLA TEKNOLOGI INFORMASI',
                  'COBIT', 'TOGAF', 'ARSITEKTUR SISTEM', 'MANAJEMEN RISIKO',
                  'ISO 31000', 'DATA CENTER', 'DISASTER RECOVERY',
                  'JUSTIFIKASI TEKNIS', 'E-READINESS', 'KRIPTOSISTEM',
                  'KEAMANAN DATA']),
    ('SG-PP', 3, ['TRANSPARANSI', 'TJSLP', 'PAJAK DAERAH', 'KEBIJAKAN PUBLIK',
                  'DATA TERBUKA']),

    ('SB-TO', 3, ['PARIWISATA', 'FESTIVAL', 'CULTURAL TOURISM', 'KEBUN RAYA',
                  'HERBARIUM', 'VIRTUAL TOUR']),
    ('SB-TO', 2, ['METAVERSE', 'DIGITAL TWIN']),
    ('SB-BB', 3, ['E-COMMERCE', 'MARKETPLACE', 'MARKET PLACE']),
    ('SE-WE', 3, ['UMKM', 'PEMBERDAYAAN EKONOMI', 'ANGKATAN KERJA']),
    ('SE-TR', 3, ['MOBILE PAYMENT', 'FINANCIAL TECHNOLOGY', 'QRIS', 'E-MONEY',
                  'TRANSAKSI KEUANGAN']),

    ('SL-HE', 3, ['KESEHATAN', 'KLINIK', 'GIZI', 'BALITA', 'POSTPARTUM',
                  'REKAM MEDIS', 'KEMATIAN IBU', 'KESEHATAN MENTAL']),
    ('SL-HA', 3, ['TATA RUANG', 'PEMETAAN KAWASAN', 'RUANG TERBUKA HIJAU']),
    ('SL-BU', 2, ['SMART HOME', 'SENSOR BANGUNAN', 'BANGUNAN EFISIEN']),

    ('SS-LE', 3, ['PEMBELAJARAN', 'BELAJAR MENGAJAR', 'LEARNING MANAGEMENT',
                  'E-LEARNING', 'SEKOLAH', 'SMART-SCHOOL', 'SIAKAD', 'AKADEMIK',
                  'TUGAS AKHIR', 'GAMIFICATION', 'MEDIA PEMBELAJARAN',
                  'ADAPTIVE LEARNING', 'PESERTA DIDIK', 'LITERASI', 'DISABILITAS',
                  'DISCRETE TRIAL TRAINING', 'SISTEM INFORMASI COURSE',
                  'PERPUSTAKAAN', 'SMART LIBRARY', 'BEL SEKOLAH', 'SIMSIS',
                  'PUBLISHING APPS', 'PENDIDIKAN', 'PENJADWALAN']),
    ('SS-CO', 2, ['SMART SOCIETY', 'INTERAKSI SOSIAL', 'KETERAMPILAN MASYARAKAT']),
    ('SS-SE', 3, ['KESELAMATAN', 'KEBAKARAN', 'E-PARKING', 'CCTV',
                  'RISIKO BENCANA', 'KESELAMATAN BERKENDARA', 'PEMANTAUAN KESELAMATAN']),

    ('SV-PR', 3, ['KUALITAS UDARA', 'KUALITAS AIR', 'POLUSI', 'PERLINDUNGAN AIR']),
    ('SV-WA', 3, ['SAMPAH', 'TPS 3R', 'TEMPAT PEMBUANGAN AKHIR', 'LIMBAH',
                  'KOMPOS ', 'KOMPOSTING', 'PENGOMPOSAN']),

    ('PP1-EM', 3, ['ENERGI LISTRIK', 'ENERGI HIJAU', 'TURBIN ANGIN', 'ELECTRICITY',
                   'SAKELAR LISTRIK', 'SAKLAR LISTRIK', 'MONITORING DATA ENERGI']),
    ('PP4-MA', 3, ['BATIMETRI', 'KEDALAMAN LAUT', 'PESISIR']),
    ('PP5-K3', 3, ['KEBISINGAN', 'K3L', 'KESELAMATAN KERJA', 'LAMA PAPARAN']),
]


REFERENCES = {
    'FSTI': {
        'key': 'FSTI',
        'label': 'Roadmap Fakultas (FSTI)',
        'outputFile': 'roadmap_mapping.json',
        'categoryLabel': 'Pilar Strategis',
        'reference': 'Roadmap Penelitian, PkM, dan Renstra FSTI ITK 2025-2029',
        'referenceDoc': 'Roadmap FSTI versi draft selaras Renstra (2026), Bab 4 (hal. 10-12)',
        'validFrom': 2025,
        'validTo': 2029,
        'validityNote': ('Dokumen roadmap fakultas menyatakan PERIODE 2025-2029, dan '
                         'fakultas sendiri baru terbentuk pada 2025. Kegiatan sebelum '
                         '2025 karenanya TIDAK dapat dinilai sebagai kepatuhan terhadap '
                         'roadmap ini; pemetaannya bersifat retrospektif, yaitu untuk '
                         'menunjukkan bahwa arah riset yang sudah berjalan sejalan dengan '
                         'pilar yang kemudian ditetapkan.'),
        'scope': ('Acuan tingkat FAKULTAS. Pembagian pilarnya berbeda dengan roadmap '
                  'tingkat institut, sehingga angka pada acuan ini tidak dapat '
                  'dibandingkan langsung dengan angka pada acuan ITK.'),
        'keywordBasis': ('Dokumen roadmap fakultas memuat uraian tiap pilar dan peran '
                         'masing-masing program studi di dalamnya, tetapi TIDAK memuat '
                         'daftar topik penelitian. Karena itu kata kunci pemetaan disusun '
                         'dengan menurunkan uraian pilar dan peran prodi tersebut (misalnya '
                         'peran Teknik Biomedis "wearable biosensor untuk telemedisin" '
                         'menjadi kata kunci biosensor, wearable, telemedis), jadi bukan '
                         'kutipan langsung dari dokumen.'),
        'categories': FSTI_CATEGORIES,
        'rules': FSTI_RULES,
        'abdimas': {
            'rules': FSTI_ABDIMAS_RULES,
            'outputFile': 'abdimas_mapping.json',
            'keywordBasis': ('Bab 4 dokumen roadmap fakultas berjudul "Pilar Strategis '
                             'Integratif Riset & Abdimas", sehingga empat pilar yang sama '
                             'berlaku untuk penelitian maupun pengabdian. Daftar kata kunci '
                             'disusun terpisah karena kosakata judul pengabdian berbeda. '
                             'Perlu dicatat: roadmap fakultas tidak memiliki pilar ekonomi '
                             'maupun pariwisata, sehingga kegiatan penguatan UMKM, pemasaran '
                             'digital, dan wisata dipetakan ke Pilar 1 sebagai transformasi '
                             'digital - sesuai uraian pilar tersebut yang mencakup manajemen '
                             'proses bisnis bagi institusi pemerintah maupun korporasi. '
                             'Kata kunci juga diturunkan dari fokus PkM tiap grup riset '
                             '(desa digital, smart farming, PLTS, kesehatan, literasi digital).'),
        },
    },
    'ITK': {
        'key': 'ITK',
        'label': 'Roadmap Institut (ITK)',
        'outputFile': 'roadmap_mapping_itk.json',
        'categoryLabel': 'Sub Tema Fokus Riset',
        'reference': 'Panduan Penelitian dan Pengabdian kepada Masyarakat ITK Edisi X 2026',
        'referenceDoc': ('Panduan P2M ITK Edisi X 2026, Bab 1.1 Fokus Riset Penelitian '
                         'Institut - Tabel 1 (hal. 5-11) dan Tabel 3 Roadmap Pusat '
                         'Penelitian TIK Smart City (hal. 20-25)'),
        'validFrom': 2024,
        'validTo': 2028,
        'validityNote': ('Tabel 3 Panduan ITK memuat kolom tahun 2024 sampai 2028, '
                         'sehingga acuan ini sudah berlaku sejak 2024 - satu tahun lebih '
                         'awal daripada roadmap fakultas. Kegiatan sebelum 2024 dipetakan '
                         'secara retrospektif, bukan sebagai kepatuhan.'),
        'scope': ('Acuan tingkat INSTITUT. Judul dipetakan sampai tingkat Sub Tema di '
                  'bawah masing-masing Pusat Penelitian, sehingga lebih rinci '
                  'daripada acuan fakultas.'),
        'keywordBasis': ('Panduan ITK mencantumkan daftar topik penelitian untuk setiap '
                         'sub tema. Kata kunci yang dipakai untuk memetakan diambil '
                         'langsung dari daftar topik tersebut, dan setiap kategori '
                         'mencantumkan nomor tabel serta halaman panduannya sehingga '
                         'dapat dicek langsung ke dokumen aslinya.'),
        'categories': ITK_CATEGORIES,
        'rules': ITK_RULES,
        # Panduan ITK memiliki roadmap Abdimas TERSENDIRI (Gambar 8 hal. 59 dan
        # Tabel 9 hal. 60), terpisah dari Bidang Fokus Riset. Berkas PDF yang
        # tersedia saat ini hanya memuat sampai halaman 51, sehingga tabel
        # tersebut belum dapat dibaca. Pemetaan Abdimas acuan ITK sengaja TIDAK
        # dibuat: memakai tabel fokus riset sebagai gantinya akan salah acuan.
        'abdimas': None,
    },
}
