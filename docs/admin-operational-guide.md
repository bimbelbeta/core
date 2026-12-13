# Panduan Operasional Admin Bimbel Beta

Panduan ini ditujukan untuk admin Bimbel Beta yang menjalankan kegiatan sehari-hari melalui halaman admin. Anda tidak perlu memahami pemrograman untuk mengikuti panduan ini.

Panduan ini menjelaskan cara membuat tryout, mengatur soal dan skor, mengunggah atau memakai ulang gambar, memantau dan mengunduh hasil peserta, memahami alur ujian peserta, serta menangani kendala operasional.

## 1. Sebelum mulai

Buka halaman admin di alamat `/admin`, lalu masuk menggunakan akun Anda sendiri.

| Jenis akun     | Menu yang dapat dibuka                                         |
| -------------- | -------------------------------------------------------------- |
| Admin          | Dashboard, Tryout, Bank Soal, Kelas, dan Passing Grade         |
| Superadmin     | Semua menu admin, ditambah Pengguna, Produk, dan Kode Referral |
| Pengguna biasa | Tidak dapat membuka halaman admin                              |

Menu **Dashboard Siswa** pada kelompok **Lainnya** di sidebar digunakan untuk beralih cepat ke tampilan siswa. Jangan membagikan password, sesi login, atau kode rahasia kepada orang lain.

### Pekerjaan yang dapat dilakukan melalui halaman admin

| Pekerjaan                            | Dapat dilakukan sendiri? | Tindakan                                                                  |
| ------------------------------------ | ------------------------ | ------------------------------------------------------------------------- |
| Membuat dan mengatur tryout          | Ya                       | Gunakan menu **Tryout**                                                   |
| Menambah subtest dan soal            | Ya                       | Gunakan tab **Subtest**                                                   |
| Mengatur skor subtest (UTBK)         | Ya                       | Gunakan tab **Skoring** (TKA otomatis 0–100)                              |
| Mengganti tipe soal                  | Ya                       | Buka **Edit soal** dari Bank Soal atau subtest                            |
| Mengunggah dan memakai ulang gambar  | Ya                       | Gunakan unggah gambar (maks. 5 MB) atau **Pilih Gambar dari Bank Soal**   |
| Menghitung ulang hasil lama          | Otomatis                 | Perubahan kunci jawaban atau tabel skor otomatis menghitung ulang hasil   |
| Mengunduh hasil tryout (CSV/Excel)   | Ya                       | Gunakan tombol ekspor di tab **Percobaan**                                |
| Melihat tanggal pendaftaran pengguna | Ya, khusus superadmin    | Lihat kolom **Tanggal Pendaftaran** di daftar **Pengguna** atau detailnya |

Jika sebuah tombol tidak tersedia, jangan mencoba mengubah data memakai alat khusus di luar halaman admin. Hubungi tim teknis.

## 2. Cara bekerja dengan aman

1. Buat tryout dalam status **Draf**.
2. Lengkapi subtest, soal, kunci jawaban, waktu, dan skor.
3. Uji tryout menggunakan akun peserta uji.
4. Terbitkan tryout hanya setelah semua bagian diperiksa.
5. Setelah peserta mulai mengerjakan, hindari perubahan besar pada susunan subtest. Jika kunci jawaban atau skoring harus diperbaiki, perhatikan bahwa sistem akan menghitung ulang seluruh percobaan yang sudah berstatus **Selesai**.
6. Setelah menyimpan perubahan, tunggu pesan berhasil lalu muat ulang halaman bila diperlukan untuk memastikan perubahan tersimpan.

Jangan menghapus tryout atau subtest yang sudah pernah dikerjakan peserta. Penghapusan dapat menghilangkan jawaban dan hasil peserta secara permanen.

## 3. Membuat tryout

### 3.1 Mengisi informasi dasar

1. Buka menu **Tryout**.
2. Pilih **Tambah tryout**.
3. Isi bagian berikut:
   - **Judul**: nama tryout yang akan dilihat peserta.
   - **Deskripsi**: penjelasan singkat tentang tryout.
   - **Kategori**: pilih SD, SMP, SMA (kategori TKA), atau UTBK.
   - **Status**: pilih **Draf** selama tryout masih disiapkan.
   - **Periode tryout**: isi tanggal mulai dan selesai jika tryout hanya boleh dikerjakan pada waktu tertentu.
4. Pilih **Tambah tryout**.
5. Buka tryout yang baru dibuat.

### 3.2 Memahami status tryout

| Status     | Artinya                                                   |
| ---------- | --------------------------------------------------------- |
| **Draf**   | Tryout masih disiapkan dan belum dapat dikerjakan peserta |
| **Terbit** | Tryout dapat terlihat oleh peserta                        |
| **Arsip**  | Tryout disembunyikan dari peserta                         |

Tryout yang sudah diterbitkan tetap tidak dapat dimulai sebelum tanggal mulai atau setelah tanggal selesai.

### 3.3 Menambah subtest

1. Buka tryout.
2. Pilih tab **Subtest**.
3. Pilih **Buat Subtest Pertama** atau **Tambah subtest**.
4. Isi nama dan deskripsi subtest.
5. Isi durasi dalam menit. Gunakan angka yang lebih besar dari nol.
6. Pilih urutan soal:
   - **Berurutan** untuk menampilkan soal sesuai urutan.
   - **Acak** untuk mengacak soal bagi peserta.
7. Pilih **Tambah Subtest**.

Subtest baru akan ditempatkan setelah subtest terakhir.

### 3.4 Membuat kode akses

Kode akses dapat diberikan kepada peserta yang diizinkan mengikuti tryout.

1. Buka tab **Kode akses** pada tryout.
2. Isi label yang mudah dipahami, misalnya **Gelombang 1**.
3. Isi kode sendiri atau kosongkan agar sistem membuatkannya.
4. Atur jumlah maksimal penggunaan dan tanggal kedaluwarsa jika diperlukan.
5. Pilih **Buat kode akses**.
6. Salin kode dan bagikan hanya kepada peserta yang berhak.

Kode tidak dapat digunakan jika sudah dinonaktifkan, kedaluwarsa, atau mencapai batas penggunaan.

### 3.5 Pemeriksaan sebelum diterbitkan

- [ ] Judul, kategori, deskripsi, dan periode sudah benar.
- [ ] Setiap subtest memiliki nama dan durasi yang sesuai.
- [ ] Urutan subtest sudah benar.
- [ ] Setiap subtest memiliki soal.
- [ ] Semua soal memiliki jawaban benar dan pembahasan.
- [ ] Untuk UTBK, tabel skor sudah diperiksa dari nol jawaban benar sampai semua jawaban benar.
- [ ] Kode akses sudah diuji jika akan digunakan.
- [ ] Tryout sudah dicoba menggunakan akun peserta uji.
- [ ] Setelah semuanya benar, pilih tombol **Terbitkan** di bagian atas halaman detail tryout atau ubah status menjadi **Terbit** lalu pilih **Simpan Perubahan**.

## 4. Menambah soal

### 4.1 Membuat soal dari Bank Soal

1. Buka menu **Bank Soal**.
2. Pilih **Tambah soal**.
3. Isi pertanyaan pada bagian **Konten soal**.
4. Pilih tipe jawaban:
   - **Pilihan ganda**.
   - **PG kompleks**.
   - **Esai**.
5. Isi pilihan jawaban atau kunci jawaban.
6. Isi pembahasan. Pembahasan dapat berupa teks, gambar saja, atau gabungan keduanya.
7. Tambahkan tag agar soal mudah ditemukan.
8. Pilih **Simpan soal**.

Soal yang dibuat dari Bank Soal belum otomatis masuk ke subtest.

### 4.2 Membuat soal dari dalam subtest

1. Buka tryout dan pilih tab **Subtest**.
2. Buka subtest tujuan.
3. Pilih **Buat soal**.
4. Isi soal, jawaban, dan pembahasan.
5. Simpan soal.
6. Pastikan soal muncul di dalam subtest.

Jika soal sudah tersimpan tetapi belum muncul, cari soal tersebut di Bank Soal lalu tambahkan ke subtest. Jangan langsung membuat salinan baru karena dapat menimbulkan soal ganda.

### 4.3 Memasang soal yang sudah ada

1. Buka subtest tujuan.
2. Pilih **Tambah soal**.
3. Cari soal berdasarkan isi pertanyaannya.
4. Pilih soal yang diinginkan.
5. Pastikan tanda **Ditambahkan** muncul.

Satu soal tidak dapat dimasukkan dua kali ke subtest yang sama, tetapi boleh digunakan pada subtest lain.

### 4.4 Aturan setiap tipe soal

#### Pilihan ganda

- Harus memiliki 2 sampai 7 pilihan.
- Harus memiliki tepat satu jawaban benar.

#### PG kompleks

- Harus memiliki 2 sampai 7 pernyataan.
- Harus memiliki minimal satu pernyataan yang ditandai benar.
- Jawaban peserta dianggap benar jika semua pilihan yang seharusnya benar dipilih dan tidak ada pilihan salah yang ikut dipilih.

#### Esai

- Tidak memakai daftar pilihan.
- Jawaban peserta dibatasi paling banyak 15 karakter.
- Sistem tidak membedakan huruf besar dan kecil serta mengabaikan spasi di awal dan akhir jawaban.
- Perbedaan ejaan atau tanda baca dapat menyebabkan jawaban dianggap salah.

## 5. Mengatur skor

Cara perhitungan skor berbeda antara kategori **UTBK** dan **TKA (SD, SMP, SMA)**.

### 5.1 Skoring UTBK (Skala 0–1000)

Skor UTBK diatur per subtest melalui tab **Skoring**:

1. Buka tryout UTBK dan pilih tab **Subtest**.
2. Buka subtest yang ingin diatur.
3. Pilih tab **Skoring**.
4. Isi skor untuk setiap jumlah jawaban benar, atau gunakan **Tempel skor** mulai dari satu jawaban benar.
5. Pilih **Simpan skoring**.

Jika tabel skor dikosongkan (atau Anda memilih **Kembalikan ke linear**), sistem membagi jumlah jawaban benar dengan jumlah seluruh soal lalu mengubahnya ke skala 0 sampai 1000.

Contoh untuk subtest UTBK dengan 5 soal:

| Jawaban benar | Skor otomatis |
| ------------: | ------------: |
|             0 |             0 |
|             1 |           200 |
|             2 |           400 |
|             3 |           600 |
|             4 |           800 |
|             5 |          1000 |

### 5.2 Skoring TKA untuk SD, SMP, dan SMA (Skala 0–100)

Untuk tryout berkategori **SD**, **SMP**, atau **SMA**:

- Skor setiap mapel TKA dihitung otomatis pada skala **0 sampai 100** dengan pembulatan dua angka di belakang koma berdasarkan rasio jawaban benar dibagi jumlah soal pada mapel tersebut.
- Tabel `scoringMap` tidak dipakai untuk kategori TKA.
- Nilai akhir tryout TKA adalah rata-rata dari seluruh mapel yang memiliki soal (skala maksimum 100).
- Halaman hasil peserta TKA menampilkan skor mapel beserta jumlah jawaban benar, misalnya `8 / 10 Benar`.

### 5.3 Aturan umum skor

- Skor pada tabel UTBK harus berupa angka, tidak boleh kurang dari nol, dan tidak boleh turun ketika jumlah jawaban benar bertambah.
- Subtest atau mapel tanpa soal tidak ikut dihitung dalam rata-rata nilai akhir.
- Subtest yang belum dikerjakan saat waktu habis dihitung bernilai nol.

## 6. Mengganti tipe soal yang sudah tersimpan

Halaman **Edit soal** mendukung penggantian tipe soal (misalnya dari **Pilihan ganda** ke **PG kompleks** atau **Esai**).

Langkah yang aman:

1. Pastikan apakah soal sudah pernah dikerjakan peserta.
2. Jika belum dikerjakan, buka **Edit soal**, ubah tipe soal, perbarui pilihan atau kunci jawaban, lalu simpan.
3. Jika soal sudah pernah dikerjakan peserta, hindari mengubah tipe soal karena jawaban lama peserta dapat menjadi tidak cocok dengan tipe baru. Buat soal baru bila perubahan bersifat struktural.
4. Setiap perubahan pada kunci jawaban atau pilihan benar/salah soal akan otomatis menghitung ulang percobaan yang sudah berstatus **Selesai**.

## 7. Mengunggah dan memakai ulang gambar soal

Editor soal menyediakan tiga cara untuk menyisipkan gambar:

1. **Unggah langsung dari perangkat**: klik ikon gambar pada toolbar editor lalu pilih **Unggah Gambar (Maks. 5 MB)**. File gambar diunggah ke penyimpanan objek melalui rute unggah khusus admin (`POST /upload`) dan langsung disisipkan ke editor.
2. **Tempel alamat gambar (URL)**: masukkan URL gambar (`https://...`) pada popover gambar lalu pilih **Tambah**.
3. **Galeri Bank Soal**: klik ikon **Pilih Gambar dari Bank Soal** pada toolbar editor, cari berdasarkan potongan isi soal atau URL, lalu klik gambar untuk menyisipkannya tanpa membuat salinan file baru.

Aturan keamanan gambar:

- Ukuran file maksimal adalah **5 MB** dan harus bertipe gambar (`image/*`).
- Hanya akun **Admin** dan **Superadmin** yang diizinkan mengunggah gambar.
- Pastikan gambar dapat dimuat dengan jelas pada tampilan peserta sebelum tryout diterbitkan.

## 8. Menghitung ulang hasil peserta

Skor dihitung otomatis saat peserta menyelesaikan tryout atau saat waktu pengerjaan habis.

Selain itu, sistem menjalankan **penghitungan ulang otomatis** setiap kali admin mengubah:

- Kunci jawaban esai atau status benar/salah pada pilihan jawaban.
- Daftar soal di dalam subtest.
- Tabel skoring subtest UTBK.

Perilaku penghitungan ulang:

- Seluruh percobaan yang sudah berstatus **Selesai** (termasuk percobaan ulang latihan dan percobaan yang dicabut) otomatis dihitung ulang.
- Percobaan yang masih berstatus **Berlangsung** tidak disentuh hingga peserta menyelesaikannya atau waktunya habis.
- Setelah melakukan perubahan pada tryout yang sudah diikuti peserta, periksa tab **Percobaan** untuk memastikan nilai subtest, nilai akhir, dan peringkat resmi sudah sesuai.

## 9. Mengunduh hasil tryout

Tab **Percobaan** pada detail tryout menyediakan tombol ekspor langsung ke berkas **CSV** dan **Excel (.xlsx)**.

Langkah mengunduh hasil:

1. Buka menu **Tryout** lalu pilih tryout yang diinginkan.
2. Buka tab **Percobaan**.
3. Pilih tombol ekspor **CSV** atau **Excel**.

Berkas unduhan memuat:

- Nama, email, dan tanggal pendaftaran peserta.
- Target universitas dan program studi (untuk UTBK).
- Nomor percobaan, waktu mulai, waktu selesai, dan status pengerjaan.
- Peringkat resmi (hanya untuk percobaan pertama yang selesai dan tidak dicabut; nilai sama mendapat peringkat sama).
- Nilai akhir serta nilai dan jumlah jawaban benar pada setiap subtest.

Hasil tryout berisi data pribadi peserta. Simpan hanya di tempat kerja yang disetujui, jangan kirim ke grup umum, dan hapus salinan yang sudah tidak dibutuhkan.

## 10. Melihat tanggal pendaftaran pengguna

Menu **Pengguna** hanya tersedia untuk superadmin.

1. Buka menu **Pengguna**.
2. Lihat kolom **Tanggal Pendaftaran** langsung pada tabel pengguna.
3. Gunakan pengurutan daftar untuk melihat pengguna yang paling baru atau paling lama mendaftar, serta pencarian nama/email yang tidak peka huruf besar-kecil.
4. Pilih nama pengguna untuk membuka detail pengguna dan melihat bagian **Dibuat** serta **Diupdate**.

## 11. Alur ujian peserta, pengerjaan ulang, dan papan peringkat

Memahami alur di sisi peserta membantu admin menangani pertanyaan peserta:

- **Halaman pratinjau subtest**: sebelum memulai tryout, peserta melihat daftar subtest/mapel beserta jumlah soal dan durasinya. Untuk UTBK, peserta juga dapat mengatur Target PTN sebelum mulai.
- **Timer dan jeda antar subtest**: setiap subtest memiliki timer masing-masing. Saat waktu subtest habis, dialog waktu habis muncul lalu peserta masuk ke layar jeda 60 detik sebelum subtest berikutnya dimulai.
- **Pengumpulan lebih awal**: pada soal terakhir subtest non-akhir, peserta dapat menekan tombol **Selesai**. Sistem menampilkan dialog konfirmasi **Selesaikan Subtes?** (atau **Selesaikan Mapel TKA?**) yang menampilkan jumlah soal belum dijawab dan ditandai ragu-ragu, dengan tombol **Cek Kembali** dan **Ya, Selesaikan**.
- **Halaman hasil**: menampilkan ringkasan 2 kartu (**Skor** dan **Peringkat**) serta tabel pembahasan per subtest/mapel.
- **Pengerjaan ulang (Retake)**: setelah menyelesaikan percobaan pertama (resmi), peserta dapat menekan **Kerjakan Ulang** selama periode tryout masih terbuka. Percobaan ke-2 dan seterusnya berstatus **Latihan** dan tidak mengubah skor resmi maupun peringkat di Leaderboard.
- **Kunci papan peringkat (Leaderboard)**: server mengunci data papan peringkat suatu tryout hingga peserta menyelesaikan percobaan resmi pertama (`attemptNumber = 1`). Jika peserta sedang mengerjakan percobaan ulang, tryout yang sudah memiliki percobaan pertama selesai tetap dapat dilihat peringkatnya.

## 12. Akses kelas dan materi

Semua pengguna yang sudah login dapat membuka seluruh kelas dan materi, termasuk video, catatan, dan latihan. Akses materi tidak bergantung pada status premium.

Status premium masih dipakai untuk fitur lain sesuai pengaturan produk. Jika pengguna yang sudah login masih melihat tanda terkunci:

1. Minta pengguna memuat ulang halaman.
2. Jika masih terkunci, minta pengguna keluar lalu masuk kembali.
3. Catat nama kelas, nama materi, tautan halaman, dan waktu kejadian, lalu hubungi tim teknis.

## 13. Memantau percobaan peserta

1. Buka tryout.
2. Pilih tab **Percobaan**.
3. Periksa nama peserta, nomor percobaan, status, peringkat resmi, nilai akhir, nilai setiap subtest, waktu mulai, dan waktu selesai.
4. Gunakan tombol halaman berikutnya atau sebelumnya untuk melihat peserta lain.

| Status          | Artinya                                                   |
| --------------- | --------------------------------------------------------- |
| **Belum Mulai** | Percobaan sudah tercatat tetapi belum dimulai             |
| **Berlangsung** | Peserta masih mengerjakan atau belum menyelesaikan tryout |
| **Selesai**     | Peserta sudah menyelesaikan tryout                        |

Tanda minus berarti nilai, peringkat, atau waktu selesai belum tersedia. Tanda tersebut bukan nilai nol.

## 14. Mengatasi masalah umum

### Tryout terlihat tetapi tidak dapat dimulai

Periksa hal berikut:

1. Status tryout harus **Terbit**.
2. Waktu pengerjaan harus berada dalam periode tryout.
3. Tryout harus memiliki minimal satu subtest yang berisi soal.
4. Jika menggunakan kode akses, pastikan kode aktif, belum kedaluwarsa, dan belum habis digunakan.

### Soal tidak dapat disimpan

Periksa jumlah pilihan dan jawaban benar. Pilihan ganda harus memiliki tepat satu jawaban benar, PG kompleks minimal satu jawaban benar, dan soal esai tidak boleh memiliki daftar pilihan.

### Skor tidak dapat disimpan

Pastikan semua nilai pada tabel skor UTBK berupa angka, tidak negatif, dan tidak turun ketika jumlah jawaban benar bertambah.

### Gambar gagal diunggah

Pastikan file bertipe gambar (`image/*`), ukuran tidak melebihi **5 MB**, dan Anda login sebagai **Admin** atau **Superadmin**.

### Hasil kosong atau peringkat tidak muncul

Pastikan peserta sudah menyelesaikan percobaan resmi pertama (`Percobaan 1`). Peringkat hanya diberikan pada percobaan pertama yang berstatus **Selesai**, tidak dicabut, dan memiliki nilai.

### Perubahan tidak terlihat

Pastikan pesan berhasil sudah muncul, lalu muat ulang halaman. Jika perubahan tetap tidak terlihat, catat langkah yang dilakukan dan hubungi tim teknis.

## 15. Informasi yang perlu disiapkan saat meminta bantuan

Sertakan informasi berikut agar masalah lebih cepat diperiksa:

- Nama menu atau halaman.
- Nama tryout, subtest, soal, atau peserta yang terkait.
- Tautan halaman.
- Waktu kejadian beserta zona waktu.
- Langkah yang dilakukan sebelum masalah muncul.
- Hasil yang diharapkan dan hasil yang terlihat.
- Pesan kesalahan atau tangkapan layar jika ada.

Jangan menyertakan password, kode rahasia, atau data pribadi yang tidak diperlukan.

---

_Terakhir diperbarui: 13 Desember 2026 (selaras dengan implementasi Sprint 1–3)._
