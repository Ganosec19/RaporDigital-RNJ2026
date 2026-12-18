/* =========================================================
   JURNAL GURU — mencatat langkah guru ke server proktor
   Dimuat paling akhir. Tidak mengubah tampilan atau data.
   ========================================================= */
(function () {
  'use strict';
  if (window.__jurnalGuru) return;
  window.__jurnalGuru = 1;

  var PAKET = (new URLSearchParams(location.search).get('paket') || '').trim();
  var antre = [];
  var timer = null;
  var terakhirSama = {};
  var simpanSuksesTerakhir = 0;

  function rapi(v, n) {
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 300);
  }
  function tabAktif() {
    var b = document.querySelector('#nav button.active');
    return b ? rapi(b.textContent, 40) : '';
  }
  function catat(aksi, status, detail, tahap) {
    try {
      antre.push({
        action: rapi(aksi, 40),
        status: status === 'gagal' ? 'gagal' : (status === 'ok' ? 'ok' : 'info'),
        detail: rapi(detail, 300),
        tahap: rapi(tahap || tabAktif(), 40),
        paket: PAKET,
        page: 'rapor'
      });
      if (antre.length > 50) antre.shift();
      if (!timer) timer = setTimeout(kirim, 500);
    } catch (e) {}
  }
  function kirim() {
    timer = null;
    var isi = antre.splice(0, antre.length);
    isi.forEach(function (x) {
      try {
        fetch('/api/log', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(x),
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    });
  }

  /* ---------- 1. Buka halaman rapor ---------- */
  try {
    var kunciBuka = 'jurnalBuka:' + PAKET;
    var terakhirBuka = Number(sessionStorage.getItem(kunciBuka) || 0);
    if (!terakhirBuka || Date.now() - terakhirBuka > 30 * 60 * 1000) {
      sessionStorage.setItem(kunciBuka, String(Date.now()));
      catat('buka-rapor', 'info', 'Guru membuka halaman rapor' + (PAKET ? ' Paket ' + PAKET : ''), 'Buka halaman');
    }
  } catch (e) {}

  /* ---------- 2. Unduh draf Excel ---------- */
  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('#btnUnduhDraft, [data-unduh-draft]') : null;
    if (!btn) return;
    var tahunEl = document.getElementById('draftTahun');
    var tahun = tahunEl ? rapi(tahunEl.value, 20) : '';
    if (typeof window.XLSX === 'undefined') {
      catat('unduh-excel', 'gagal', 'Pustaka Excel belum termuat. Halaman perlu dimuat ulang.', 'Unduh draf Excel');
      return;
    }
    catat('unduh-excel', 'info', 'Guru menekan unduh draf Excel' + (tahun ? ' untuk tahun ' + tahun : ' (tahun belum diisi)'), 'Unduh draf Excel');
    setTimeout(function () {
      catat('unduh-excel', 'ok', 'Draf Excel diunduh' + (tahun ? ' · tahun ' + tahun : ''), 'Unduh draf Excel');
    }, 1200);
  }, true);

  /* ---------- 3. Unggah berkas Excel ---------- */
  document.addEventListener('change', function (ev) {
    var inp = ev.target;
    if (!inp || inp.type !== 'file') return;
    var f = inp.files && inp.files[0];
    if (!f) return;
    if (!/\.(xlsx|xlsm|xlsb|xls|json|csv|txt)$/i.test(f.name)) {
      catat('unggah-excel', 'gagal', 'Berkas "' + rapi(f.name, 80) + '" bukan berkas Excel atau cadangan.', 'Unggah Excel');
      return;
    }
    catat('unggah-excel', 'info', 'Guru mengunggah "' + rapi(f.name, 80) + '" (' + Math.round(f.size / 1024) + ' KB)', 'Unggah Excel');
  }, true);

  /* ---------- 4. Hasil unggah / pesan galat di layar guru ---------- */
  var terakhirPesan = {};
  function periksaPesan() {
    ['statusDraft', 'statusSiswa'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var teks = rapi(el.textContent, 300);
      if (!teks || teks === terakhirPesan[id]) return;
      terakhirPesan[id] = teks;
      var gagal = /err|gagal|tidak|belum|salah|kosong|bukan/i.test(teks) || el.className.indexOf('err') >= 0;
      catat(gagal ? 'unggah-excel' : 'unggah-excel', gagal ? 'gagal' : 'ok', teks, 'Hasil unggah Excel');
    });
  }
  try {
    var pengamat = new MutationObserver(function () {
      clearTimeout(pengamat.__t);
      pengamat.__t = setTimeout(periksaPesan, 350);
    });
    pengamat.observe(document.body, { childList: true, subtree: true, characterData: true });
  } catch (e) {}

  /* ---------- 5. Simpan ke server ---------- */
  try {
    var fetchAsli = window.fetch;
    if (typeof fetchAsli === 'function') {
      window.fetch = function (input, init) {
        var url = typeof input === 'string' ? input : ((input && input.url) || '');
        var metode = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        var p = fetchAsli.apply(this, arguments);
        if (metode === 'PUT' && /\/api\/data\//.test(url) && p && p.then) {
          return p.then(function (r) {
            if (!r.ok) {
              r.clone().json().catch(function () { return {}; }).then(function (d) {
                catat('simpan-server', 'gagal', 'Server menolak simpan (' + r.status + '): ' + rapi((d && d.error) || 'tanpa keterangan', 200), 'Simpan ke server');
              });
            } else if (Date.now() - simpanSuksesTerakhir > 10 * 60 * 1000) {
              simpanSuksesTerakhir = Date.now();
              catat('simpan-server', 'ok', 'Data tersimpan di server', 'Simpan ke server');
            }
            return r;
          }, function (e) {
            catat('simpan-server', 'gagal', 'Server tidak dapat dihubungi: ' + rapi((e && e.message) || 'jaringan putus', 160), 'Simpan ke server');
            throw e;
          });
        }
        return p;
      };
    }
  } catch (e) {}

  /* ---------- 6. Cetak rapor ---------- */
  try {
    var cetakAsli = window.print;
    window.print = function () {
      catat('cetak', 'info', 'Guru membuka cetak / simpan PDF', 'Cetak');
      return cetakAsli.apply(window, arguments);
    };
  } catch (e) {}

  /* ---------- 7. Galat tak terduga ---------- */
  window.addEventListener('error', function (ev) {
    catat('galat-halaman', 'gagal', rapi((ev && ev.message) || 'Galat halaman', 200) + (ev && ev.filename ? ' · ' + rapi(String(ev.filename).split('/').pop(), 60) + ':' + ev.lineno : ''), 'Galat halaman');
  });
  window.addEventListener('unhandledrejection', function (ev) {
    var r = ev && ev.reason;
    catat('galat-halaman', 'gagal', rapi((r && (r.message || r)) || 'Janji gagal', 200), 'Galat halaman');
  });
})();
/* Label server: selalu Server Gannos Indopasifik, kecil mengambang, tidak menghalangi tombol */
(function(){var CSS='position:fixed;left:10px;bottom:10px;z-index:40;pointer-events:none;background:rgba(11,34,71,.82);color:#dbeafe;padding:4px 10px;border-radius:999px;font-size:11px;line-height:1.35;max-width:min(92vw,520px)';function s(){try{var e=document.getElementById('statusServer');if(!e)return;var pk=(new URLSearchParams(location.search).get('paket')||'').trim();var t='Server Gannos Indopasifik'+(pk?' \u00b7 Paket '+pk:'');if(e.textContent!==t)e.textContent=t;if(e.style.cssText!==CSS)e.style.cssText=CSS;}catch(x){}}function pasang(){s();try{new MutationObserver(s).observe(document.body,{childList:true,subtree:true});}catch(e){}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){pasang();setTimeout(s,800);});else{pasang();setTimeout(s,800);}})();
/* Foto siswa: geser dekat tanda tangan kepala sekolah supaya kena stempel */
(function(){try{var d=document.createElement('style');d.id='fotoPosisiStempel';d.textContent='.diri-bawah{justify-content:flex-end !important;gap:20mm !important}.foto-pas{margin-left:0 !important}';document.head.appendChild(d);}catch(e){}})();
/* Isian "Diterima di Kelas" tidak dipakai lagi: sembunyikan + perbaiki keterangannya */
(function(){if(window.__kelasDisembunyikan)return;window.__kelasDisembunyikan=1;
function p(){try{
  var i=document.querySelector('input[data-siswa="diterimaKelas"]');
  if(i){var f=i.closest('.field');if(f&&f.style.display!=='none')f.style.display='none';}
  var rs=document.querySelectorAll('.isi-row');
  for(var r=0;r<rs.length;r++){var k=rs[r].querySelector('.k');
    if(k&&k.textContent.replace(/\s+/g,' ').trim().indexOf('Diterima di sekolah ini')===0)rs[r].classList.add('baris-sebagai');
  }
  var hs=document.querySelectorAll('p.hint, .hint');
  for(var n=0;n<hs.length;n++){var h=hs[n];
    if(h.getAttribute('data-kelas-fix'))continue;
    if(h.textContent.indexOf('Diterima di sekolah ini di Kelas')===-1)continue;
    h.textContent='Dua kolom di atas mengisi baris \u201cDiterima di sekolah ini sebagai \u2026\u201d di halaman Keterangan Diri: kolom \u201cDiterima Sebagai\u201d menjadi isinya, dan \u201cTanggal Diterima\u201d ditulis \u201cpada tanggal \u2026\u201d. Kosongkan bila belum diisi.';
    h.setAttribute('data-kelas-fix','1');
  }
}catch(e){}}
function pasang(){
  try{var st=document.getElementById('labelSebagaiSatuBaris');
    if(!st){st=document.createElement('style');st.id='labelSebagaiSatuBaris';
      st.textContent='.isi-row.baris-sebagai .k{font-size:.95em !important;white-space:nowrap !important}';
      document.head.appendChild(st);}
  }catch(e){}
  p();
  try{new MutationObserver(function(){if(pasang.t)return;pasang.t=setTimeout(function(){pasang.t=0;p();},150);}).observe(document.body,{childList:true,subtree:true});}catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){pasang();setTimeout(p,800);});else{pasang();setTimeout(p,800);}
})();

/* Muat robot Gannos AI (file terpisah). Bila gagal dimuat, sistem rapor tetap berjalan. */
(function(){try{
  if(window.__gannosAI||document.getElementById('gannos-loader'))return;
  var s=document.createElement('script');
  s.id='gannos-loader';
  s.src='gannos-ai.js?v=4';
  s.onerror=function(){};
  (document.body||document.documentElement).appendChild(s);
}catch(e){}})();
