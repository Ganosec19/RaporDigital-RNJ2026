/* =========================================================
   RAPOR DIGITAL PAKET A / B / C  —  data kurikulum & seed
   ========================================================= */

const PAKET = {
  A: {
    kode: 'A',
    judul: 'PROGRAM PAKET A SETARA SD',
    jenjang: 'SD',
    kelasList: ['I', 'II', 'III', 'IV', 'V', 'VI'],
    tingkatan: '2',
    kkm: 70,
    umum: [
      ['pabp', 'Pendidikan Agama dan Budi Pekerti'],
      ['ppkn', 'Pendidikan Pancasila dan Kewarganegaraan'],
      ['bindo', 'Bahasa Indonesia'],
      ['mat', 'Matematika'],
      ['ipa', 'Ilmu Pengetahuan Alam (IPA)'],
      ['ips', 'Ilmu Pengetahuan Sosial (IPS)'],
    ],
    khusus: [
      ['mancakrida', 'Mancakrida & Kunjungan Museum (Outbond-Outing Class)'],
      ['wajib', 'Keterampilan Wajib ( SBK, PJOK, Prakarya)'],
      ['ketpilihan', 'Keterampilan Pilihan ( Olah kata (Word Processing), Hantaran)'],
    ],
  },

  B: {
    kode: 'B',
    judul: 'PROGRAM PAKET B SETARA SMP',
    jenjang: 'SMP',
    kelasList: ['VII', 'VIII', 'IX'],
    tingkatan: '3',
    kkm: 70,
    umum: [
      ['pabp', 'Pendidikan Agama dan Budi Pekerti'],
      ['ppkn', 'Pendidikan Pancasila dan Kewarganegaraan'],
      ['bindo', 'Bahasa Indonesia'],
      ['mat', 'Matematika'],
      ['ipa', 'Ilmu Pengetahuan Alam (IPA)'],
      ['ips', 'Ilmu Pengetahuan Sosial (IPS)'],
      ['bing', 'Bahasa Inggris'],
    ],
    khusus: [
      ['mancakrida', 'Mancakrida & Kunjungan Museum (Outbond-Outing Class)'],
      ['wajib', 'Keterampilan Wajib ( SBK, PJOK, Prakarya)'],
      ['ketpilihan', 'Keterampilan Pilihan ( Olah kata (Word Processing), TIK)'],
    ],
  },

  'C-IPA': {
    kode: 'C-IPA',
    judul: 'PROGRAM PAKET C SETARA SMA',
    jenjang: 'SMA',
    kelasList: ['X', 'XI', 'XII'],
    tingkatan: '4',
    kkm: 72,
    umum: [
      ['pabp', 'Pendidikan Agama dan Budi Pekerti'],
      ['ppkn', 'Pendidikan Pancasila dan Kewarganegaraan'],
      ['bindo', 'Bahasa Indonesia'],
      ['mat', 'Matematika'],
      ['sejarah', 'Sejarah Indonesia'],
      ['bing', 'Bahasa Inggris'],
    ],
    pilihanGroup: {
      judul: 'Kelompok Mata Pelajaran Pilihan (IPA)',
      items: [
        ['matpem', 'Matematika Peminatan'],
        ['fisika', 'Fisika'],
        ['kimia', 'Kimia'],
        ['biologi', 'Biologi'],
      ],
    },
    khusus: [
      ['mancakrida', 'Mancakrida & Kunjungan Museum (Outbond-Outing Class)'],
      ['wajib', 'Keterampilan Wajib ( SBK, PJOK, Prakarya & Kewirausahaan)'],
      ['ketpilihan', 'Keterampilan Pilihan ( Olah kata (Word Processing), TIK)'],
    ],
  },

  'C-IPS': {
    kode: 'C-IPS',
    judul: 'PROGRAM PAKET C SETARA SMA',
    jenjang: 'SMA',
    kelasList: ['X', 'XI', 'XII'],
    tingkatan: '4',
    kkm: 72,
    /* Nama dan urutan mapel mengikuti berkas "Nilai Paket C IPS.xlsx"
       dari PKBM, supaya kolom Excel sama persis dengan rapor. */
    umum: [
      ['pabp', 'Pendidikan Agama dan Budi Pekerti'],
      ['ppkn', 'Pendidikan Kewarganegaraan'],
      ['bindo', 'Bahasa Indonesia'],
      ['mat', 'Matematika'],
      ['sejarah', 'Sejarah Indonesia'],
      ['bing', 'Bahasa Inggris'],
    ],
    pilihanGroup: {
      judul: 'Kelompok Mata Pelajaran Pilihan (IPS)',
      items: [
        ['geografi', 'Geografi'],
        ['sejarahpem', 'Sejarah'],
        ['sosiologi', 'Sosiologi'],
        ['ekonomi', 'Ekonomi'],
      ],
    },
    khusus: [
      ['mancakrida', 'Public Speaking (Pemberdayaan)'],
      ['wajib', 'Keterampilan Wajib (SBK, PJOK, Prakarya & Kewirausahaan)'],
      ['ketpilihan', 'Teknologi Informasi dan Komunikasi'],
    ],
  },
};

/* Tingkatan setara PKBM, bukan kelas sekolah formal:
   1 Awal (kelas 1-3), 2 Dasar (4-6), 3 Terampil 1 (7-8),
   4 Terampil 2 (kelas 9), 5 Mahir 1 (10-11), 6 Mahir 2 (kelas 12). */
const TINGKATAN_SETARA = {
  1: '1', 2: '1', 3: '1',
  4: '2', 5: '2', 6: '2',
  7: '3', 8: '3',
  9: '4',
  10: '5', 11: '5',
  12: '6',
};
const DERAJAT_SETARA = {
  '1': 'Awal', '2': 'Dasar', '3': 'Terampil 1',
  '4': 'Terampil 2', '5': 'Mahir 1', '6': 'Mahir 2',
};
const ROMAN_KELAS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/* Kelas (X, 10, "kelas 10") -> nomor kelas 1..12 */
function nomorKelas(kelas) {
  const teks = String(kelas == null ? '' : kelas).trim().toUpperCase().replace(/^KELAS\s+/, '');
  if (!teks) return 0;
  const roman = ROMAN_KELAS.indexOf(teks);
  if (roman > 0) return roman;
  const n = parseInt(teks, 10);
  return n >= 1 && n <= 12 ? n : 0;
}

/* Kelas -> tingkatan setara ("1".."6") */
function tingkatanSetara(kelas) {
  return TINGKATAN_SETARA[nomorKelas(kelas)] || '';
}

/* Tingkatan setara -> derajat kompetensi ("Mahir 1", ...) */
function derajatSetara(tingkatan) {
  return DERAJAT_SETARA[String(tingkatan || '').trim()] || '';
}

const PAKET_LABEL = {
  A: 'Paket A — setara SD',
  B: 'Paket B — setara SMP',
  'C-IPA': 'Paket C — SMA (IPA)',
  'C-IPS': 'Paket C — SMA (IPS)',
};

/* Semua mata pelajaran dalam satu paket, berurutan. */
function daftarMapel(paket) {
  const c = PAKET[paket] || PAKET.A;
  const out = [];
  c.umum.forEach(([key, nama]) => out.push({ key, nama, grup: 'umum' }));
  if (c.pilihanGroup) c.pilihanGroup.items.forEach(([key, nama]) => out.push({ key, nama, grup: 'pilihan' }));
  c.khusus.forEach(([key, nama]) => out.push({ key, nama, grup: 'khusus' }));
  return out;
}

/* ---------------------------------------------------------
   Data awal (semua generik / placeholder, bisa diganti)
   --------------------------------------------------------- */
const DEFAULT_SCHOOL = {
  namaSekolah: 'PKBM RISTEK NUSANTARA JAYA',
  npsn: 'P0000000',
  alamat: 'Jl. Kiasmawi No. 13, RT.003/RW.005, Kalijaya\nCikarang Barat, Kab. Bekasi',
  alamatHeader: 'Jl. Kiasmawi No. 13, Kalijaya, Cikarang Barat - Kab. Bekasi',
  kodePos: '00000',
  website: 'www.sekolah.sch.id',
  email: 'email@sekolah.sch.id',
  telepon: '08xx-xxxx-xxxx',
  kepalaSekolah: 'NAMA KEPALA SEKOLAH',
  nipKepala: '-',
  waliKelas: 'NAMA WALI KELAS',
  nipWali: '-',
  waliKelasTahun: {},
  tempatTtd: '',
  logo: '',
  logoTinggi: 26,
  logoSampul: 60,
  ttdKepala: '',
  ttdKepalaSize: 16,
  ttdGuru: '',
  ttdGuruSize: 16,
  ttdGuruTahun: {},
  stempel: '',
  stempelSize: 32,
  watermark: '',
  watermarkOpacity: 10,
  watermarkSize: 150,
  predikatA: 80,
  predikatB: 70,
  predikatC: 60,
};

function seedDB(paket) {
  /* Kelas awal contoh mengikuti paket: Paket C mulai kelas X. */
  const kelasAwal = (paket === 'C-IPA' || paket === 'C-IPS') ? 'X'
    : (paket === 'B' ? 'VII' : 'IV');
  const siswa = {
    id: 's1',
    noRapor: '2',
    nama: 'Faisal Farid',
    nipd: '0',
    nisn: '0000000000',
    tempatLahir: 'Tempat Lahir',
    tanggalLahir: '2015-06-16',
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    anakKe: '1',
    alamat: 'Jl. Kiasmawi No. 13, RT.003/RW.005, Kalijaya, Cikarang Barat, Kab. Bekasi',
    telepon: '-',
    diterimaKelas: kelasAwal,
    diterimaTanggal: '2025-08-27',
    diterimaSebagai: 'Peserta Didik',
    ayah: 'NAMA AYAH',
    ibu: 'NAMA IBU',
    pekerjaanAyah: 'Wiraswasta',
    pekerjaanIbu: 'Ibu Rumah Tangga',
    wali: '-',
    pekerjaanWali: '-',
    paket: (paket && PAKET[paket]) ? paket : 'A',
    foto: '',
    records: {},
  };

  siswa.records['2025/2026|Ganjil'] = {
    kelas: kelasAwal,
    tingkatan: tingkatanSetara(kelasAwal),
    tahun: '2025/2026',
    semester: 'Ganjil',
    nilai: {
      pabp: 82, ppkn: 83, bindo: 83, mat: 83, ipa: 80, ips: 82,
      mancakrida: 84, wajib: 85, ketpilihan: 83,
    },
    kkm: {},
    capaian: {
      pabp: 'Mampu beribadah dengan lebih mandiri, disiplin, dan menunjukkan tanggung jawab dalam kehidupan sehari-hari.',
      ppkn: 'Peserta didik memahami nilai-nilai dasar Pancasila dan mampu menjelaskan contoh penerapannya di lingkungan sekolah.',
      bindo: 'Peserta didik mampu menulis paragraf dengan struktur jelas dan memahami teks bacaan sederhana.',
      mat: 'Peserta didik mampu melakukan operasi hitung bilangan lebih kompleks serta memahami konsep pecahan.',
      ipa: 'Peserta didik memahami konsep energi, gaya, dan perubahannya melalui kegiatan belajar dan percobaan sederhana.',
      ips: 'Peserta didik memahami keragaman budaya, suku, dan agama di Indonesia.',
      mancakrida: 'Peserta didik memahami keragaman budaya, suku, dan agama di Indonesia.',
      wajib: 'Peserta didik memahami unsur seni musik, tari, dan rupa, serta mampu mengekspresikan dalam karya.',
      ketpilihan: 'Peserta didik mampu menyusun teks dengan rapi menggunakan aplikasi pengolah kata.',
    },
    absensi: { izin: '-', sakit: '-', alpa: '-' },
    ekskul: [
      { nama: 'Badminton', predikat: 'A', keterangan: 'Peserta didik memahami teknik dasar bulu tangkis dengan baik.' },
      { nama: 'Organisasi WB PKBM', predikat: 'A', keterangan: 'Peserta didik memahami peran anggota organisasi dengan baik.' },
      { nama: 'English Club', predikat: 'A', keterangan: 'Peserta didik mampu menyusun kalimat sederhana dalam bahasa Inggris.' },
    ],
    catatan: 'Sudah menunjukkan perkembangan yang positif, pertahankan usaha dan tingkatkan disiplin agar prestasi semakin meningkat.',
    ttdTeks: 'Cikarang, 21 Desember 2025',
    tempat: '',
    tanggal: '',
  };

  /* Paket C IPS: capaian contoh dikosongkan supaya placeholder langsung
     terisi capaian dari berkas "Nilai Paket C IPS.xlsx" (CAPAIAN_CIPS). */
  if (paket === 'C-IPS') siswa.records['2025/2026|Ganjil'].capaian = {};

  return { school: JSON.parse(JSON.stringify(DEFAULT_SCHOOL)), students: [siswa] };
}

/* ------------------------------------------------------------------
   Capaian kompetensi bawaan Paket C — IPS (lengkap 6 semester).
   Sumber: "Capaian kompetensi Paket C IPS.xls" dari PKBM Ristek
   Nusantara Jaya. Dipakai sebagai isi awal; guru tetap bisa
   mengubah tiap sel secara manual. Kelas 12 Genap memang kosong
   di file sumber, jadi ikut kosong.
   ------------------------------------------------------------------ */
const CAPAIAN_CIPS = {
  pabp: {
    "10|Ganjil": "Peserta didik mampu menganalisis hubungan sejarah eksistensi Kepercayaan Terhadap Tuhan Yang Maha Esa dengan dinamika politik Indonesia dan perjuangan tokoh-tokohnya",
    "10|Genap": "Peserta didik memahami hubungan keagungan Tuhan Yang Maha Esa dengan ketaatan",
    "11|Ganjil": "Peserta didik mampu menganalisis konsep prosedural penanaman sikap budi pekerti luhur dan penerapannya dalam diri, dan bermasyarakat, serta dalam kehidupan berbangsa dan bernegara berdasarkan nilai-nilai Pancasila",
    "11|Genap": "Peserta didik mampu menganalisis pola spiritualitas dalam ritual Kepercayaan Terhadap Tuhan Yang Maha Esa, serta menghubungkan dengan kearifan lokal dalam adat istiadat, dankesenian tradisional daerah masing-masing",
    "12|Ganjil": "Peserta didik mampu menganalisis berbagai ketentuan dalam ritual Kepercayaan Terhadap Tuhan Yang Maha Esa sebagai benteng pengendalian diri untuk secara konsisten menjalankan kewajiban dan menjauhi larangan dalam ajaran Kepercayaan Terhadap Tuhan Yang Maha Esa.",
    "12|Genap": "",
  },
  ppkn: {
    "10|Ganjil": "Peserta didik mampu menganalisis cara pandang para perumus Pancasila tentang dasar negara; menganalisis kedudukan Pancasila sebagai dasar negara, pandangan hidup bangsa, dan ideologi negara.",
    "10|Genap": "Peserta didik menerapkan perilaku taat hukum berdasarkan peraturan yang berlaku untuk mewujudkan harmoni dengan sesama manusia dan lingkungan; menganalisis tata urutan peraturan perundang-undangan di Indonesia; menganalisis makna kedudukan Pancasila sebagai sumber dari segala sumber hukum negara",
    "11|Ganjil": "Peserta didik mampu mendeskripsikan rumusan dan keterkaitan sila-sila dalam Pancasila; menganalisis peluang dan tantangan penerapan nilai-nilai Pancasila dalam kehidupan global dalam konteks Pancasila sebagai ideologi negara dan membiasakan perilaku yang sesuai dengan nilai-nilai Pancasila sebagai identitas nasional dalam kehidupan sehari-hari",
    "11|Genap": "Peserta didik mampu menganalisis dinamika pemberlakuan undang-undang dasar 1945; menunjukkan sikap demokratis berdasarkan Undang-Undang Dasar Negara Republik Indonesia Tahun 1945 dalam era keterbukaan informasi; menganalisis kasus pelanggaran hak dan pengingkaran kewajiban warga negara dan merumuskan solusi dari permasalahan tersebut sebagai upaya perlindungan hukum; menganalisis makna kesatuan Pancasila dengan Undang-Undang Dasar Negara Republik Indonesia Tahun 1945",
    "12|Ganjil": "Peserta didik mampu menganalisis potensi konflik dan memberi solusi yang berkeadilan terhadap permasalahan keberagaman di masyarakat; merancang kegiatan bersama dengan prinsip gotong royong dalam praktik hidup sehari-hari",
    "12|Genap": "",
  },
  bindo: {
    "10|Ganjil": "Peserta didik dapat menginterpretasi informasi untuk mengungkapkan gagasan dan perasaan (simpati, peduli, dan empati) dari berbagai tipe teks berwujud teks visual dan/atau audiovisual secara kreatif; mengevaluasi kualitas dan/atau kredibilitas dari berbagai tipe teks berwujud teks visual dan/atau audiovisual menggunakan sumber informasi lain; dan membandingkan isi teks",
    "10|Genap": "Peserta didik mampu menulis gagasan, pandangan, arahan, pesan, dan/atau imajinasi dalam berbagai tipe teks secara logis, kritis, dan kreatif; dan memublikasikan hasil karya di media cetak, elektronik, dan/atau digital.",
    "11|Ganjil": "Peserta didik mampu mengevaluasi gagasan, perasaan, pandangan, arahan, dan/atau pesan dari teks nonsastra berbentuk teks aural (teks yang dibacakan dan/atau didengarkan); dan mengapresiasi teks sastra berbentuk teks aural",
    "11|Genap": "Peserta didik mampu mengevaluasi informasi berupa gagasan, perasaan, pandangan, arahan, dan/ atau pesan dari berbagai tipe teks berwujud teks visual dan/atau audiovisual untuk menemukan makna yang tersurat dan tersirat berdasarkan kaidah logika berpikir",
    "12|Ganjil": "Peserta didik dapat mempresentasikan gagasan, perasaan, pandangan, arahan, pesan, dan/atau kreativitas berbahasa dalam berbagai tipe teks berbentuk monolog, dialog, dan/atau gelar wicara dan/atau berbagai tipe teks secara logis, sistematis, kritis, dan kreatif sesuai dengan norma kesopanan dan budaya Indonesia;",
    "12|Genap": "",
  },
  mat: {
    "10|Ganjil": "Peserta ddik dapat menyelesaikan masalah yang berkaitan dengan sistem pertidaksamaan linear dua variabel; menyelesaikan masalah yang berkaitan dengan persamaan dan fungsi kuadrat (termasuk akar imajiner), serta persamaan eksponensial (berbasis/ bilangan pokok sama) dan fungsi eksponensial.",
    "10|Genap": "Peserta didik mampu merepresentasikan dan menginterpretasi data dengan cara menentukan jangkauan kuartil dan interkuartil; membuat dan menginterpretasi diagram box plot dan menggunakannya untuk membandingkan himpunan data; menentukan dan menggunakan dari box plot, histogram dan dot plot sesuai dengan natur (karakteristik) data dan kebutuhan",
    "11|Ganjil": "Peserta didik dapat menjelaskan barisan dan deret (aritmetika dan geometri), menerapkannya pada beragam masalah terutama masalah bunga tunggal dan majemuk, memodelkan pinjaman dan investasi dengan bunga majemuk dan anuitas, serta menyelidiki (secara numerik atau grafis) pengaruh masing-masing parameter (suku bunga, periode pembayaran) dalam model tersebut",
    "11|Genap": "Peserta didik dapat menentukan fungsi invers, komposisi fungsi, dan transformasi fungsi untuk memodelkan situasi dunia nyata menggunakan fungsi yang sesuai (linear, kuadrat, eksponensial)",
    "12|Ganjil": "Peserta didik mampu menerapkan, mengidentifikasi dan menjelaskan hubungan antara unsur-unsur lingkaran untuk menyelesaikan masalah.",
    "12|Genap": "",
  },
  sejarah: {
    "10|Ganjil": "Peserta didik menerapkan proses berpikir sejarah, melakukan literasi sejarah, penelitian sejarah, dan menunjukkan kesadaran sejarah melalui proses inkuiri; dan mengevaluasi nilai-nilai yang terkandung dalam sejarah untuk dapatdikontekstualisasikan dalam kehidupan masa sekarang",
    "10|Genap": "Peserta didik dapat menerapkan secara spesifik keterampilan proses belajar sejarah mencakup keteram pilan berpikir diakronis (kronologis) dan sinkronis, pemahaman sejarah, analisis dan interpretasi sejarah, kemampuan riset sejarah, literasi sejarah, analisis isu kesejarahan serta pengambilan keputusan, dan kebermaknaan peristiwa sejarah.",
    "11|Ganjil": "Peserta didik menunjukan kesadaran sejarah melalui proses berpikir sejarah, pemahaman yang empatik melalui kegiatan literasi sejarah, meneliti dan menulis sejarah, serta mengaplikasikan sejarah dunia berwawasan global dan dikaitkan dengan sejarah Indonesia yang menghasilkan projek sejarah dalam bentuk produk digital atau nondigital",
    "11|Genap": "Peserta didik mampu menerapkan secara spesifik proses berpikir historis dikembangkan dengan kriteria signifikansi sejarah, pencarian sumber sejarah, perubahan, keberlanjutan dan keberulangan, Signifikansi sejarah, Pencarian sumber sejarah, perubahan, keberlanjutan dan keberulangan, Perkembangan dan keruntuhan, Keruangan sejarah, Empati dan keputusan moral, Pelaku sejarah",
    "12|Ganjil": "Peserta didik dapat mengaplikasikan keterampilan berpikir sejarah dalam mengkritisi peristiwa masa lalu yang relevan dengan bidang kejuruannya.",
    "12|Genap": "",
  },
  bing: {
    "10|Ganjil": "Peserta didik mampu memahami alur informasi secara keseluruhan, gagasan utama dan detail dalam teks lisan fiksi dan non fiksi mengenai berbagai macam topik yang relevan dengan topik sehari-hari atau isu terkini; menggunakan bahasa Inggris untuk mengungkapkan pendapat dan mempertahankan argumen tentang topik yang dibahas.",
    "10|Genap": "Peserta didik mampu mengomunikasikan gagasan dan pengalaman mereka secara tertulis atau multimodal dalam berbagai jenis teks fiksi dan nonfiksi dengan menggunakan berbagai media presentasi (cetak dan digital) untuk mencapai tujuan tertentu dengan struktur teks dan unsur kebahasaan yang tepat",
    "11|Ganjil": "Peserta didik menggunakan bahasa Inggris untuk mengungkapkan pendapat dan mempertahankan argumen tentang topik yang dibahas.",
    "11|Genap": "Peserta didik menunjukkan strategi koreksi dalam kaidah menulis baik dengan bantuan pendidik maupun mandiri; mengungkapkan pendapat dan mempertahankan argumen tentang isu terkini atau topik yang terkait mata pelajaran lain.",
    "12|Ganjil": "Peserta didik memahami alur cerita atau informasi dari teks narasi, eksposisi, dan diskusi tentang isu terkini dan topik terkait mata pelajaran lain secara lisan atau multimodal;",
    "12|Genap": "",
  },
  geografi: {
    "10|Ganjil": "Peserta didik mampu memahami hakikat geografi, pendekatan, prinsip, dan konsep geografi. Menunjukkan kemampuan membaca peta serta menganalisis hubungan antar ruang dan wilayah.",
    "10|Genap": "Peserta didik dapat memahami dinamika litosfer dan atmosfer serta dampaknya terhadap kehidupan. Mampu menjelaskan fenomena geosfer dan menunjukkan kesadaran terhadap mitigasi bencana alam.",
    "11|Ganjil": "Peserta didik mampu menganalisis dinamika hidrosfer dan biosfer serta dampaknya terhadap kehidupan. Menunjukkan keterampilan dalam menginterpretasi data spasial dan pemanfaatan sumber daya alam secara bijak.",
    "11|Genap": "Peserta didik memahami dinamika kependudukan dan pembangunan, serta keterkaitannya dengan lingkungan dan kualitas hidup. Mampu menggunakan data kependudukan untuk menganalisis permasalahan wilayah.",
    "12|Ganjil": "Peserta didik 'memahami pola keanekaragaman hayati Indonesia dan dunia; memahami karakteristik geografi penduduk di wilayah Indonesia; memahami perubahan iklim, kebencanaan, dan lingkungan hidup sebagai bagian yang tak terpisahkan dari kondisi alam Indonesia; dan memahami kewilayahan dan pembangunan serta kerja sama antarnegara.",
    "12|Genap": "",
  },
  sejarahpem: {
    "10|Ganjil": "Peserta didik memahami konsep berpikir sejarah serta mengenali peninggalan dan kehidupan masa praaksara dan sejarah awal di Indonesia. Mampu menghubungkan peristiwa masa lalu dengan kehidupan masa kini.",
    "10|Genap": "Peserta didik mampu menjelaskan perkembangan kerajaan-kerajaan Hindu-Buddha dan Islam di Indonesia serta pengaruhnya terhadap kehidupan sosial budaya. Menunjukkan kemampuan menganalisis keberlanjutan dan perubahan dalam sejarah Indonesia.",
    "11|Ganjil": "Peserta didik dapat memahami proses masuk dan berkembangnya kolonialisme dan imperialisme Barat di Indonesia. Mampu menganalisis perlawanan rakyat Indonesia terhadap penjajahan.",
    "11|Genap": "Peserta didik mampu menjelaskan perjuangan nasional menuju kemerdekaan serta peran tokoh-tokoh nasional. Menunjukkan pemahaman terhadap dinamika perjuangan bangsa dalam mencapai dan mempertahankan kemerdekaan.",
    "12|Ganjil": "Peserta didik memahami masa awal kemerdekaan hingga era Orde Baru. Mampu menganalisis tantangan dan dinamika kehidupan sosial-politik dan ekonomi Indonesia setelah merdeka.",
    "12|Genap": "",
  },
  sosiologi: {
    "10|Ganjil": "Peserta didik mampu memahami fungsi sosiologi sebagai ilmu yang secara kritis mengkaji masyarakat.",
    "10|Genap": "Peserta didik mampu melakukan penelitian sosial sederhana dengan memilih metode yang tepat untuk mengamati, menanya, mengumpulkan informasi, mengorganisasikan infromasi, menarik kesimpulan, dan mengomunikasikan hasil penelitian tentang berbagai keragaman gejala sosial dengan konsep dasar sosiologi",
    "11|Ganjil": "Peserta didik mampu menjelaskan terjadinya kelompok sosial dan mengidentifikasi berbagai permasalahan sosial akibat hubungan antarkelompok sosial.",
    "11|Genap": "Peserta didik mampu melakukan penelitian sosial berorientasi pemecahan masalah dari permasalahan sosial, konflik dan kekerasan yang terjadi di tengah-tengah masyarakat dan mengomunikasikan hasil penelitiannya.",
    "12|Ganjil": "Peserta didik murid mampu berpikir kritis dan kreatif; melakukan kajian literasi atas fenomena sosiologi, menganalisis, menyajikan, melaporkan dan mengomunikasikan hasil kajian",
    "12|Genap": "",
  },
  ekonomi: {
    "10|Ganjil": "Peserta didik mampu memahami konsep dasar ilmu ekonomi, prinsip ekonomi, dan peran pelaku ekonomi dalam kegiatan ekonomi. Menunjukkan kemampuan berpikir kritis dalam menganalisis masalah kelangkaan dan pilihan ekonomi.",
    "10|Genap": "Peserta didik menunjukkan pemahaman terhadap konsep permintaan, penawaran, harga pasar, serta peran pasar dalam perekonomian. Mampu menganalisis faktor-faktor yang mempengaruhi keseimbangan pasar dengan pendekatan logis dan sistematis.",
    "11|Ganjil": "Peserta didik mampu menjelaskan kegiatan ekonomi rumah tangga konsumen dan produsen, serta memahami struktur pasar. Menunjukkan kemampuan dalam membandingkan berbagai bentuk pasar dan dampaknya terhadap perilaku produsen dan konsumen.",
    "11|Genap": "Peserta didik memahami sistem ekonomi dan peran pemerintah dalam perekonomian. Mampu menjelaskan kebijakan fiskal dan moneter, serta menganalisis pengaruhnya terhadap stabilitas ekonomi makro.",
    "12|Ganjil": "Peserta didik mampu menjelaskan konsep pertumbuhan dan pembangunan ekonomi, indikator makroekonomi, serta permasalahan ekonomi nasional. Menunjukkan kepedulian terhadap isu-isu ekonomi yang aktual dan relevan.",
    "12|Genap": "",
  },
  mancakrida: {
    "10|Ganjil": "Peserta didik mampu menyusun dan menyampaikan materi pidato, presentasi, atau opini secara runtut, logis, dan sesuai dengan tujuan komunikasi.",
    "10|Genap": "Peserta didik menunjukkan penguasaan teknik berbicara yang sangat baik, termasuk intonasi, artikulasi, volume suara, serta penggunaan jeda secara efektif.",
    "11|Ganjil": "Peserta didik menunjukkan rasa percaya diri yang tinggi saat berbicara di depan umum, serta mampu mengatasi rasa gugup dengan baik.",
    "11|Genap": "Peserta didik mampu menggunakan bahasa tubuh, ekspresi wajah, dan gerakan tangan secara tepat dan mendukung penyampaian pesan.",
    "12|Ganjil": "Peserta didik mampu membangun interaksi yang baik dengan audiens melalui kontak mata, respon terhadap pertanyaan, dan adaptasi terhadap suasana.",
    "12|Genap": "",
  },
  wajib: {
    "10|Ganjil": "Peserta didik menunjukkan kemampuan berkarya seni dengan kreativitas tinggi dan teknik yang sangat baik, serta mampu mengekspresikan ide secara artistik melalui berbagai media.",
    "10|Genap": "Peserta didik menunjukkan keterampilan motorik yang sangat baik dalam berbagai aktivitas olahraga serta menerapkan prinsip-prinsip kebugaran jasmani dengan konsisten.",
    "11|Ganjil": "Peserta didik mampu merencanakan dan melaksanakan kegiatan kewirausahaan dengan sangat baik, termasuk pengelolaan sumber daya, kreativitas produk, dan pemasaran.",
    "11|Genap": "Peserta didik mengikuti kegiatan seni dan mampu mengapresiasi karya seni dari berbagai budaya dengan sikap terbuka dan kritis.",
    "12|Ganjil": "Sangat aktif berpartisipasi dalam kegiatan olahraga, menunjukkan semangat sportifitas, dan mampu menjaga kesehatan serta kebugaran tubuh secara mandiri.",
    "12|Genap": "",
  },
  ketpilihan: {
    "10|Ganjil": "Peserta didik mampu mengoperasikan perangkat teknologi informasi dengan sangat baik, termasuk penggunaan perangkat lunak dasar dan aplikasi produktivitas.",
    "10|Genap": "Peserta didik menunjukkan kemampuan membuat dan mengelola dokumen digital secara rapi dan sistematis sesuai dengan standar yang berlaku.",
    "11|Ganjil": "Peserta didik mampu memanfaatkan teknologi informasi untuk mencari, mengolah, dan menyajikan informasi secara efektif dan efisien.",
    "11|Genap": "Peserta didik memahami konsep dasar keamanan data dan etika digital, serta menerapkannya secara konsisten dalam kegiatan penggunaan teknologi.",
    "12|Ganjil": "Peserta didik mampu bekerja secara mandiri maupun kolaboratif dalam proyek berbasis teknologi informasi dengan hasil yang memuaskan.",
    "12|Genap": "",
  },
};

/* Capaian bawaan untuk satu mapel, kelas, dan semester.
   Hanya untuk paket C-IPS; paket lain mengembalikan teks kosong. */
function capaianBawaan(paket, key, kelas, semester) {
  if (paket !== 'C-IPS' || !CAPAIAN_CIPS[key]) return '';
  const n = nomorKelas(kelas);
  const sm = /genap/i.test(String(semester || '')) ? 'Genap'
    : (/ganjil/i.test(String(semester || '')) ? 'Ganjil' : '');
  if (!sm || n < 10 || n > 12) return '';
  return CAPAIAN_CIPS[key][n + '|' + sm] || '';
}
/* ---------------------------------------------------------
   Utilitas kecil (dipakai app.js & rapor.js)
   --------------------------------------------------------- */
function norm(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function predikat(nilai, school) {
  const n = Number(nilai);
  if (nilai === '' || nilai == null || isNaN(n)) return '';
  const a = Number(school.predikatA) || 80;
  const b = Number(school.predikatB) || 70;
  const c = Number(school.predikatC) || 60;
  if (n >= a) return 'A';
  if (n >= b) return 'B';
  if (n >= c) return 'C';
  return 'D';
}

const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function tanggalIndo(iso) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return Number(m[3]) + ' ' + NAMA_BULAN[Number(m[2]) - 1] + ' ' + m[1];
}
