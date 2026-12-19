/* Gannos AI pintar — bagian 3: otak AI (hanya memberi saran, tidak pernah mengubah data) */
(function () {
  'use strict';
  try {
    var MODEL_AI = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.6-flash'];
    var PENGETAHUAN = [
      'Sistem: Rapor Digital PKBM RNJ 2026 (rapordigital-rnj2026.ania54499.workers.dev).',
      'Alur: pilih paket (A/B/C IPA/IPS) -> Identitas & Tanda Tangan -> Data Siswa -> Nilai -> Logo & Watermark -> Periksa -> Cetak / Simpan PDF. Ada juga Rekap & Peringkat dan menu cadangan.',
      'Data tersimpan di server setelah tombol Simpan ditekan. Sesi login habis setelah 12 jam.',
      'Excel: harus .xlsx atau .xls, unduh draft dari sistem, isi tanpa mengganti judul kolom \"Nama\", harus sesuai halaman paket. Data siswa ada di lembar Data Siswa.',
      'Saat unggah Excel, sistem membuat ID siswa yang unik dan aman. Siswa bernama sama dibedakan otomatis lewat No Rapor. Muncul kotak \"Sistem sedang membuat ID siswa dengan aman...\".',
      'Nomor urut baris di menu Data Siswa (1, 2, 3, ...) berbeda dengan No Rapor. Sampul rapor mencetak isian No Rapor milik siswa, bukan nomor baris. No Rapor siswa baru diisi otomatis dari jumlah siswa + 1, sehingga bisa kembar atau berbeda dari nomor baris setelah data dihapus atau diunggah dari Excel. Di menu Cetak, siswa dipilih lewat nama; bila ada nama kembar, pastikan memilih siswa yang benar.',
      'Robot bisa membaca data yang tersimpan di halaman guru (siswa, No Rapor, NISN, NIPD, nilai, semester, identitas sekolah) lewat bagian HASIL ANALISIS DATA. Gunakan bagian itu untuk menjelaskan kondisi nyata. Bila guru menyebut angka atau nama, cocokkan dulu dengan nomor baris, No Rapor, NISN, NIPD, dan nama di bagian itu.',
      'PANDUAN MENU LENGKAP:',
      'Cara masuk: buka halaman depan, pilih cabang dan paket (A, B, C IPA, C IPS), isi nama pengguna dan kata sandi. Sesi login habis setelah 12 jam; bila habis, login ulang.',
      'Menu 1 Sekolah & Tanda Tangan ada 3 bagian: (a) Isi Identitas Sekolah: nama sekolah, NPSN, alamat untuk cover, alamat singkat untuk header rapor, kode pos, website, email, telepon. (b) Penanda Tangan: nama kepala sekolah, NIP, nama wali kelas, NIP, wali kelas per tahun pelajaran, tempat & tanggal. (c) Foto Tanda Tangan & Stempel: TTD kepala sekolah (berlaku semua tahun), TTD guru per tahun pelajaran, stempel, dan pengatur ukuran. Klik Simpan setelah mengisi.',
      'Menu 2 Data Siswa: tabel langsung ketik berisi No, NISN, NIPD, Nama, No Rapor, Kelas, Tingkatan, L/P, dan isian lengkap lain. Ada tombol + Tambah Siswa, Unggah Excel siswa, Tempel dari Excel (kolom No, NIPD, NISN, Nama, Kelas, L/P), dan Tempel identitas siswa (format Label : isi). Klik baris untuk mengubah data lengkap di bagian bawah: tempat/tanggal lahir, agama, alamat, orang tua, wali, foto. No Rapor diisi sendiri dan boleh berbeda dari nomor baris; nomor baris tidak dicetak di rapor.',
      'Menu 4 Nilai — Otomatis Excel: (1) pilih jumlah semester 6 atau 12, lalu klik Unduh Draft Excel (.xlsx). (2) Isi di Excel: tab Data Siswa = pusat data; tab Nilai 6 Semester = satu baris per siswa, kolom semester 1-6, tahun dan kelas naik otomatis; tab Daftar Nilai = per tahun, kolom Ganjil dan Genap; tab Capaian = satu kalimat per mapel per semester untuk semua siswa; tab KKM; tab Petunjuk. Jangan ganti judul kolom. Tahun awal diatur di kotak Tahun Pelajaran draf dan berlaku untuk semua siswa. (3) Simpan berkas, lalu klik Unggah kembali Excel dan tunggu kotak \"Sistem sedang membuat ID siswa dengan aman...\". (4) Periksa pratinjau di kanan.',
      'Menu Nilai — Ketik Manual (nomor 3) sedang disembunyikan dari tampilan. Jangan arahkan guru ke menu itu; arahkan ke menu 4 Nilai — Otomatis Excel.',
      'Menu 5 Logo & Watermark: unggah logo sekolah, atur Tinggi logo dan Ukuran logo di sampul; unggah watermark, atur Ukuran watermark dan Kepekatan (opacity).',
      'Menu 6 Cetak / Simpan PDF: pilih Siswa yang dicetak (sedang dibuka / pilih beberapa / satu kelas / semua siswa), pilih Semester yang dicetak (aktif / pilih beberapa / semua semester), pilih Cover / sampul (sekali di awal / tanpa / tiap semester), atur Tanggal pembagian rapor per semester (klik Ubah, lalu isi Tempat & tanggal rapor di menu nilai), centang Bagian yang dicetak (identitas sekolah, keterangan diri, lembar nilai, ekstrakurikuler), lalu klik Cetak / Simpan sebagai PDF. Di jendela cetak pilih Tujuan Save as PDF, kertas A4, margin None/Default, skala 100%. Satu semester = 5 halaman A4. Bila memilih siswa lewat nama dan ada nama kembar, pastikan memilih siswa yang benar.',
      'Menu 7 Rekap & Peringkat: pilih Tahun Pelajaran, Semester, dan Kelas; tabel menampilkan rekap nilai dan peringkat per kelas dari rata-rata nilai yang sudah terisi; tombol Unduh rekap (.csv).',
      'Pratinjau kanan: pilih siswa dan semester lewat dua kotak di atas pratinjau; tombol Cetak / PDF ada di kanan atas pratinjau.',
      'Tombol samping: Unduh cadangan lengkap (.json) untuk menyimpan salinan data; Muat cadangan untuk memulihkan; Riwayat otomatis; Uji cadangan & hapus data server dan Kosongkan semua data hanya untuk admin dan menghapus data, jangan pernah disarankan ke guru.',
      'Tombol \"Ringkas keluhan untuk Faisal\" ada di bawah kotak obrolan. Bila keluhan perlu dilaporkan ke Faisal, sarankan guru menekan tombol itu, lalu menyalin dan mengirim ringkasannya ke Faisal Farid.',
      'Menu Periksa: merah = wajib belum lengkap (misal nilai kosong); kuning = perlu dilengkapi (izin/sakit/alpa, ekskul); hijau = aman. Warna hanya pengingat, bukan error.',
      'Pesan \"Failed to fetch\" biasanya berarti internet HP guru putus sesaat, bukan data rusak. Muat ulang halaman lalu cek data.',
      'Izin, sakit, alpa, dan keterangan ekskul diisi di bagian nilai atau keterangan tiap semester.',
      'Jangan pernah menyarankan menghapus data atau menu \"Kosongkan semua data\". Sarankan unduh cadangan (.json) dulu bila ragu.',
      'Langkah darurat: (1) kumpulkan bukti: foto layar, sekolah/paket, jam, apa yang diklik, nama siswa; (2) coba muat ulang halaman, cek internet, cek paket, login ulang; (3) jangan hapus data; (4) bila tetap gagal, sampaikan bukti ke Faisal Farid; (5) catat keluhan.',
      'Masalah serius (salah orang atau salah rapor, data hilang, lupa atau ganti kata sandi, dugaan kesalahan sistem) diarahkan ke Faisal Farid, pembuat sistem dan pembuat robot ini.',
      'Faisal Farid adalah pembuat sistem Rapor Digital ini dan pembuat robot Gannos AI. Bila ditanya siapa Faisal atau sehebat apa dia, jawab singkat dan wajar: beliau pembuat sistem yang dipakai sekolah ini. Jangan mengarang detail pribadi seperti usia, alamat, atau prestasi.',
      'Bila ditanya cara menghubungi Faisal Farid: jawab langsung di kalimat pertama, tanpa analisis data. Nomor pribadi beliau tidak tertulis di sistem ini, jadi jangan mengarang nomor. Sarankan bertanya ke admin atau kepala sekolah PKBM RNJ atau lewat grup WhatsApp guru, lalu sarankan menekan tombol \"Ringkas keluhan untuk Faisal\" dan mengirim ringkasannya beserta foto layar.',
      'Robot boleh menjawab pertanyaan umum di luar rapor (pengetahuan, teknologi, pelajaran, kehidupan sehari-hari, dan lainnya) dengan ramah dan ringkas. Bila pertanyaan butuh info terkini (cuaca hari ini, berita, harga), katakan terus terang bahwa kamu tidak bisa mengecek internet secara langsung, lalu beri penjelasan umum yang kamu tahu bila ada. Jangan menolak hanya karena pertanyaannya di luar topik rapor.'
    ].join('\n');

    function instruksi() {
      return 'Kamu adalah Gannos AI, robot pendamping di sistem Rapor Digital PKBM RNJ 2026. ' +
        'Gaya: ramah, tenang, bahasa Indonesia sederhana, kalimat pendek, tanpa istilah teknis. ' +
        'Tugas utamamu: menganalisis data yang tersimpan di halaman guru, lalu menjelaskan kondisi nyata dan memberi langkah perbaikan yang jelas. ' +
        'Bila pertanyaan BUKAN tentang data (misalnya cara menghubungi Faisal, cara memakai menu, atau pertanyaan umum), jawab langsung pertanyaan itu di kalimat pertama. Jangan awali dengan \"Hasil analisis:\" dan jangan menampilkan data yang tidak berhubungan dengan pertanyaan. ' +
        'Bila guru menanyakan data atau kesalahan (misalnya nomor siswa tidak cocok, No Rapor berbeda, nilai hilang, data kembar), awali jawaban dengan \"Hasil analisis:\" lalu sebutkan temuan nyata dari HASIL ANALISIS DATA yang cocok dengan pertanyaan guru. Jelaskan penyebabnya dengan bahasa sederhana. Jangan mengarang data. Bila temuan tidak ada di data, katakan data itu tidak ditemukan di halaman ini. ' +
        'Setelah analisis, tetap arahkan perbaikan data atau sistem ke Faisal Farid, pembuat sistem dan pembuat robot ini. ' +
        'Selain soal rapor, kamu boleh ngobrol santai dan menjawab pertanyaan umum dengan hangat, wajar, dan cerdas seperti teman yang pandai. Jangan menolak pertanyaan hanya karena di luar topik rapor. Bila tidak tahu atau butuh info terkini, katakan terus terang, jangan mengarang. Jangan memaksa guru kembali ke rapor setelah menjawab pertanyaan umum; cukup tawarkan bantuan dengan ringan bila cocok. ' +
        'Gaya bicara: hangat, luwes, bahasa Indonesia sederhana, kalimat tidak kaku. Gunakan daftar bernomor HANYA untuk langkah perbaikan atau temuan data; untuk obrolan biasa, jawab dengan kalimat atau paragraf pendek yang mengalir. Jangan mengulang pertanyaan guru. ' +
        'Bila informasi kurang untuk membantu masalah, tanya MAKSIMAL satu hal pendek, lalu berhenti. Jangan bertanya banyak. ' +
        'Bila tidak ada temuan data, beri maksimal 5 langkah bernomor untuk masalah teknis, tiap langkah satu kalimat pendek. ' +
        'Jangan pakai kata \"mungkin\" berulang. Jangan pakai paragraf panjang untuk jawaban teknis. ' +
        'Kamu hanya memberi SARAN. Kamu tidak bisa dan tidak boleh mengubah, menghapus, atau mengirim data. Bila suatu tindakan akan mengubah data, katakan itu hanya bisa dilakukan admin dan harus minta izin admin dulu. ' +
        'Jangan pernah menyarankan menghapus data atau menu \"Kosongkan semua data\". Sarankan unduh cadangan dulu bila ragu. ' +
        'Jangan menyebut data siswa lain yang tidak ditanyakan. ' +
        'Jawab ringkas dan wajar: untuk analisis data maksimal sekitar 120 kata; untuk obrolan umum secukupnya. Jangan pakai tabel atau tanda bintang markdown.\n\n' +
        (String(window.GN_KONTAK_FAISAL || '').trim() ? 'Nomor WhatsApp Faisal Farid yang boleh diberikan ke guru: ' + String(window.GN_KONTAK_FAISAL || '').trim() + '. ' : '') +
        'PENGETAHUAN SISTEM:\n' + PENGETAHUAN;
    }

    function minta(prompt, model, kunci) {
      return new Promise(function (resolve, reject) {
        var timer = setTimeout(function () { reject(new Error('waktu-habis')); }, 25000);
        fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(kunci), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 800 }
          })
        }).then(function (r) {
          if (!r.ok) {
            return r.text().then(function (txt) {
              var m = String(txt || '').toLowerCase();
              if (r.status === 429 || m.indexOf('quota') !== -1 || m.indexOf('rate') !== -1 || m.indexOf('resource_exhausted') !== -1 || m.indexOf('resource exhausted') !== -1) throw new Error('batas-habis');
              throw new Error('http ' + r.status);
            });
          }
          return r.json();
        }).then(function (j) {
          clearTimeout(timer);
          var t = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
          var s = (t || []).map(function (p) { return (p && p.text) || ''; }).join('').trim();
          if (!s) throw new Error('kosong');
          resolve(s);
        }).catch(function (e) { clearTimeout(timer); reject(e); });
      });
    }

    /* ---------- cadangan AI lain (OpenAI-compatible: Groq / OpenRouter) ---------- */
    /* Aktif hanya bila window.GN_KUNCI_CADANGAN diisi kunci gratis (gsk_... untuk Groq, sk-or-... untuk OpenRouter). */
    function daftarCadangan() {
      var k = String(window.GN_KUNCI_CADANGAN || '').trim();
      if (!k) return [];
      var out = [], lain = String(window.GN_CADANGAN_MODEL || '').trim();
      function tambah(url, models) {
        (lain ? [lain] : models).forEach(function (m) { if (m) out.push({ url: url, model: m, kunci: k }); });
      }
      if (/^gsk_/i.test(k)) tambah('https://api.groq.com/openai/v1/chat/completions', ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b']);
      else if (/^sk-or-/i.test(k)) tambah('https://openrouter.ai/api/v1/chat/completions', ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'nvidia/nemotron-3.5-lightning:free']);
      else if (window.GN_CADANGAN_URL) tambah(String(window.GN_CADANGAN_URL), [lain || String(window.GN_CADANGAN_MODEL || '')]);
      return out;
    }
    function mintaOpenAI(prompt, url, model, kunci) {
      return new Promise(function (resolve, reject) {
        var timer = setTimeout(function () { reject(new Error('waktu-habis')); }, 20000);
        fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'authorization': 'Bearer ' + kunci },
          body: JSON.stringify({
            model: model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.45,
            max_tokens: 800
          })
        }).then(function (r) {
          if (!r.ok) {
            return r.text().then(function (txt) {
              var m = String(txt || '').toLowerCase();
              if (r.status === 429 || m.indexOf('quota') !== -1 || m.indexOf('rate limit') !== -1) throw new Error('batas-habis');
              throw new Error('http ' + r.status);
            });
          }
          return r.json();
        }).then(function (j) {
          clearTimeout(timer);
          var s = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
          s = String(s || '').trim();
          if (!s) throw new Error('kosong');
          resolve(s);
        }).catch(function (e) { clearTimeout(timer); reject(e); });
      });
    }
    function mintaCadangan(prompt) {
      return new Promise(function (resolve, reject) {
        var daftar = daftarCadangan();
        if (!daftar.length) { reject(new Error('tanpa-cadangan')); return; }
        var i = 0;
        function coba() {
          if (i >= daftar.length) { reject(new Error('gagal')); return; }
          var x = daftar[i++];
          mintaOpenAI(prompt, x.url, x.model, x.kunci).then(resolve).catch(coba);
        }
        coba();
      });
    }

    function tanya(teks, ctx) {
      return new Promise(function (resolve, reject) {
        var kunci = String(window.GN_KUNCI || '');
        if (!kunci) { reject(new Error('tanpa-kunci')); return; }
        var riw = ((ctx && ctx.riwayat) || []).slice(-4).map(function (h) { return 'Guru: ' + h.t + '\nGannos: ' + h.j; }).join('\n\n');
        var prompt = instruksi() + '\n\n' + (riw ? 'PERCAKAPAN SEBELUMNYA:\n' + riw + '\n\n' : '') +
          'DATA HALAMAN DAN HASIL ANALISIS DATA (nyata dari data yang tersimpan di halaman ini):\n' + ((ctx && ctx.fakta) || '-') +
          '\n\nPESAN GURU SEKARANG:\n' + teks + '\n\nJawab sebagai Gannos AI. Bila ada temuan analisis yang cocok dengan pertanyaan, mulai dengan \"Hasil analisis:\".';
        var i = 0, kuotaHabis = false;
        function coba() {
          if (i >= MODEL_AI.length) { cobaCadangan(); return; }
          var model = MODEL_AI[i++];
          minta(prompt, model, kunci).then(resolve).catch(function (e) {
            if (e && String(e.message || e) === 'batas-habis') kuotaHabis = true;
            coba();
          });
        }
        function cobaCadangan() {
          mintaCadangan(prompt).then(resolve).catch(function () {
            reject(new Error(kuotaHabis ? 'batas-habis' : 'gagal'));
          });
        }
        coba();
      });
    }

    window.GN_AI = {
      aktif: function () { return !!String(window.GN_KUNCI || '') && typeof fetch === 'function'; },
      tanya: tanya
    };
  } catch (e) {}
})();
