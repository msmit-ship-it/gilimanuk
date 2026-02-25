# PANDUAN DEPLOY KE HOSTINGER (PHP VERSION)

Dashboard Monitoring Parkir Pelabuhan Gilimanuk telah dirancang untuk berjalan di shared hosting (Hostinger) tanpa perlu database.

## 1. Struktur Folder
Pastikan struktur folder di `public_html` Anda seperti ini:
- `index.php`
- `config.php`
- `upload.php`
- `download.php`
- `data/`
  - `current.csv`
  - `uploads/` (pastikan folder ini writable/permission 755)

## 2. Cara Ubah Password
Buka file `config.php` dan ubah nilai pada bagian:
```php
define('MSM_PASS', '321'); // Ganti 321 dengan password baru MSM
define('BPD_PASS', '321'); // Ganti 321 dengan password baru BPD
```

## 3. Cara Ubah Rule Fee (Audit)
Buka file `config.php` dan sesuaikan array `$CONFIG_RULES`:
- `tarif_dasar`: Sesuaikan nilai per jenis kendaraan.
- `fee_jmto_rate`: Ubah `0.007` jika persentase berubah.
- `fee_bpd`: Sesuaikan logika `if` berdasarkan range tarif.

## 4. Checklist Audit Angka
Sistem menghitung otomatis:
- **Total Retribusi**: `jumlah_kendaraan * tarif_dasar`
- **Total Biaya Layanan (All biaya layanan+MDR)**: `jumlah_kendaraan * (fee_bpd + fee_jmto + margin_msm)`
- **Saldo Bersih**: `total_pendapatan - total_biaya_layanan`

## 5. Keamanan
- Folder `data/` sebaiknya dilindungi dengan `.htaccess` untuk mencegah akses langsung ke file CSV.
- Sistem sudah dilengkapi session timeout otomatis (default 1 jam).

## 6. Troubleshooting (Blank Putih)
Jika setelah upload muncul layar putih:
1. Pastikan file `config.php` sudah diupload di folder yang sama dengan `index.php`.
2. Pastikan file `data/current.csv` ada (bisa copy dari folder project).
3. Cek apakah folder `data` dan `data/uploads` sudah ada dan memiliki izin tulis (Permission 755).
4. Saya sudah menambahkan **Debug Mode** di `index.php`. Jika masih blank, layar akan menampilkan pesan error spesifik. Jika sudah normal, Anda bisa menghapus baris `error_reporting` di bagian atas `index.php`.
5. Pastikan versi PHP di Hostinger minimal 7.4 atau 8.x.
