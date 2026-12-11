# Rapor Digital RNJ - cara pasang ke Cloudflare dari GitHub

Repo ini adalah sumber kode aplikasi rapor. Server Cloudflare membaca repo ini. Data siswa disimpan di database Cloudflare D1, bukan di GitHub.

## Isi baru
- `proktor.html` di root: halaman khusus proktor pusat.
- `server/worker.js`: server login cabang + penyimpanan data per cabang.
- `server/manifest.sites.json`: catatan manifest Sites lama.

## Cara pasang di Cloudflare (sekali saja)
1. Buka dash.cloudflare.com -> Workers & Pages -> Create -> Import a repository.
2. Pilih repo ini, cabang `main`.
3. Build command kosongkan. Deploy command kosongkan dulu.
4. Setelah Worker dibuat: Settings -> Bindings -> Add binding -> D1 database.
   - Nama variabel: `DB`
   - Database: `rapor-rnj-versi2026`
5. Deploy. Alamat `<nama>.workers.dev`.
   - `/` halaman rapor untuk guru.
   - `/proktor` halaman khusus proktor.

## Setiap ada perbaikan
Ubah kode di repo ini (commit ke main). Cloudflare memasang ulang sendiri. Data siswa di database tidak berubah.
