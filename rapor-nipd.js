/* NIPD di tabel tempel nilai (Langkah 2): kolom No, NISN, NIPD, Nama, Kelas, lalu mapel.
   Berlaku semua paket (A, B, C-IPA, C-IPS) karena tabelnya satu untuk semua paket.
   NIPD ikut tersimpan ke data siswa, lalu tampil di Data Siswa, Draft Excel, cover, dan header rapor. */
(function(){'use strict';if(window.__nipdPatch)return;window.__nipdPatch=true;
function renderPasteGridNipd(){
  var grid=document.querySelector('#pasteGrid');if(!grid)return;
  var sel=document.querySelector('#pasteSemester');
  var sem=sel&&sel.value==='Genap'?'Genap':'Ganjil';
  var th=tahunSekarang();var paket=paketAktifApp();var mapel=daftarMapel(paket);
  var kelasPaket=PAKET[paket].kelasList.map(String);
  var kelasAda={};kelasPaket.forEach(function(k){kelasAda[k]=1;});
  DB.students.forEach(function(s){var k=String(kelasSiswa(s)||'').trim();if(k)kelasAda[k]=1;});
  var daftarKelas=Object.keys(kelasAda);
  var selKelas=document.querySelector('#pasteKelas');
  if(selKelas){var lama=selKelas.value;selKelas.innerHTML='<option value="">Semua kelas</option>'+daftarKelas.map(function(k){return '<option value="'+esc(k)+'">Kelas '+esc(k)+'</option>';}).join('');if(daftarKelas.indexOf(lama)>=0)selKelas.value=lama;}
  var listKelas=document.querySelector('#pasteKelasList');
  if(listKelas)listKelas.innerHTML=daftarKelas.map(function(k){return '<option value="'+esc(k)+' metadata"></option>';}).join('');
  var filter=selKelas?selKelas.value:'';
  var head='<thead><tr><th class="col-no">No</th><th>NISN</th><th>NIPD</th><th>Nama</th><th>Kelas</th>'+mapel.map(function(m){return '<th title="'+esc(m.nama)+'">'+esc(labelMapel(m))+'</th>';}).join('')+'</tr></thead>';
  var tampil=DB.students.filter(function(s){if(!filter)return true;var r=recDari(s,th,sem);return String((r&&r.kelas)||kelasSiswa(s))===String(filter);});
  var badan=tampil.map(function(s,i){
    var rec=recDari(s,th,sem);var kelas=(rec&&rec.kelas)||kelasSiswa(s);
    return '<tr data-id="'+s.id+'"><td class="col-no"><span>'+(i+1)+'</span></td>'+
      '<td><input data-paste="nisn" value="'+esc(s.nisn||'')+'"></td>'+
      '<td><input data-paste="nipd" value="'+esc(s.nipd||'')+'"></td>'+
      '<td><input data-paste="nama" value="'+esc(s.nama||'')+'"></td>'+
      '<td><input data-paste="kelas" list="pasteKelasList" value="'+esc(kelas)+'" placeholder="—"></td>'+
      mapel.map(function(m){return '<td><input class="num" data-paste="nilai" data-key="'+m.key+'" value="'+esc(rec&&rec.nilai[m.key]!=null?rec.nilai[m.key]:'')+'"></td>';}).join('')+'</tr>';
  }).join('');
  grid.innerHTML=head+'<tbody>'+badan+'</tbody>';
  grid.dataset.semester=sem;
  var info=document.querySelector('#pasteTahunInfo');
  if(info)info.textContent='Tahun pelajaran '+th+(filter?' · kelas '+filter:'');
  for(var i=0;i<3;i++)tambahBarisPasteNipd();
}
function tambahBarisPasteNipd(){
  var grid=document.querySelector('#pasteGrid');if(!grid||!grid.tBodies[0])return null;
  var mapel=daftarMapel(paketAktifApp());
  var kelasIsi=document.querySelector('#pasteKelas')?document.querySelector('#pasteKelas').value:'';
  var tr=document.createElement('tr');
  tr.innerHTML='<td class="col-no"><span></span></td>'+
    '<td><input data-paste="nisn" value=""></td>'+
    '<td><input data-paste="nipd" value=""></td>'+
    '<td><input data-paste="nama" value=""></td>'+
    '<td><input data-paste="kelas" list="pasteKelasList" value="'+esc(kelasIsi)+'" placeholder="—"></td>'+
    mapel.map(function(m){return '<td><input class="num" data-paste="nilai" data-key="'+m.key+'" value=""></td>';}).join('');
  grid.tBodies[0].appendChild(tr);
  try{nomorPaste();}catch(e){}
  return tr;
}
function terapkanPasteNilaiNipd(){
  var status=document.querySelector('#statusNilai');var grid=document.querySelector('#pasteGrid');
  if(!status||!grid||!grid.tBodies[0])return;
  var sem=grid.dataset.semester==='Genap'?'Genap':'Ganjil';var th=tahunSekarang();
  var baru=0,ubah=0,nilaiBaru=0,kelasBaru=0,lewat=0,idBaru=0;
  Array.from(grid.tBodies[0].rows).forEach(function(tr){
    var inpNama=tr.querySelector('[data-paste="nama"]');
    var inpNisn=tr.querySelector('[data-paste="nisn"]');
    var inpNipd=tr.querySelector('[data-paste="nipd"]');
    var inpKelas=tr.querySelector('[data-paste="kelas"]');
    var nama=inpNama?inpNama.value.trim():'';
    var nisn=inpNisn?inpNisn.value.replace(/\D/g,''):'';
    var nipd=inpNipd?inpNipd.value.trim():'';
    var kelas=inpKelas?inpKelas.value.trim():'';
    if(!nama&&!nisn&&!nipd)return;
    var st=tr.dataset.id?DB.students.find(function(x){return x.id===tr.dataset.id;}):null;
    if(!st)st=cariSiswaDraft(nisn,nama,nipd);
    var siswaLama=!!st;
    if(!st){if(!nama)return;st=buatSiswaBaru();baru++;}
    tr.dataset.id=st.id;
    if(nama&&st.nama!==nama)idBaru++;
    if(nisn&&String(st.nisn||'').replace(/\D/g,'')!==nisn)idBaru++;
    if(nipd&&String(st.nipd||'')!==nipd)idBaru++;
    if(nama)st.nama=nama;
    if(nisn)st.nisn=nisn;
    if(nipd)st.nipd=nipd;
    var recLama=recDari(st,th,sem);
    if(kelas){
      var kelasLama=(recLama&&recLama.kelas)||kelasSiswa(st);
      if(siswaLama&&String(kelasLama)!==kelas)kelasBaru++;
      st.kelas=kelas;
      if(!st.diterimaKelas)st.diterimaKelas=kelas;
      var rec=ensureRecord(st,th+'|'+sem);rec.kelas=kelas;
      if(!rec.tingkatanManual||!rec.tingkatan){rec.tingkatan=tingkatanDariKelas(kelas)||rec.tingkatan||PAKET[paketAktifApp()].tingkatan;rec.tingkatanManual=false;}
    }
    var terisi=0;
    tr.querySelectorAll('input[data-paste="nilai"]').forEach(function(inp){
      var teks=inp.value.trim();if(!teks)return;
      var v=numOf(teks);if(v===null){lewat++;return;}
      ensureRecord(st,th+'|'+sem).nilai[inp.dataset.key]=v;
      hasilNilaiFixMarker();
      nilaiBaru++;terisi++;
    });
    function hasilNilaiFixMarker(){}
    if(terisi){ubah++;if(!st.aktif)st.aktif=th+'|'+sem;}
  });
  if(!baru&&!ubah&&!kelasBaru&&!idBaru){
    status.className='status warn';status.textContent='Tidak ada data baru. Data yang tampil sudah tersimpan.';return;
  }
  save();renderAll();
  var bagian=[];
  if(baru)bagian.push(baru+' siswa baru');
  if(ubah)bagian.push(ubah+' siswa diisi');
  if(kelasBaru)bagian.push(kelasBaru+' kelas diperbarui');
  if(idBaru)bagian.push(idBaru+' identitas (nama/NISN/NIPD)');
  if(nilaiBaru)bagian.push(nilaiBaru+' nilai');
  status.className='status ok';
  status.textContent='Tersimpan — '+bagian.join(', ')+' ('+th+' '+sem+').'+(lewat?' '+lewat+' nilai dilewati (harus angka 0-100).':'');
  toast('Nilai tersimpan.','ok');
}
window.renderPasteGrid=renderPasteGridNipd;
window.tambahBarisPaste=tambahBarisPasteNipd;
window.terapkanPasteNilai=terapkanPasteNilaiNipd;
function gantiNode(sel,fn){
  var el=document.querySelector(sel);if(!el)return;
  var c=el.cloneNode(true);el.replaceWith(c);fn(c);
}
function pasangNipd(){
  try{
    var css=document.createElement('style');css.id='nipd-paste-css';
    css.textContent='.paste-table{min-width:1080px}.paste-table th:nth-child(1),.paste-table td:nth-child(1){width:34px}.paste-table th:nth-child(2),.paste-table td:nth-child(2){width:100px}.paste-table th:nth-child(3),.paste-table td:nth-child(3){width:90px}.paste-table th:nth-child(4),.paste-table td:nth-child(4){width:170px}.paste-table th:nth-child(5),.paste-table td:nth-child(5){width:60px}.paste-table th:nth-child(n+6),.paste-table td:nth-child(n+6){width:56px}.paste-table th:nth-child(4){text-align:left}.paste-table td:nth-child(n+5) input{text-align:center}.paste-table td:nth-child(2) input,.paste-table td:nth-child(3) input,.paste-table td:nth-child(4) input,.paste-table td:nth-child(5) input{font-size:12px;padding:6px 5px}.paste-table th:nth-child(1),.paste-table td:nth-child(1),.paste-table th:nth-child(2),.paste-table td:nth-child(2),.paste-table th:nth-child(3),.paste-table td:nth-child(3),.paste-table th:nth-child(4),.paste-table td:nth-child(4){position:sticky;z-index:2}.paste-table th:nth-child(1),.paste-table td:nth-child(1),.paste-table th:nth-child(2),.paste-table td:nth-child(2),.paste-table th:nth-child(3),.paste-table td:nth-child(3),.paste-table th:nth-child(4),.paste-table td:nth-child(4){position:sticky;z-index:2}.paste-table th:nth-child(1),.paste-table td:nth-child(1){left:0}.paste-table th:nth-child(2),.paste-table td:nth-child(2){left:34px}';
    document.head.appendChild(css);
  }catch(e){}
  gantiNode('#btnApplyPasteNilai',function(c){c.addEventListener('click',terapkanPasteNilaiNipd);});
  gantiNode('#pasteSemester',function(c){c.addEventListener('change',renderPasteGridNipd);});
  gantiNode('#pasteKelas',function(c){c.addEventListener('change',renderPasteGridNipd);});
  try{document.querySelectorAll('.hint').forEach(function(el){
    if(el.textContent&&/Nama atau NISN yang sudah ada akan diperbarui/.test(el.textContent)){
      el.textContent='Baris kosong di bawah dipakai untuk siswa baru. NIPD, nama, atau NISN yang sudah ada akan diperbarui, bukan digandakan. Urutan kolomnya sama seperti Draft Excel: No, NISN, NIPD, Nama, Kelas, lalu nilai. Kolom Kelas diisi kelas paket ini (mis. X, XI, XII); kelas lain tetap boleh ditulis untuk siswa pindahan. Pilih kelas di “Tampilkan kelas” dulu bila ingin mengisi satu kelas saja.';
    }
  });}catch(e){}
  try{renderPasteGridNipd();}catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pasangNipd);else pasangNipd();
setTimeout(function(){try{renderPasteGridNipd();}catch(e){}},1200);
})();
