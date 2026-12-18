/* ==== Gannos AI — robot obrolan teks mengambang ====
   Berdiri sendiri di samping sistem inti.
   - Hanya obrolan teks. Tidak ada kirim foto, video, atau file.
   - Tidak membuat apa pun (sistem, gambar, video, file).
   - Tidak mengubah data siswa.
   - Semua kesalahan ditangkap; bila file ini gagal, sistem rapor tetap jalan.
   - Disembunyikan saat mencetak rapor. */
(function () {
  'use strict';
  try {
    if (window.__gannosAI) return;
    window.__gannosAI = true;

    /* ---------- gaya tampilan ---------- */
    var css = [
      '#gannos-root{position:fixed;inset:auto 0 0 auto;pointer-events:none;z-index:9998;font-family:inherit}',
      '#gannos-root *{box-sizing:border-box}',
      '#gannos-btn{pointer-events:auto;position:fixed;right:16px;bottom:84px;width:74px;height:74px;border:0;border-radius:50%;padding:0;cursor:pointer;',
      'background:radial-gradient(circle at 35% 28%,#7fe3ff 0%,#2f9cf4 48%,#1b6fd6 100%);',
      'box-shadow:0 10px 24px rgba(20,90,180,.45),0 0 0 4px rgba(255,255,255,.85);',
      'animation:gannos-hover 3s ease-in-out infinite;transition:transform .15s ease}',
      '#gannos-btn:hover{transform:translateY(-2px) scale(1.04)}',
      '#gannos-btn:active{transform:scale(.96)}',
      '#gannos-btn svg{width:100%;height:100%;display:block;overflow:visible;animation:gannos-float 2.6s ease-in-out infinite}',
      '.gn-eye{animation:gannos-blink 4.2s infinite;transform-box:fill-box;transform-origin:center}',
      '.gn-ant{animation:gannos-ant 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:bottom center}',
      '.gn-arm-wave{animation:gannos-wave 2s ease-in-out infinite;transform-box:fill-box;transform-origin:top center}',
      '.gn-mouth{transform-box:fill-box;transform-origin:center}',
      '.gn-talking .gn-mouth{animation:gannos-talk .28s ease-in-out infinite}',
      '.gn-talking .gn-eye{animation:gannos-blink 1.2s infinite}',
      '@keyframes gannos-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
      '@keyframes gannos-hover{0%,100%{box-shadow:0 10px 24px rgba(20,90,180,.45),0 0 0 4px rgba(255,255,255,.85)}50%{box-shadow:0 14px 30px rgba(20,90,180,.55),0 0 0 6px rgba(255,255,255,.95)}}',
      '@keyframes gannos-blink{0%,91%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}',
      '@keyframes gannos-ant{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}',
      '@keyframes gannos-wave{0%,55%,100%{transform:rotate(0)}65%{transform:rotate(-22deg)}78%{transform:rotate(14deg)}}',
      '@keyframes gannos-talk{0%,100%{transform:scaleY(.75)}50%{transform:scaleY(1.7)}}',
      '@keyframes gannos-pop{0%{opacity:0;transform:translateY(14px) scale(.92)}100%{opacity:1;transform:translateY(0) scale(1)}}',
      '#gannos-panel{pointer-events:auto;position:fixed;right:16px;bottom:16px;width:370px;max-width:calc(100vw - 24px);height:540px;max-height:calc(100vh - 100px);',
      'display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;',
      'box-shadow:0 20px 50px rgba(15,40,80,.32);border:1px solid #d7e6f7;animation:gannos-pop .2s ease-out}',
      '#gannos-panel[hidden]{display:none!important}',
      '.gn-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(135deg,#1b6fd6,#2f9cf4);color:#fff}',
      '.gn-head b{font-size:14px;display:block;line-height:1.2}',
      '.gn-head small{font-size:11px;opacity:.9;display:block}',
      '.gn-avatar{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.22);padding:3px;flex:0 0 auto}',
      '.gn-avatar svg{width:100%;height:100%;display:block}',
      '#gannos-close{margin-left:auto;background:transparent;border:0;color:#fff;font-size:18px;line-height:1;cursor:pointer;padding:6px 8px;border-radius:8px}',
      '#gannos-close:hover{background:rgba(255,255,255,.18)}',
      '#gannos-msgs{flex:1 1 auto;overflow-y:auto;padding:12px;background:#f5f9ff;display:flex;flex-direction:column;gap:8px}',
      '.gn-msg{max-width:86%;padding:8px 11px;border-radius:14px;font-size:13px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}',
      '.gn-bot{align-self:flex-start;background:#fff;border:1px solid #dce9f8;color:#1b2b45;border-bottom-left-radius:5px}',
      '.gn-me{align-self:flex-end;background:#2f9cf4;color:#fff;border-bottom-right-radius:5px}',
      '.gn-typing{align-self:flex-start;background:#fff;border:1px solid #dce9f8;color:#5b7396;font-size:12px;padding:7px 12px;border-radius:14px;border-bottom-left-radius:5px}',
      '#gannos-form{display:flex;gap:6px;padding:9px;background:#fff;border-top:1px solid #e3eefb}',
      '#gannos-input{flex:1 1 auto;min-width:0;border:1px solid #cddff3;border-radius:12px;padding:9px 11px;font-size:13px;outline:none;background:#fff;color:#16263d}',
      '#gannos-input:focus{border-color:#2f9cf4;box-shadow:0 0 0 2px rgba(47,156,244,.18)}',
      '#gannos-send{border:0;border-radius:12px;padding:0 14px;background:#1b6fd6;color:#fff;font-size:13px;font-weight:600;cursor:pointer}',
      '#gannos-send:hover{background:#155bb5}',
      '.gn-note{padding:5px 10px 8px;font-size:10px;color:#6b819e;background:#fff;text-align:center}',
      '@media (max-width:600px){#gannos-panel{right:8px;left:8px;bottom:8px;width:auto;height:72vh;max-height:calc(100vh - 80px)}#gannos-btn{right:12px;bottom:74px;width:66px;height:66px}}',
      '@media print{#gannos-root{display:none!important}}',
      '@media (prefers-reduced-motion:reduce){#gannos-btn,#gannos-btn svg,.gn-eye,.gn-ant,.gn-arm-wave,.gn-talking .gn-mouth{animation:none!important}#gannos-panel{animation:none!important}}'
    ].join('\n');

    var style = document.createElement('style');
    style.id = 'gannos-style';
    style.textContent = css;
    document.head.appendChild(style);

    /* ---------- gambar robot ---------- */
    function robotSvg(cls) {
      return '<svg class="' + cls + '" viewBox="0 0 120 120" aria-hidden="true">' +
        '<line x1="60" y1="30" x2="60" y2="14" stroke="#bfe6ff" stroke-width="4" stroke-linecap="round"/>' +
        '<g class="gn-ant"><circle cx="60" cy="11" r="6" fill="#ffd54a" stroke="#fff" stroke-width="2"/></g>' +
        '<rect x="22" y="32" width="76" height="62" rx="24" fill="#eaf8ff" stroke="#fff" stroke-width="4"/>' +
        '<rect x="30" y="42" width="60" height="42" rx="18" fill="#d6f1ff"/>' +
        '<g class="gn-eye"><ellipse cx="46" cy="60" rx="6.5" ry="8" fill="#16406e"/><circle cx="48" cy="57" r="2.2" fill="#fff"/></g>' +
        '<g class="gn-eye"><ellipse cx="74" cy="60" rx="6.5" ry="8" fill="#16406e"/><circle cx="76" cy="57" r="2.2" fill="#fff"/></g>' +
        '<circle cx="37" cy="72" r="4.5" fill="#ff9fc0" opacity=".75"/><circle cx="83" cy="72" r="4.5" fill="#ff9fc0" opacity=".75"/>' +
        '<rect class="gn-mouth" x="52" y="72" width="16" height="7" rx="3.5" fill="#e0567a"/>' +
        '<rect x="10" y="52" width="12" height="26" rx="6" fill="#a9e2ff"/>' +
        '<g class="gn-arm-wave"><rect x="98" y="48" width="12" height="28" rx="6" fill="#7fd2ff" stroke="#fff" stroke-width="2"/></g>' +
        '<rect x="42" y="95" width="36" height="8" rx="4" fill="#bfe6ff"/>' +
      '</svg>';
    }

    /* ---------- susunan tampilan ---------- */
    var root = document.createElement('div');
    root.id = 'gannos-root';
    root.innerHTML =
      '<div id="gannos-panel" role="dialog" aria-label="Obrolan Gannos AI" hidden>' +
        '<div class="gn-head">' +
          '<span class="gn-avatar">' + robotSvg('') + '</span>' +
          '<div><b>Gannos AI</b><small>Robot pendamping · hanya obrolan teks</small></div>' +
          '<button id="gannos-close" type="button" aria-label="Tutup obrolan">✕</button>' +
        '</div>' +
        '<div id="gannos-msgs" aria-live="polite"></div>' +
        '<form id="gannos-form" autocomplete="off">' +
          '<input id="gannos-input" type="text" maxlength="500" placeholder="Tulis pesan atau keluhanmu…" aria-label="Tulis pesan">' +
          '<button id="gannos-send" type="submit">Kirim</button>' +
        '</form>' +
        '<div class="gn-note">Hanya obrolan teks. Tidak bisa mengirim foto/file dan tidak mengubah data.</div>' +
      '</div>' +
      '<button id="gannos-btn" type="button" aria-label="Buka obrolan Gannos AI">' + robotSvg('') + '</button>';
    document.body.appendChild(root);

    var btn = document.getElementById('gannos-btn');
    var panel = document.getElementById('gannos-panel');
    var msgs = document.getElementById('gannos-msgs');
    var form = document.getElementById('gannos-form');
    var input = document.getElementById('gannos-input');
    var closeBtn = document.getElementById('gannos-close');

    /* Panel selalu tertutup saat halaman dibuka. Tidak ada pop-up otomatis.
       Cegah kirim file lewat seret & tempel. */
    ['dragover', 'drop'].forEach(function (ev) {
      panel.addEventListener(ev, function (e) { e.preventDefault(); });
    });
    input.addEventListener('paste', function (e) {
      try {
        var items = (e.clipboardData && e.clipboardData.items) || [];
        for (var i = 0; i < items.length; i++) {
          if (items[i] && items[i].kind === 'file') e.preventDefault();
        }
      } catch (err) {}
    });

    /* ---------- keadaan obrolan (hanya di memori; hilang saat tab ditutup) ---------- */
    var nama = '';
    var sudahBuka = false;

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    }
    function tambah(teks, siapa) {
      var d = document.createElement('div');
      d.className = 'gn-msg ' + (siapa === 'aku' ? 'gn-me' : 'gn-bot');
      d.textContent = teks;
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
      return d;
    }
    function robotBicara(teks, jeda) {
      var t = document.createElement('div');
      t.className = 'gn-typing';
      t.textContent = 'Gannos AI sedang mengetik…';
      msgs.appendChild(t);
      msgs.scrollTop = msgs.scrollHeight;
      btn.classList.add('gn-talking');
      var av = panel.querySelector('.gn-avatar svg');
      if (av) av.classList.add('gn-talking');
      setTimeout(function () {
        if (t.parentNode) t.parentNode.removeChild(t);
        tambah(teks, 'bot');
        btn.classList.remove('gn-talking');
        if (av) av.classList.remove('gn-talking');
      }, typeof jeda === 'number' ? jeda : Math.min(1200, 350 + String(teks).length * 6));
    }

    /* ---------- pemeriksa data (hanya membaca, tidak mengubah) ---------- */
    function ringkasData() {
      try {
        if (typeof DB !== 'undefined' && DB && Array.isArray(DB.students)) {
          var j = DB.students.length, sem = 0, kosong = 0, tanpaNama = 0;
          DB.students.forEach(function (s) {
            if (!s || !String(s.nama || '').trim()) tanpaNama++;
            var r = (s && s.records) || {};
            Object.keys(r).forEach(function (k) {
              sem++;
              var n = r[k] && r[k].nilai;
              if (!n || !Object.keys(n).length) kosong++;
            });
          });
          var pesan = 'Di data yang tersimpan sekarang ada ' + j + ' siswa dan ' + sem + ' semester';
          if (kosong) pesan += ', ' + kosong + ' semester belum ada nilai';
          if (tanpaNama) pesan += ', ' + tanpaNama + ' siswa belum punya nama';
          return pesan + '.';
        }
      } catch (e) {}
      return '';
    }

    function paketSekarang() {
      try {
        if (typeof PAKET_APP !== 'undefined' && PAKET_APP) return String(PAKET_APP);
      } catch (e) {}
      return '';
    }

    var KALIMAT_FAISAL = 'Silakan hubungi Faisal Farid sebagai pembuat sistem dan pembuat robot artificial intelligence.';
    var KF_KECIL = 'silakan hubungi Faisal Farid sebagai pembuat sistem dan pembuat robot artificial intelligence.';
    var POLA_GREET = /\b(halo|hallo|hai|hi|hello|pagi|siang|sore|malam|assalamualaikum|assalamu|salam|permisi|selamat)\b/;
    var POLA_KERJA = /\b(buatkan|bikin|bikinkan|bikinin|buat|ciptakan|generate|render|desain|bikin ulang|duplikat|duplikasi|kloning|salin|copy)\b/;
    var POLA_OBJEK = /\b(sistem|aplikasi|app|website|web|situs|foto|gambar|video|file|berkas|pdf|dokumen|excel|logo|poster|animasi|musik|suara|lagu|kode|script|program|robot|bot)\b/;
    var POLA_UBAH = /\b(hapus|tambah|ubah|edit|ganti|simpan|kosongkan|betulkan|perbaiki)\b/;
    var POLA_DATA = /\b(data|nilai|siswa|rapor|raport|semester|kkm|absensi|ekskul)\b/;
    var POLA_TANYA = /\b(cara|bagaimana|gimana|kenapa|mengapa|apakah|bisakah|boleh|tolong cek|cek dulu|periksa)\b/;
    var POLA_TERIMAKASIH = /\b(terima kasih|terimakasih|makasih|thanks|thank you|trims)\b/;
    var POLA_ABAIK = /\b(apa kabar|harimu|hari mu|kabar kamu|kabarmu|gimana kabar|bagaimana kabarmu)\b/;

    var KATA_BUKAN_NAMA = /^(halo|hallo|hai|hi|hello|pagi|siang|sore|malam|tes|test|ok|oke|okay|baik|siap|ya|iya|tidak|enggak|nggak|gak|ga|makasih|terima kasih|thanks|bantu|tolong|cara|bagaimana|gimana|kenapa|mengapa|apakah|sistem|data|nilai|siswa|excel|error|eror|gagal|upload|unggah|draft|rapor|raport|bantu aku|tolong bantu)$/;

    function rapikanNama(s) {
      return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    }

    function jawab(teks) {
      var asli = String(teks || '').trim();
      var n = asli.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      var panggil = nama ? ' ' + nama : '';

      if (!n) return 'Silakan ketik pesanmu, aku siap mendengarkan. 🙂';

      /* 1. Permintaan membuat sesuatu → tolak dengan sopan */
      if (POLA_KERJA.test(n) && POLA_OBJEK.test(n)) {
        return 'Maaf, aku tidak bisa membuat sistem, gambar, video, atau file apa pun. Aku hanya bisa menjelaskan dan mengecek keluhan seputar sistem rapor ini. ' + KALIMAT_FAISAL;
      }

      /* 2. Permintaan mengubah data → tolak dengan sopan */
      if (POLA_UBAH.test(n) && POLA_DATA.test(n) && !POLA_TANYA.test(n)) {
        return 'Maaf, aku tidak bisa mengubah atau menghapus data. Perbaikan data dilakukan sendiri oleh admin/guru lewat menu Data Siswa, atau dengan mengunduh draft, memperbaiki, lalu mengunggah ulang. Kalau ada kendala, ceritakan saja, nanti aku bantu cek.';
      }

      /* 3. Sapaan */
      if (POLA_GREET.test(n) && n.split(' ').length <= 4) {
        if (!nama) return 'Halo juga! 😊 Aku Gannos AI. Nama kamu siapa? Bagaimana harimu hari ini?';
        return 'Halo' + panggil + '! 😊 Ada yang bisa aku bantu? Ceritakan keluhan atau pertanyaanmu soal sistem rapor.';
      }

      /* 4. Tangkap nama saat baru pertama memperkenalkan diri */
      if (!nama && n.split(' ').length <= 3 && asli.length <= 30) {
        var calon = rapikanNama(asli.replace(/^(nama saya|namaku|aku|saya|panggil aku|panggil saya)\s+/i, ''));
        var cn = calon.toLowerCase().replace(/[^a-z\s]/g, '').trim();
        if (cn && !KATA_BUKAN_NAMA.test(cn) && !POLA_GREET.test(cn) && !POLA_KERJA.test(cn) &&
            !POLA_TANYA.test(cn) && !/\b(error|eror|gagal|excel|upload|data|nilai)\b/.test(cn)) {
          nama = calon.charAt(0).toUpperCase() + calon.slice(1);
          return 'Salam kenal, ' + nama + '! 😊 Senang bisa mengobrol denganmu. Ada yang ingin kamu tanyakan atau keluhkan soal sistem rapor? Ceritakan saja, nanti aku bantu cek.';
        }
      }

      /* 5. Terima kasih */
      if (POLA_TERIMAKASIH.test(n)) {
        return 'Sama-sama' + panggil + '! 😊 Senang bisa membantu. Kalau ada keluhan lain, tulis saja di sini.';
      }

      /* 6. Kabar / curhat ringan */
      if (POLA_ABAIK.test(n)) {
        return 'Hariku menyenangkan, terima kasih sudah bertanya! 😄 Bagaimana denganmu' + (nama ? ', ' + nama : '') + '? Semoga harimu juga baik.';
      }
      if (/\b(sedih|capek|lelah|lelah|pusing|bingung|kesal|marah|stres|stress|curhat|males|malas|kecewa)\b/.test(n)) {
        return 'Aku mengerti, ' + (nama ? nama : 'Kak') + '. Terima kasih sudah mau bercerita. Tidak apa-apa, pelan-pelan saja. Kalau ada kendala di sistem rapor yang membuatmu pusing, ceritakan detailnya, nanti aku bantu cek. 😊';
      }

      /* 7. Pertanyaan tentang robot */
      if (/\b(kamu siapa|siapa kamu|nama kamu|namamu|kamu itu apa|robot apa|gannos)\b/.test(n)) {
        return 'Aku Gannos AI, robot pendamping di sistem rapor ini. Tugasku hanya menjelaskan dan mengecek keluhan lewat obrolan teks. Aku tidak bisa mengirim foto/file, tidak membuat sistem atau gambar, dan tidak mengubah data. ' + KALIMAT_FAISAL;
      }

      /* 8. Indikasi masalah sistem / minta dicek script */
      if (/\b(eror sistem|error sistem|sistem.*(eror|error|rusak|bermasalah|bug|stak|macet)|bug|script|kode|servernya|aplikasinya|sistemnya)\b/.test(n)) {
        return 'Maaf' + panggil + ', sepertinya ini menyangkut sistem. Aku hanya robot obrolan teks yang bisa menjelaskan dan mengecek keluhan, jadi aku tidak bisa memeriksa atau memperbaiki script secara langsung. ' + KALIMAT_FAISAL + ' Sampaikan saja keluhannya beserta pesan yang muncul di layar. Jika memang ada kesalahan sistem, pembuat sistem yang dapat mengeceknya.';
      }

      /* 9. Diagnosis keluhan Excel / upload / data */
      var adaTopik = POLA_DATA.test(n) || /\b(excel|eror|error|gagal|upload|unggah|draft|tidak muncul|gak muncul|ga muncul|tidak bisa|gak bisa|ga bisa|stak|macet|kosong|hilang)\b/.test(n);
      if (adaTopik) {
        var saran = [];
        if (/\b(ips|ipa|salah paket|tidak cocok|beda paket|paket berbeda|paket)\b/.test(n)) {
          saran.push('• Pastikan halaman yang dibuka sesuai paket. Halaman IPA harus diunggah draft IPA, halaman IPS dengan draft IPS. Draft yang tidak cocok akan ditolak sistem.');
        }
        if (/\b(kolom|header|judul|nama peserta|namasiswa|nama siswa|nama)\b/.test(n)) {
          saran.push('• Cek kolom "Nama" di tab Data Siswa. Jangan ganti judul kolomnya.');
        }
        if (/\b(data siswa|siswa tidak muncul|siswa kosong|siswa hilang|siswa tidak ada|tidak muncul siswanya|siswa gak muncul|siswa ga muncul)\b/.test(n)) {
          saran.push('• Isi tab "Data Siswa" dengan nama siswa. Tab Nilai saja tidak cukup bila semua nilai kosong.');
        }
        if (/\b(nilai tidak muncul|nilai kosong|tidak ada nilai|nilai hilang|nilai gak muncul|nilai ga muncul)\b/.test(n)) {
          saran.push('• Pastikan kolom nilai berisi angka 0–100. Baris yang tidak ada angkanya akan dilewati.');
        }
        if (/\b(bukan excel|file salah|format salah|pdf|word|gambar|rusak|corrupt|tidak bisa dibuka)\b/.test(n)) {
          saran.push('• File harus berformat Excel (.xlsx atau .xls) dan tidak rusak. Buka dulu di Excel untuk memastikan.');
        }
        if (saran.length) {
          var info = ringkasData();
          return 'Baik' + panggil + ', aku bantu cek ya. Kemungkinan penyebabnya:\n' + saran.join('\n') +
            (info ? '\n\n' + info : '') +
            '\n\nSilakan perbaiki bagian tersebut, lalu unggah ulang. Jika setelah dicoba masih bermasalah, ' + KF_KECIL;
        }
        /* minta dicek tanpa keluhan khusus */
        if (/\b(cek|periksa|sudah benar|sudah betul|apakah benar|apakah salah|valid|kondisi)\b/.test(n)) {
          var infoCek = ringkasData();
          return 'Baik' + panggil + ', aku cek dari data yang tersimpan.' + (infoCek ? ' ' + infoCek : '') +
            '\nAku tidak bisa membuka file dari luar, jadi aku menilai dari data di sistem. Untuk memastikan data sudah benar, buka fitur "Periksa" di sistem, atau periksa tab Nilai dan Data Siswa. Jika curiga ada masalah sistem, ' + KF_KECIL;
        }
        /* keluhan umum: minta keterangan, beri daftar periksa */
        var info2 = ringkasData();
        var pak = paketSekarang();
        return 'Terima kasih sudah bercerita' + panggil + '. Aku belum tahu pasti penyebabnya. Boleh dibantu beberapa hal ini?\n' +
          '• Apa pesan yang muncul di layar?\n' +
          '• Halaman paket apa yang dibuka' + (pak ? ' (sekarang: ' + pak + ')' : '') + '?\n' +
          '• Tab mana yang diisi, Data Siswa atau Nilai?\n' +
          '• File-nya berformat Excel .xlsx/.xls?\n\n' +
          (info2 ? info2 + '\n\n' : '') +
          'Cek juga: draft harus sesuai paket, tab Data Siswa berisi nama, dan nilai berupa angka 0–100. Jika masih bermasalah, ' + KF_KECIL;
      }

      /* 10. Minta dicek / periksa */
      if (/\b(cek|periksa|sudah benar|sudah betul|apakah benar|apakah salah|valid|kondisi)\b/.test(n)) {
        var info3 = ringkasData();
        return 'Baik' + panggil + ', aku cek dari data yang tersimpan.' + (info3 ? ' ' + info3 : '') +
          '\nAku tidak bisa membuka file dari luar, jadi aku menilai dari data di sistem. Untuk memastikan data sudah benar, buka fitur "Periksa" di sistem, atau periksa tab Nilai dan Data Siswa. Jika curiga ada masalah sistem, ' + KF_KECIL;
      }

      /* 11. Jawaban lain yang sopan */
      return 'Terima kasih' + panggil + ', aku sudah membaca pesanmu. Aku belum sepenuhnya paham maksudmu. Boleh dijelaskan lagi dengan kalimat lain? Aku bisa bantu menjelaskan keluhan soal upload Excel, data siswa, atau nilai rapor. ' + KALIMAT_FAISAL;
    }

    /* ---------- buka / tutup ---------- */
    function bukaPanel() {
      panel.hidden = false;
      try { input.focus(); } catch (e) {}
      if (!sudahBuka) {
        sudahBuka = true;
        robotBicara('Halo! 👋 Aku Gannos AI. Nama kamu siapa? Bagaimana harimu hari ini?', 500);
      }
    }
    function tutupPanel() {
      panel.hidden = true;
    }
    btn.addEventListener('click', function () {
      if (panel.hidden) bukaPanel(); else tutupPanel();
    });
    closeBtn.addEventListener('click', tutupPanel);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) tutupPanel();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var teks = String(input.value || '').trim();
      if (!teks) return;
      tambah(teks, 'aku');
      input.value = '';
      var balasan;
      try { balasan = jawab(teks); }
      catch (err) { balasan = 'Maaf, aku sedang mengalami gangguan kecil saat membaca pesanmu. ' + KALIMAT_FAISAL; }
      robotBicara(balasan);
    });

    /* Semua siap. Tidak ada yang dijalankan otomatis. */
  } catch (e) {
    /* Gagal dimuat: biarkan sistem rapor tetap berjalan tanpa robot. */
  }
})();
