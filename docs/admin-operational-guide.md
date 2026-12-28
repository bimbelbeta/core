# Panduan operasional admin Bimbel Beta

Panduan ini ditujukan untuk admin Bimbel Beta yang menjalankan kegiatan sehari-hari melalui halaman admin. Anda tidak perlu memahami pemrograman untuk mengikuti panduan ini.

Panduan ini menjelaskan cara membuat dan mengarsipkan tryout, mengatur subtest, soal, dan skor, mengunggah atau memakai ulang gambar, memantau dan mengunduh hasil peserta, melihat jawaban peserta, mengelola Kelas dan Passing grade, memahami alur ujian peserta, serta menangani kendala operasional.

## 1. Sebelum mulai

Buka halaman admin di alamat `/admin`, lalu masuk menggunakan akun Anda sendiri.

| Jenis akun     | Menu yang dapat dibuka                                        |
| -------------- | ------------------------------------------------------------- |
| Admin          | Dashboard, Tryout, Bank soal, Kelas, dan Passing grade        |
| Superadmin     | Semua menu admin, ditambah Pengguna, Produk, dan Kode referal |
| Pengguna biasa | Tidak dapat membuka halaman admin                             |

Menu **Dashboard siswa** pada kelompok **Lainnya** di sidebar digunakan untuk beralih cepat ke tampilan siswa. Jangan membagikan password, sesi login, atau kode rahasia kepada orang lain.

Catatan fitur nonaktif saat ini:

- Modul pembayaran Midtrans, **Produk**, **Kode referal**, dan penguncian konten premium sedang dinonaktifkan (`FEATURE_FLAGS.payments` dan `FEATURE_FLAGS.premiumContentGate` bernilai `false`).
- Tab **Kode akses** pada detail tryout tersedia untuk manajemen daftar kode, tetapi belum diperiksa saat siswa memulai tryout.

### Mencari dengan cepat

Tekan **Ctrl+K** (atau **Cmd+K** di Mac) dari halaman admin mana pun untuk mencari halaman, tryout, soal, atau kelas. Ketik nomor soal seperti `#412` untuk langsung membuka soal tersebut.

### Pekerjaan yang dapat dilakukan melalui halaman admin

| Pekerjaan                                                                   | Dapat dilakukan sendiri? | Tindakan                                                                                                                |
| --------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Membuat, menduplikasi, dan mengarsipkan tryout                              | Ya                       | Gunakan menu **Tryout**                                                                                                 |
| Menambah, mengubah, mengurutkan, dan menghapus subtest                      | Ya                       | Gunakan tab **Subtest**                                                                                                 |
| Menambah, menyalin, menempel, mengurutkan, dan mengedit soal                | Ya                       | Gunakan **Bank soal** atau tab **Subtest**                                                                              |
| Mengatur skor subtest (UTBK)                                                | Ya                       | Gunakan tab **Skoring** (TKA otomatis 0-100)                                                                            |
| Mengunggah dan memakai ulang gambar                                         | Ya                       | Gunakan **Unggah gambar**, tempel/seret langsung ke editor, atau **Pilih gambar dari bank soal**                        |
| Menghitung ulang hasil lama                                                 | Otomatis                 | Perubahan kunci jawaban, daftar soal subtest, atau tabel skor otomatis menghitung ulang percobaan berstatus **Selesai** |
| Mengunduh hasil tryout (CSV/Excel)                                          | Ya                       | Gunakan tombol **Ekspor hasil** di tab **Percobaan**                                                                    |
| Memeriksa jawaban peserta per subtest                                       | Ya                       | Gunakan tombol **Lihat jawaban** di tab **Percobaan**                                                                   |
| Mengelola mata pelajaran, video, catatan, dan latihan soal                  | Ya                       | Gunakan menu **Kelas**                                                                                                  |
| Mengelola universitas, program studi, logo, dan data tahunan                | Ya                       | Gunakan menu **Passing grade**                                                                                          |
| Melihat tanggal terdaftar dan mengelola role, kredit, atau premium pengguna | Ya, khusus superadmin    | Gunakan menu **Pengguna**                                                                                               |

Jika sebuah tombol tidak tersedia, jangan mencoba mengubah data memakai alat khusus di luar halaman admin. Hubungi tim teknis.

## 2. Cara bekerja dengan aman

1. Buat tryout dalam status **Draf**.
2. Lengkapi subtest, soal, kunci jawaban, waktu, dan skor.
3. Uji tryout menggunakan akun peserta uji.
4. Terbitkan tryout hanya setelah semua bagian diperiksa.
5. Setelah peserta mulai mengerjakan, hindari perubahan besar pada susunan subtest. Jika kunci jawaban, daftar soal, atau skoring berubah pada tryout yang sudah terbit, sistem menampilkan peringatan bahwa skor peserta yang sudah selesai akan dihitung ulang otomatis.
6. Untuk perubahan yang bersifat in-place (seperti mengubah urutan subtest, urutan soal, atau menyimpan pengaturan), tunggu indikator penyimpanan selesai lalu muat ulang halaman bila perlu untuk memastikan perubahan tersimpan.

Tryout yang sudah memiliki percobaan tidak dapat dihapus. Gunakan fitur **Arsipkan tryout** agar data nilai peserta tetap aman.

## 3. Membuat tryout

### 3.1 Mengisi informasi dasar

1. Buka menu **Tryout**.
2. Pilih **Tambah tryout**.
3. Isi bagian berikut:
   - **Judul**: nama tryout yang akan dilihat peserta.
   - **Kategori**: pilih SD, SMP, SMA (kategori TKA), atau UTBK.
   - **Deskripsi** (opsional): penjelasan singkat tentang tryout.
   - **Status**: pilih **Draf** selama tryout masih disiapkan.
   - **Periode tryout** (opsional): isi tanggal mulai dan selesai jika tryout hanya boleh dikerjakan pada waktu tertentu. Kosongkan agar tersedia segera atau tanpa batas waktu.
4. Pilih **Tambah tryout** untuk menyimpan, lalu buka tryout yang baru dibuat.

Catatan skema database: kolom `passing_grade` (default `600`) ada di tabel `tryout` dalam database, tetapi tidak ditampilkan di form **Pengaturan** tryout karena passing grade per program studi dikelola melalui menu **Passing grade**.

### 3.2 Menduplikasi tryout

Untuk mempercepat pembuatan tryout baru dengan struktur serupa, buka menu aksi pada baris tryout di daftar **Tryout**, lalu pilih **Duplikat tryout**. Periksa kembali judul, periode, subtest, soal, dan status draf pada hasil duplikat sebelum diterbitkan.

### 3.3 Memahami status tryout

| Status     | Artinya                                                                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Draf**   | Tryout masih disiapkan dan belum dapat dikerjakan peserta                                                                                                   |
| **Terbit** | Tryout terlihat oleh peserta                                                                                                                                |
| **Arsip**  | Tryout disembunyikan dari peserta dan tidak dapat dimulai lagi, tetapi peserta yang sedang mengerjakan tetap bisa selesai dan seluruh nilai tetap tersimpan |

Tryout yang sudah diterbitkan tetap tidak dapat dimulai sebelum tanggal mulai atau setelah tanggal selesai.

### 3.4 Mengelola subtest

1. Buka detail tryout lalu pilih tab **Subtest**.
2. Pilih **Buat subtest pertama** (jika kosong) atau **Tambah subtest**.
3. Isi nama subtest, deskripsi singkat, durasi dalam menit (lebih dari nol), dan urutan soal (**Soal berurutan** atau **Soal acak**).
4. Simpan subtest.
5. Untuk mengubah urutan subtest, seret pegangan urut di sisi kiri baris subtest.
6. Untuk mengubah nama, deskripsi, durasi, atau urutan soal, buka menu aksi pada baris subtest lalu pilih **Edit subtest**.
7. Untuk menghapus subtest, buka menu aksi lalu pilih **Hapus subtest**. Menghapus subtest tetap menyimpan soalnya di **Bank soal**, tetapi menghapus jawaban dan nilai siswa untuk subtest tersebut.

### 3.5 Tab Kode akses (belum aktif di sisi siswa)

Tab **Kode akses** memungkinkan admin membuat, menyalin pratinjau, melihat jumlah penggunaan, serta mengaktifkan atau menonaktifkan kode akses (dengan opsi label, batas penggunaan, dan tanggal kedaluwarsa).

Perlu diperhatikan bahwa kode akses belum berfungsi di sisi peserta. Halaman admin menampilkan pemberitahuan bahwa peserta tetap bisa memulai tryout tanpa kode, dan kode yang dibuat belum diperiksa oleh sistem saat tryout dimulai.

### 3.6 Pemeriksaan sebelum diterbitkan

- Judul, kategori, deskripsi, dan periode sudah benar.
- Setiap subtest memiliki nama, durasi, dan urutan soal yang sesuai.
- Urutan subtest sudah benar.
- Setiap subtest memiliki minimal satu soal.
- Semua soal memiliki jawaban benar dan pembahasan.
- Untuk UTBK, tabel skor sudah diperiksa dari nol jawaban benar sampai semua jawaban benar.
- Tryout sudah dicoba menggunakan akun peserta uji.
- Setelah semuanya sesuai, pilih **Terbitkan tryout** di bagian atas halaman detail tryout, atau ubah status menjadi **Terbit** di tab **Pengaturan** lalu pilih **Simpan perubahan**.

Sistem memblokir penerbitan tryout yang belum memiliki subtest atau masih memiliki subtest tanpa soal, lalu menampilkan dialog yang menyebutkan subtest yang masih kosong beserta tombol **Buka tab subtest**.

Sistem juga memeriksa soal saat Anda menerbitkan tryout. Jika ada soal tanpa pembahasan, pilihan jawaban yang sama, atau gambar yang gagal dimuat, dialog menampilkan daftar soalnya. Klik soal untuk memperbaikinya. Setelah soal ditutup, sistem memeriksa ulang dan menampilkan soal yang tersisa. Pilih **Terbitkan tetap** untuk menerbitkan tanpa memperbaiki semuanya.

### 3.7 Memantau tryout yang sedang berjalan

Tab **Langsung** menampilkan peserta yang sedang mengerjakan, sedang istirahat, belum mengirim jawaban baru selama 5 menit, dan selesai dalam 24 jam terakhir. Data diperbarui otomatis setiap sekitar 10 detik. Siswa yang hanya membaca soal juga terhitung belum mengirim jawaban baru, jadi jangan langsung menganggapnya bermasalah. Gunakan kolom pencarian untuk menemukan peserta berdasarkan nama atau email. Tab ini hanya untuk melihat dan tidak mengubah pengerjaan peserta.

## 4. Menambah dan mengelola soal

### 4.1 Membuat soal dari Bank soal

1. Buka menu **Bank soal**.
2. Pilih **Tambah soal**.
3. Isi pertanyaan pada bagian konten soal.
4. Pilih tipe soal: **Pilihan ganda**, **PG kompleks**, atau **Esai**.
5. Isi pilihan jawaban atau kunci jawaban.
6. Isi pembahasan (dapat berupa teks, gambar, atau keduanya).
7. Tambahkan tag agar soal mudah dicari.
8. Pilih **Lihat sebagai siswa** untuk memeriksa tampilan soal dan pembahasan di ponsel atau desktop. Soal tidak perlu disimpan dulu.
9. Pilih **Simpan soal**.

Untuk menulis rumus, klik ikon **Rumus matematika** pada toolbar editor, lalu ketik LaTeX atau pilih contoh yang tersedia, isi atau hapus setiap kotak □, dan tekan **Tab** untuk pindah ke kotak berikutnya. Pilih **Baris sendiri** untuk rumus yang panjang. Klik rumus di editor untuk mengubahnya.

Jika isi soal mirip dengan soal yang sudah ada, form menampilkan **Cek dulu, ada soal yang mirip**. Periksa soal tersebut agar tidak membuat soal ganda.

Soal yang dibuat langsung dari **Bank soal** belum otomatis masuk ke subtest.

### 4.2 Membuat dan menyunting soal dari dalam subtest

1. Buka tryout dan pilih tab **Subtest**.
2. Buka subtest tujuan.
3. Pilih **Buat soal** untuk membuka dialog pembuatan soal langsung tanpa meninggalkan halaman subtest.
4. Isi soal, jawaban, dan pembahasan, lalu pilih **Simpan soal**.
5. Untuk menyunting soal yang sudah terpasang, klik judul soal untuk membuka dialog edit soal (dengan navigasi antarsoal di dalam subtest) atau buka halaman detail soal melalui **Edit soal**.

Tersedia juga tombol **Salin soal** dan **Tempel soal** di dalam form soal untuk menyalin isi pertanyaan, tipe, pilihan, dan pembahasan ke soal lain.

### 4.3 Memasang, mengurutkan, dan melepas soal di subtest

1. Buka subtest tujuan pada tab **Soal**.
2. Pilih **Tambah soal** untuk membuka pencari soal dari **Bank soal**, cari soal yang diinginkan, lalu pasangkan ke subtest.
3. Gunakan pilihan urutan di atas daftar (**Soal berurutan** atau **Soal acak**) untuk menentukan bagaimana siswa melihat urutan soal.
4. Saat memakai mode **Soal berurutan**, seret pegangan urut untuk mengatur urutan tampil soal.
5. Untuk melepas satu soal atau beberapa soal sekaligus (pilihan massal), gunakan aksi hapus dari subtest. Soal yang dilepas tetap tersimpan di **Bank soal**.

Jika tryout sudah berstatus **Terbit**, dialog tambah soal, lepas soal, dan edit soal menampilkan catatan bahwa skor peserta yang sudah mengerjakan akan dihitung ulang.

Satu soal tidak dapat dimasukkan dua kali ke subtest yang sama, tetapi boleh digunakan pada subtest lain.

### 4.4 Aturan setiap tipe soal

- **Pilihan ganda**: memiliki 2 sampai 7 pilihan dengan tepat satu jawaban benar.
- **PG kompleks**: memiliki 2 sampai 7 pernyataan dengan minimal satu pernyataan benar. Jawaban peserta benar jika semua pernyataan benar dipilih dan tidak ada pernyataan salah yang ikut dipilih.
- **Esai**: tidak memakai daftar pilihan. Jawaban peserta dibatasi maksimal 15 karakter, tidak membedakan huruf besar dan kecil, serta mengabaikan spasi di awal dan akhir jawaban. Perbedaan ejaan atau tanda baca dapat membuat jawaban dianggap salah.

## 5. Mengatur skor

Cara perhitungan skor berbeda antara kategori **UTBK** dan **TKA (SD, SMP, SMA)**.

### 5.1 Skoring UTBK (skala 0-1000)

1. Buka tryout UTBK, pilih tab **Subtest**, lalu buka subtest tujuan.
2. Pilih tab **Skoring**.
3. Isi skor untuk setiap jumlah jawaban benar, atau pilih **Tempel skor** lalu tempel daftar skor mulai dari 1 jawaban benar (dipisah baris, spasi, atau koma; sisanya memakai rumus linear).
4. Pilih **Simpan skoring**.

Jika tabel skor dikosongkan (atau Anda memilih **Kembalikan ke linear**), sistem membagi jumlah jawaban benar dengan jumlah soal lalu mengubahnya ke skala 0 sampai 1000.

Contoh untuk subtest UTBK dengan 5 soal:

| Jawaban benar | Skor otomatis |
| ------------: | ------------: |
|             0 |             0 |
|             1 |           200 |
|             2 |           400 |
|             3 |           600 |
|             4 |           800 |
|             5 |          1000 |

### 5.2 Skoring TKA untuk SD, SMP, dan SMA (skala 0-100)

- Skor setiap mapel TKA dihitung otomatis pada skala 0 sampai 100 dengan pembulatan dua angka di belakang koma berdasarkan rasio jawaban benar dibagi jumlah soal pada mapel tersebut.
- Tabel `scoring_map` tidak dipakai untuk kategori TKA.
- Nilai akhir tryout TKA adalah rata-rata dari seluruh mapel yang memiliki soal (skala maksimum 100).
- Halaman hasil peserta TKA menampilkan skor mapel beserta jumlah jawaban benar.

### 5.3 Aturan umum skor

- Skor pada tabel UTBK harus berupa angka, tidak boleh negatif, dan tidak boleh turun ketika jumlah jawaban benar bertambah.
- Subtest atau mapel tanpa soal tidak dihitung dalam rata-rata nilai akhir.
- Subtest yang belum dikerjakan saat waktu habis bernilai nol.

## 6. Mengganti tipe soal yang sudah tersimpan

Form **Edit soal** mendukung penggantian tipe soal (misalnya dari **Pilihan ganda** ke **PG kompleks** atau **Esai**).

1. Periksa apakah soal sudah pernah dikerjakan peserta.
2. Jika belum dikerjakan, buka **Edit soal**, ubah tipe soal, perbarui pilihan atau kunci jawaban, lalu pilih **Simpan perubahan**.
3. Jika soal sudah pernah dikerjakan peserta, hindari mengubah tipe soal karena jawaban lama peserta dapat menjadi tidak cocok dengan tipe baru. Buat soal baru bila perubahan bersifat struktural.
4. Perubahan pada kunci jawaban atau status benar/salah pilihan otomatis menghitung ulang seluruh percobaan berstatus **Selesai**.

## 7. Mengunggah dan memakai ulang gambar soal

Editor soal TipTap menyediakan tiga cara untuk menyisipkan gambar:

1. **Unggah langsung dari perangkat**: klik ikon gambar pada toolbar editor lalu pilih **Unggah gambar**, atau langsung tempel (paste) maupun seret dan lepas (drag-and-drop) file gambar ke dalam editor. Sebelum diunggah, browser mengompresi gambar secara otomatis ke format WebP (format GIF dan SVG dilewati; file asli dipakai bila browser tidak mendukung kompresi atau ukuran hasil kompresi tidak lebih kecil). Setelah itu, browser meminta URL unggah bertanda tangan (presigned PUT) ke object storage S3 melalui prosedur oRPC `admin.tryout.questions.createImageUpload`, lalu mengunggah gambar langsung ke S3. Tidak ada rute HTTP `/upload` terpisah.
2. **Tempel alamat gambar (URL)**: masukkan URL gambar (`https://...`) pada popover gambar lalu simpan.
3. **Galeri Bank soal**: klik tombol **Pilih gambar dari bank soal** pada toolbar editor, cari berdasarkan potongan isi soal atau URL, lalu klik gambar untuk memakainya ulang tanpa membuat salinan file baru.

Aturan unggah gambar:

- Fitur unggah gambar langsung dikendalikan oleh flag `FEATURE_FLAGS.directImageUpload` di `packages/contract/src/common/feature-flags.ts` (saat ini aktif/`true`).
- Ukuran file input maksimal 20 MB dan bertipe gambar (`image/*`); setelah dikompresi otomatis di browser, ukuran file yang diunggah tidak boleh melebihi 5 MB.
- Hanya akun **Admin** dan **Superadmin** yang dapat membuat URL unggah gambar.
- Pastikan gambar tampil jelas di halaman siswa sebelum tryout diterbitkan.

## 8. Menghitung ulang hasil peserta

Skor dihitung otomatis saat peserta menyelesaikan tryout atau saat waktu habis (termasuk sapuan berkala `Bun.cron` setiap 5 menit di server).

Sistem juga menjalankan penghitungan ulang otomatis setiap kali admin mengubah:

- Kunci jawaban esai atau status benar/salah pada pilihan jawaban.
- Daftar soal di dalam subtest.
- Tabel skoring subtest UTBK.

Perilaku penghitungan ulang:

- Seluruh percobaan yang sudah berstatus **Selesai** (termasuk percobaan ulang latihan dan percobaan yang dicabut) otomatis dihitung ulang.
- Percobaan yang masih berstatus **Berlangsung** tidak disentuh hingga peserta menyelesaikannya atau waktunya habis.
- Setelah mengubah tryout yang sudah diikuti peserta, periksa tab **Percobaan** untuk memastikan nilai subtest, nilai akhir, dan peringkat resmi sesuai.

## 9. Menghapus dan mengarsipkan konten

Aturan penghapusan berbeda sesuai jenis konten:

- **Tryout yang sudah memiliki percobaan**: tidak dapat dihapus. Saat admin memilih **Hapus tryout**, dialog menjelaskan jumlah percobaan yang sudah ada dan menawarkan tombol **Arsipkan tryout**. Tryout yang diarsipkan disembunyikan dari peserta, siswa yang sedang mengerjakan tetap bisa menyelesaikan ujian, seluruh nilai tetap tersimpan, dan tryout dapat diterbitkan lagi jika diperlukan.
- **Tryout tanpa percobaan**: dapat dihapus permanen melalui tombol **Hapus tryout** di dialog konfirmasi.
- **Subtest**: memilih **Hapus subtest** menghapus subtest beserta jawaban dan nilai siswa untuk subtest tersebut. Soal di dalamnya tetap tersimpan di **Bank soal**.
- **Soal di dalam subtest**: melepas satu soal atau banyak soal sekaligus dari subtest tidak menghapus soal dari **Bank soal**.

## 10. Memantau percobaan, melihat jawaban, dan mengunduh hasil

### 10.1 Memantau percobaan dan melihat jawaban peserta

1. Buka menu **Tryout**, pilih tryout, lalu buka tab **Percobaan**.
2. Gunakan kolom pencarian (nama atau email) dan filter **Status** (**Selesai**, **Berlangsung**, atau **Belum mulai**).
3. Klik **Lihat jawaban** pada baris peserta untuk membuka dialog jawaban per subtest. Dialog menampilkan pilihan subtest beserta jumlah jawaban benar, lalu seluruh soal dan jawaban peserta.
4. Khusus Superadmin, mengklik nama peserta membuka dialog detail pengguna langsung tanpa meninggalkan halaman percobaan.
5. Gunakan navigasi halaman di bagian bawah tabel untuk melihat peserta lain.

Tanda minus (`-`) menandakan nilai, peringkat, atau waktu selesai belum tersedia, bukan bernilai nol.

### 10.2 Mengunduh hasil tryout

1. Pada tab **Percobaan**, pilih tombol **Ekspor hasil**.
2. Pilih format **Excel (.xlsx)** atau **CSV (.csv)**.

Berkas hasil ekspor memuat kolom berikut secara berurutan (tanpa tanggal pendaftaran pengguna):

- `Peringkat`
- `Nama`
- `Email`
- `Universitas Tujuan`
- `Program Studi Tujuan`
- `Percobaan`
- `Status`
- `Mulai`
- `Selesai`
- `Skor Total`
- Dua kolom untuk setiap subtest sesuai urutan: `<Nama Subtest>` (skor) dan `<Nama Subtest> (Benar)` (format `benar/jumlah soal`).

Hasil tryout mencakup seluruh percobaan (termasuk latihan ulang). Peringkat resmi hanya diberikan pada percobaan pertama yang selesai dan tidak dicabut; nilai sama mendapat peringkat sama.

Hasil tryout berisi data pribadi peserta. Simpan hanya di tempat kerja yang disetujui, jangan kirim ke grup umum, dan hapus salinan yang sudah tidak diperlukan.

## 11. Mengelola Kelas dan Passing grade

### 11.1 Menu Kelas

Menu **Kelas** digunakan untuk mengelola mata pelajaran dan materi belajar berdasarkan jenjang (SD, SMP, SMA, dan UTBK):

1. Gunakan filter kategori dan pencarian untuk menemukan kelas.
2. Pilih **Tambah kelas** untuk membuat mata pelajaran baru, atau gunakan menu aksi pada baris kelas untuk **Edit kelas** atau **Hapus kelas**.
3. Pilih **Ubah urutan** (tersedia saat filter kosong dan ada lebih dari satu kelas), lalu seret pegangan urut untuk mengatur urutan kelas. Pilih **Selesai** setelah urutan tersimpan.
4. Klik nama kelas untuk membuka halaman detail konten.
5. Pilih **Tambah konten** untuk membuat materi baru, lalu klik judul materi atau lencana **Video**, **Catatan**, atau **Latihan soal** untuk mengisinya.
   - **Video**: masukkan URL video YouTube (`https://www.youtube.com/watch?v=...` atau `https://youtu.be/...`) untuk menampilkan pratinjau pemutar.
   - **Catatan**: susun catatan materi menggunakan editor teks.
   - **Latihan soal**: kelola daftar soal latihan dari **Bank soal** melalui tombol **Tambah soal**.
6. Urutkan konten di dalam kelas dengan menyeret pegangan urut (saat kotak pencarian kosong), atau ubah judul dan hapus konten dari menu aksi baris.

### 11.2 Menu Passing grade

Menu **Passing grade** digunakan untuk mengelola data universitas, program studi, logo, dan passing grade tahunan (data ini juga tampil pada pemilih target PTN dan filter peringkat siswa):

1. Cari universitas atau saring berdasarkan status (**Aktif** / **Nonaktif**).
2. Tambahkan universitas baru atau buka detail universitas untuk mengubah informasi (nama, lokasi, URL logo, deskripsi, website, peringkat, dan status aktif). URL logo harus mengarah langsung ke file gambar; pratinjau logo ditampilkan langsung di form.
3. Di dalam detail universitas, kelola daftar program studi:
   - Tautkan program studi yang sudah ada atau buat program studi baru.
   - Klik nama program studi atau pilih **Edit program studi** untuk mengubah skor rata-rata, biaya kuliah, kapasitas, akreditasi, dan status aktif.
   - Pilih **Kelola data tahunan** untuk menambah, mengubah, atau menghapus data per tahun (`Rata-rata nilai`, `Passing grade`, `Peminat`, dan `Diterima`).
   - Pilih **Lepas dari universitas** untuk menghapus tautan program studi dan data tahunannya dari universitas tersebut tanpa menghapusnya dari daftar utama.
   - Pilih **Hapus dari semua universitas** hanya bila program studi benar-benar harus dihapus secara permanen dari seluruh universitas.
4. Menghapus universitas akan menghapus seluruh program studi tertaut dan data passing grade tahunannya secara permanen.

## 12. Mengelola pengguna (khusus Superadmin)

Menu **Pengguna** hanya dapat dibuka oleh akun Superadmin:

1. Buka menu **Pengguna**.
2. Tabel menampilkan kolom **Nama** (beserta email dan badge **Premium** jika ada), **Role**, **Kredit**, dan **Terdaftar**. Arahkan kursor ke tanggal pada kolom **Terdaftar** untuk melihat jam lengkap.
3. Gunakan pencarian nama/email dan pengurutan daftar untuk menemukan pengguna.
4. Klik nama pengguna untuk membuka halaman atau dialog detail pengguna yang memuat **Role**, **Email**, **Kredit tryout**, **Premium**, **Terdaftar**, dan **Diperbarui**.
5. Dari menu aksi baris pengguna, Superadmin dapat memilih **Ubah role**, **Tambah kredit**, atau **Beri premium**.

## 13. Alur ujian peserta, latihan ulang, dan fitur siswa

Memahami alur di sisi peserta membantu admin menangani pertanyaan siswa:

- **Sinkronisasi waktu server**: API mengirim header `X-Server-Time` pada setiap respons sehingga batas waktu ujian di browser tetap akurat meski jam perangkat siswa tidak sesuai.
- **Pratinjau subtest**: sebelum memulai tryout, peserta melihat daftar subtest/mapel beserta jumlah soal dan durasi. Untuk UTBK, peserta juga dapat mengatur target PTN sebelum mulai.
- **Timer dan jeda antar subtest**: setiap subtest memiliki timer sendiri. Saat waktu habis, peserta masuk ke layar jeda 60 detik sebelum subtest berikutnya dimulai.
- **Pengumpulan lebih awal**: pada soal terakhir subtest non-akhir, peserta dapat menekan tombol selesai dan meninjau dialog konfirmasi jumlah soal yang belum dijawab atau ditandai ragu-ragu.
- **Halaman hasil, tren skor, dan bank soal salah**: halaman hasil menampilkan ringkasan skor dan peringkat serta pembahasan per subtest/mapel. Siswa juga memiliki tampilan tren/progres skor serta halaman `/tryout/soal-salah` yang mengumpulkan soal yang pernah dijawab salah untuk dipelajari ulang.
- **Pengerjaan ulang (retake)**: setelah menyelesaikan percobaan resmi pertama (`attemptNumber = 1`), peserta dapat mengerjakan ulang selama periode tryout masih terbuka. Percobaan ke-2 dan seterusnya berstatus latihan dan tidak mengubah skor resmi maupun peringkat.
- **Kunci papan peringkat**: server menahan data peringkat suatu tryout hingga peserta menyelesaikan percobaan resmi pertama. Setelah percobaan pertama selesai, peringkat tetap terbuka walau peserta sedang mengerjakan percobaan ulang.
- **Akses kelas dan materi**: karena `FEATURE_FLAGS.premiumContentGate` bernilai `false`, semua pengguna yang sudah login dapat membuka seluruh kelas, video, catatan, dan latihan soal tanpa batasan status premium.

## 14. Mengatasi masalah umum

### Tryout terlihat tetapi tidak dapat dimulai

1. Pastikan status tryout adalah **Terbit**.
2. Pastikan waktu saat ini berada di dalam rentang **Periode tryout**.
3. Pastikan tryout memiliki minimal satu subtest yang berisi soal.

### Tryout tidak dapat diterbitkan

Periksa dialog yang muncul saat menekan **Terbitkan tryout**. Tambahkan minimal satu subtest atau isi soal pada subtest yang disebutkan masih kosong.

### Tryout tidak dapat dihapus

Tryout yang sudah memiliki percobaan peserta sengaja tidak dapat dihapus. Pilih **Arsipkan tryout** pada dialog yang muncul agar nilai peserta tetap tersimpan.

### Soal atau skor tidak dapat disimpan

- Untuk soal, pastikan pilihan ganda memiliki tepat satu jawaban benar, PG kompleks minimal satu jawaban benar, dan esai tidak memiliki daftar pilihan.
- Untuk skoring UTBK, pastikan semua nilai berupa angka, tidak negatif, dan tidak turun saat jumlah jawaban benar bertambah.

### Gambar gagal diunggah

Pastikan file bertipe gambar (`image/*`), ukuran input tidak melebihi 20 MB, ukuran setelah kompresi otomatis tidak melebihi 5 MB (gunakan gambar beresolusi lebih kecil jika masih melebihi batas), flag `FEATURE_FLAGS.directImageUpload` aktif di `packages/contract/src/common/feature-flags.ts`, dan Anda login sebagai **Admin** atau **Superadmin**. Jika error tetap muncul, periksa koneksi ke object storage S3 atau laporkan ke tim teknis agar dicek melalui Grafana dan Tempo.

### Hasil kosong atau peringkat tidak muncul

Pastikan peserta sudah menyelesaikan percobaan resmi pertama (`Percobaan 1`). Peringkat hanya diberikan pada percobaan pertama yang berstatus **Selesai**, tidak dicabut, dan memiliki nilai.

### Perubahan tidak terlihat

Pastikan indikator penyimpanan atau pesan berhasil sudah selesai, lalu muat ulang halaman. Jika perubahan tetap tidak terlihat, catat langkah yang dilakukan dan hubungi tim teknis.

## 15. Informasi yang perlu disiapkan saat meminta bantuan

Sertakan informasi berikut agar masalah lebih cepat ditelusuri di Grafana, Loki, dan Tempo:

- Nama menu atau halaman dan tautan URL.
- Nama atau ID tryout, subtest, soal, atau email peserta yang terkait.
- Waktu kejadian beserta zona waktu.
- Langkah yang dilakukan sebelum masalah muncul.
- Hasil yang diharapkan dan hasil yang terlihat.
- Pesan kesalahan atau tangkapan layar jika ada.

Error browser juga dikirim otomatis ke endpoint `/client-errors` dan error server 5xx dikirim ke webhook Discord tim teknis bila dikonfigurasi. Jangan menyertakan password, kode rahasia, atau data pribadi yang tidak diperlukan.

---

_Terakhir diperbarui: 27 Desember 2026 (diselaraskan dengan branch `main` commit `59a29dd2`)._
