# Tagihan Kacamata — Optik Ready

Aplikasi web React (Vite + Tailwind CSS + Lucide React + SheetJS) untuk mengubah laporan Excel
pemesanan kacamata menjadi template pesan penagihan WhatsApp yang siap di-copy-paste.

## Menjalankan

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

## Cara pakai

1. Unggah / tarik file laporan `.xlsx` atau `.xls` ke halaman utama.
2. Pilih instansi/blok, bulan tagihan, tahun, dan sapaan default.
3. Status **Sudah Jatuh Tempo / Akan Jatuh Tempo** dihitung terhadap tanggal hari ini secara
   realtime (jam di header terus berjalan). Centang **Sinkron tanggal sekarang** untuk memakai
   tanggal manual jika diperlukan.
4. Atur filter (default: hanya yang belum bayar / `KET` kosong) dan pencarian.
5. Lihat **Progres penagihan**: bar segmentasi menunjukkan `Sudah bayar`, `Sudah ditagih`, dan
   `Belum ditagih` beserta persentasenya.
6. Periksa kartu klien: setiap kartu diberi **nomor index urut**. Nama & sapaan bisa diubah, teks
   pesan bisa diedit manual, dan `No. Excel` tetap ditampilkan sebagai referensi.
7. Klik **Copy Pesan** atau **WhatsApp**. Penanda **Sudah Dicopy** mencegah double kirim.
   Setelah tombol **WhatsApp** diklik, klien otomatis ditandai **Sudah Ditagih** sehingga keluar
   dari filter "hanya yang belum bayar" dan jumlah **Belum bayar** berkurang. Toast **Undo**
   muncul beberapa detik untuk membatalkan penandaan.
8. Riwayat penagihan disimpan per klien (jumlah, waktu terakhir, dan sumber `WA`/`Manual`), bukan
   hanya `true/false`. Status lama dari versi sebelumnya otomatis dimigrasikan.
9. Gunakan toggle **Kartu | Tabel** untuk berpindah ke mode tabel ringkas. Tabel menyediakan aksi
   `Copy`, `WhatsApp`, dan **Tandai manual** tanpa harus membuka WA.
10. Status & pilihan tampilan disimpan di browser per kombinasi file + bulan + tahun. Tombol
    **Reset status tagih** mengembalikan status penagihan.

## Struktur Excel yang didukung

- Satu sheet dapat berisi **beberapa blok laporan vertikal** untuk instansi berbeda.
- Awal blok: baris kop mengandung `LAPORAN PEMESANAN KACAMATA` / nama instansi
  (mis. `Kantor Kecamatan Leuwiliang`, `Kantor Kecamatan cisauk`) dan header kolom dengan
  `NAMA KLIEN`, `SCHEDULE ANGSURAN`, sub-header bulan + `KET`, serta `TGL BAYAR`.
- Akhir blok: baris dengan kolom A berisi `TOTAL` (case-insensitive) atau awal blok berikutnya.
  Baris `Note :` dan baris kosong diabaikan.
- Data: `NO.`, `NO SPK`, `NAMA KLIEN`, `BAGIAN`, `NO HP`, pasangan `[BULAN]` + `KET` dinamis,
  dan `TGL BAYAR`. Baris dengan semua nominal `0` / kosong dilewati.
- Nama klien yang seluruhnya huruf kecil otomatis diubah ke Title Case, tetap bisa diedit manual.

Seluruh pemrosesan file terjadi di browser; tidak ada data yang dikirim ke server.

## Rekening default

```
BCA 8990064718 a/n Dadan Sudrajat

BRI 050901039039507 a/n Dadan Sudrajat

Mandiri 1280006344912 a/n Dadan Sudrajat
```

Dapat diubah lewat panel **Rekening** di halaman utama.
