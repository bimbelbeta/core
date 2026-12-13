# Panduan Operasional Admin Bimbel Beta

Panduan ini ditujukan untuk admin Bimbel Beta yang menjalankan kegiatan sehari-hari melalui halaman admin. Anda tidak perlu memahami pemrograman untuk mengikuti panduan ini.

Panduan ini menjelaskan cara membuat tryout, mengatur soal dan skor, memantau peserta, serta menangani pekerjaan yang masih membutuhkan bantuan tim teknis.

## 1. Sebelum mulai

Buka halaman admin di alamat /admin, lalu masuk menggunakan akun Anda sendiri.

| Jenis akun     | Menu yang dapat dibuka                                         |
| -------------- | -------------------------------------------------------------- |
| Admin          | Dashboard, Tryout, Bank soal, Kelas, dan Passing grade         |
| Superadmin     | Semua menu admin, ditambah Pengguna, Produk, dan Kode referral |
| Pengguna biasa | Tidak dapat membuka halaman admin                              |

Jangan membagikan password, sesi login, atau kode rahasia kepada orang lain.

### Pekerjaan yang dapat dilakukan melalui halaman admin

| Pekerjaan                            | Dapat dilakukan sendiri? | Tindakan                                  |
| ------------------------------------ | ------------------------ | ----------------------------------------- |
| Membuat dan mengatur tryout          | Ya                       | Gunakan menu **Tryout**                   |
| Menambah subtest dan soal            | Ya                       | Gunakan tab **Subtest**                   |
| Mengatur skor subtest                | Ya                       | Gunakan tab **Skoring**                   |
| Mengganti tipe soal lama             | Belum                    | Buat soal baru atau hubungi tim teknis    |
| Memakai ulang gambar soal lama       | Belum                    | Hubungi tim teknis                        |
| Menghitung ulang hasil lama          | Belum                    | Hentikan perubahan dan hubungi tim teknis |
| Mengunduh hasil tryout               | Belum                    | Minta bantuan tim teknis                  |
| Melihat tanggal pendaftaran pengguna | Ya, khusus superadmin    | Buka detail pengguna                      |

Jika sebuah tombol tidak tersedia, jangan mencoba mengubah data memakai alat khusus di luar halaman admin. Hubungi tim teknis.

## 2. Cara bekerja dengan aman

1. Buat tryout dalam status **Draf**.
2. Lengkapi subtest, soal, kunci jawaban, waktu, dan skor.
3. Uji tryout menggunakan akun peserta uji.
4. Terbitkan tryout hanya setelah semua bagian diperiksa.
5. Setelah peserta mulai mengerjakan, jangan mengubah soal, kunci jawaban, susunan subtest, atau tabel skor.
6. Setelah menyimpan perubahan, tunggu pesan berhasil lalu muat ulang halaman untuk memastikan perubahan tersimpan.

Jangan menghapus tryout atau subtest yang sudah pernah dikerjakan peserta. Penghapusan dapat menghilangkan jawaban dan hasil peserta secara permanen.

## 3. Membuat tryout

### 3.1 Mengisi informasi dasar

1. Buka menu **Tryout**.
2. Pilih **Tambah tryout**.
3. Isi bagian berikut:
   - **Judul**: nama tryout yang akan dilihat peserta.
   - **Deskripsi**: penjelasan singkat tentang tryout.
   - **Kategori**: pilih SD, SMP, SMA, atau UTBK.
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
- [ ] Tabel skor sudah diperiksa dari nol jawaban benar sampai semua jawaban benar.
- [ ] Kode akses sudah diuji jika akan digunakan.
- [ ] Tryout sudah dicoba menggunakan akun peserta uji.
- [ ] Setelah semuanya benar, ubah status menjadi **Terbit** lalu pilih **Simpan**.

## 4. Menambah soal

### 4.1 Membuat soal dari Bank soal

1. Buka menu **Bank soal**.
2. Pilih **Tambah soal**.
3. Isi pertanyaan pada bagian **Konten soal**.
4. Pilih tipe jawaban:
   - **Pilihan ganda**.
   - **PG kompleks**.
   - **Esai**.
5. Isi pilihan jawaban atau kunci jawaban.
6. Isi pembahasan.
7. Tambahkan tag agar soal mudah ditemukan.
8. Pilih **Simpan soal**.

Soal yang dibuat dari Bank soal belum otomatis masuk ke subtest.

### 4.2 Membuat soal dari dalam subtest

1. Buka tryout dan pilih tab **Subtest**.
2. Buka subtest tujuan.
3. Pilih **Buat soal**.
4. Isi soal, jawaban, dan pembahasan.
5. Simpan soal.
6. Pastikan soal muncul di dalam subtest.

Jika soal sudah tersimpan tetapi belum muncul, cari soal tersebut di Bank soal lalu tambahkan ke subtest. Jangan langsung membuat salinan baru karena dapat menimbulkan soal ganda.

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
- Tandai setiap pernyataan sebagai benar atau salah.
- Jawaban peserta dianggap benar jika semua pilihan yang seharusnya benar dipilih dan pilihan yang salah tidak dipilih.

#### Esai

- Tidak memakai daftar pilihan.
- Kunci jawaban paling banyak 15 karakter.
- Sistem tidak membedakan huruf besar dan kecil.
- Perbedaan ejaan atau tanda baca dapat menyebabkan jawaban dianggap salah.

## 5. Mengatur skor

Skor diatur untuk setiap subtest.

1. Buka tryout dan pilih tab **Subtest**.
2. Buka subtest yang ingin diatur.
3. Pilih tab **Skoring**.
4. Isi skor untuk setiap jumlah jawaban benar.
5. Pilih **Simpan skoring**.

Anda dapat memakai **Tempel skor** untuk memasukkan banyak nilai sekaligus. Masukkan nilai mulai dari satu jawaban benar.

### Jika nilai skor dikosongkan

Sistem akan membagi jumlah jawaban benar dengan jumlah seluruh soal, lalu mengubahnya ke skala 0 sampai 1000.

Contoh untuk subtest dengan 5 soal:

| Jawaban benar | Skor otomatis |
| ------------: | ------------: |
|             0 |             0 |
|             1 |           200 |
|             2 |           400 |
|             3 |           600 |
|             4 |           800 |
|             5 |          1000 |

### Aturan skor

- Skor harus berupa angka.
- Skor tidak boleh kurang dari nol.
- Skor tidak boleh turun ketika jumlah jawaban benar bertambah.
- Subtest tanpa soal tidak ikut dihitung.
- Nilai akhir tryout adalah rata-rata dari subtest yang memiliki soal.
- Pilih **Kembalikan ke linear** jika ingin memakai perhitungan otomatis untuk seluruh nilai.

Kategori SD, SMP, SMA, dan UTBK saat ini memakai cara pengaturan skor yang sama. Jika ada tabel nilai khusus, masukkan tabel tersebut pada setiap subtest.

## 6. Mengganti tipe soal yang sudah tersimpan

Saat ini tipe soal hanya dapat dipilih ketika membuat soal. Halaman **Edit soal** belum menyediakan pilihan untuk mengganti tipe.

Cara yang paling aman:

1. Buat soal baru dengan tipe yang benar.
2. Salin isi pertanyaan dan pembahasan.
3. Isi kembali pilihan atau kunci jawaban.
4. Pasang soal baru pada subtest yang belum dikerjakan peserta.
5. Lepaskan soal lama hanya setelah soal baru diperiksa.

Jangan mengganti tipe soal yang sudah dijawab peserta. Perubahan tersebut dapat membuat jawaban dan hasil lama tidak sesuai dengan soal yang pernah dikerjakan.

Jika perubahan harus dilakukan pada soal lama, hubungi tim teknis dan sertakan:

- Nama tryout dan subtest.
- Judul atau potongan isi soal.
- Tipe soal sekarang dan tipe yang diinginkan.
- Pilihan jawaban atau kunci jawaban baru.
- Keterangan apakah soal sudah pernah dikerjakan peserta.

## 7. Memakai ulang gambar dari Bank soal

Sistem dapat memakai kembali gambar yang sudah pernah digunakan, tetapi halaman admin belum memiliki galeri gambar.

Jika ingin memakai gambar lama:

1. Cari soal lama yang memakai gambar tersebut.
2. Catat nama tryout, subtest, atau potongan isi soalnya.
3. Beri tahu tim teknis gambar mana yang ingin digunakan kembali.
4. Setelah dibantu, periksa tampilan gambar pada soal baru sebelum menerbitkan tryout.

Menggunakan kembali gambar lama tidak membuat salinan file baru.

Untuk gambar baru, gunakan file gambar berukuran paling besar 5 MB. Tombol unggah gambar pada editor belum tersedia, sehingga pengunggahan masih membutuhkan bantuan tim teknis.

Jangan mengunggah gambar melalui alat lain atau menempelkan alamat gambar yang tidak dikenal. Pastikan Anda memiliki izin untuk memakai gambar tersebut.

## 8. Menghitung ulang hasil peserta

Skor dihitung ketika peserta menyelesaikan tryout atau ketika waktu pengerjaan habis.

Saat ini halaman admin belum memiliki tombol untuk menghitung ulang hasil yang sudah tersimpan. Mengubah kunci jawaban atau tabel skor tidak otomatis memperbaiki hasil peserta yang sudah selesai.

Jika ditemukan kesalahan setelah peserta selesai:

1. Jangan mengubah skor peserta satu per satu.
2. Ubah tryout menjadi **Arsip** jika kesalahan masih dapat memengaruhi peserta berikutnya.
3. Catat nama tryout, subtest, soal, waktu kejadian, dan kesalahan yang ditemukan.
4. Simpan bukti tabel skor atau kunci jawaban lama dan yang seharusnya.
5. Hubungi tim teknis untuk meminta penghitungan ulang.
6. Setelah selesai, periksa beberapa contoh peserta, nilai setiap subtest, nilai akhir, dan peringkat.

Mengunduh hasil tidak akan memperbaiki skor yang salah.

## 9. Mengunduh hasil tryout

Tab **Percobaan** belum memiliki tombol untuk mengunduh hasil. Minta bantuan tim teknis jika hasil perlu dibuat menjadi berkas kerja.

Saat mengajukan permintaan, sertakan:

- Nama tryout.
- Apakah hanya percobaan pertama atau juga percobaan ulang yang dibutuhkan.
- Bentuk berkas yang diinginkan, misalnya CSV atau Excel.
- Tujuan penggunaan dan siapa yang boleh menerima berkas.

Hasil dapat memuat:

- Nama dan email peserta.
- Target universitas dan program studi.
- Waktu mulai dan selesai.
- Status pengerjaan.
- Nilai akhir.
- Nilai dan jumlah jawaban benar pada setiap subtest.

Secara bawaan, hasil hanya mengambil percobaan pertama. Percobaan ulang dapat diminta, tetapi tidak mendapat peringkat resmi. Peserta dengan nilai sama mendapat peringkat yang sama.

Tanggal pendaftaran peserta tidak termasuk dalam hasil unduhan.

Hasil tryout berisi data pribadi. Simpan hanya di tempat kerja yang disetujui, jangan kirim ke grup umum, dan hapus salinan yang sudah tidak dibutuhkan.

## 10. Melihat tanggal pendaftaran pengguna

Menu **Pengguna** hanya tersedia untuk superadmin.

1. Buka menu **Pengguna**.
2. Daftar akan menampilkan pengguna yang paling baru mendaftar terlebih dahulu.
3. Pilih nama pengguna.
4. Lihat bagian **Dibuat** untuk mengetahui waktu pendaftaran.
5. Bagian **Diupdate** menunjukkan waktu perubahan data terakhir.

Kolom **Diperbarui** pada daftar bukan tanggal pendaftaran. Jika membutuhkan daftar dari pengguna paling lama, minta bantuan tim teknis karena pilihan urutan tersebut belum tersedia di halaman admin.

## 11. Akses kelas dan materi

Semua pengguna yang sudah login dapat membuka seluruh kelas dan materi, termasuk video, catatan, dan latihan. Akses materi tidak bergantung pada status premium.

Status premium masih dapat dipakai untuk fitur lain, termasuk akses tryout. Jangan menghapus status premium pengguna hanya karena materi kelas sudah terbuka.

Jika pengguna yang sudah login masih melihat tanda terkunci:

1. Minta pengguna memuat ulang halaman.
2. Jika masih terkunci, minta pengguna keluar lalu masuk kembali.
3. Catat nama kelas, nama materi, alamat halaman, dan waktu kejadian.
4. Hubungi tim teknis jika masalah tetap terjadi.

## 12. Memantau percobaan peserta

1. Buka tryout.
2. Pilih tab **Percobaan**.
3. Periksa nama peserta, status, nilai akhir, nilai setiap subtest, waktu mulai, dan waktu selesai.
4. Gunakan tombol halaman berikutnya atau sebelumnya untuk melihat peserta lain.

| Status          | Artinya                                                   |
| --------------- | --------------------------------------------------------- |
| **Belum Mulai** | Percobaan sudah tercatat tetapi belum dimulai             |
| **Berlangsung** | Peserta masih mengerjakan atau belum menyelesaikan tryout |
| **Selesai**     | Peserta sudah menyelesaikan tryout                        |

Tanda minus berarti nilai atau waktu selesai belum tersedia. Tanda tersebut bukan nilai nol.

## 13. Mengatasi masalah umum

### Tryout terlihat tetapi tidak dapat dimulai

Periksa hal berikut:

1. Status tryout harus **Terbit**.
2. Waktu pengerjaan harus berada dalam periode tryout.
3. Tryout harus memiliki minimal satu subtest.
4. Peserta harus memiliki akses yang sesuai, misalnya premium, bukti pembayaran, kredit tryout, atau kode akses.
5. Kode akses harus aktif, belum kedaluwarsa, dan belum habis digunakan.

### Soal tidak dapat disimpan

Periksa jumlah pilihan dan jawaban benar. Pilihan ganda harus memiliki tepat satu jawaban benar. Soal esai tidak boleh memiliki daftar pilihan.

### Skor tidak dapat disimpan

Pastikan semua nilai berupa angka, tidak negatif, dan tidak turun ketika jumlah jawaban benar bertambah.

### Soal baru tidak muncul di subtest

Cari soal tersebut di Bank soal. Jika sudah ada, gunakan **Tambah soal** untuk memasukkannya ke subtest. Jangan membuat soal baru sebelum memastikan soal lama benar-benar tidak tersimpan.

### Hasil kosong atau peringkat tidak muncul

Pastikan tryout sudah memiliki peserta. Peringkat hanya diberikan pada percobaan pertama yang sudah selesai dan memiliki nilai.

### Tanggal pendaftaran tidak terlihat

Buka detail pengguna dan lihat bagian **Dibuat**. Kolom **Diperbarui** pada daftar menunjukkan perubahan data terakhir.

### Perubahan tidak terlihat

Pastikan pesan berhasil sudah muncul, lalu muat ulang halaman. Jika perubahan tetap tidak terlihat, catat langkah yang dilakukan dan hubungi tim teknis.

## 14. Informasi yang perlu disiapkan saat meminta bantuan

Sertakan informasi berikut agar masalah lebih cepat diperiksa:

- Nama menu atau halaman.
- Nama tryout, subtest, soal, atau peserta yang terkait.
- Alamat halaman.
- Waktu kejadian beserta zona waktu.
- Langkah yang dilakukan sebelum masalah muncul.
- Hasil yang diharapkan dan hasil yang terlihat.
- Pesan kesalahan atau tangkapan layar jika ada.

Jangan menyertakan password, kode rahasia, atau data pribadi yang tidak diperlukan.
