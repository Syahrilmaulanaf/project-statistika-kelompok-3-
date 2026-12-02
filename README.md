# StatKit — Statistics Toolkit (Aplikasi Statistika & Probabilitas)

**StatKit** (*Statistics Toolkit*) adalah aplikasi berbasis web untuk memenuhi tugas proyek **Ujian Tengah Semester (UTS) Ganjil Tahun Akademik 2026/2027** pada mata kuliah **Statistika**, Program Studi Teknik Informatika, Fakultas Teknik, **Universitas Perjuangan Tasikmalaya (UNPER)**.

🌐 **Demo Aplikasi (Vercel):** <https://project-statistika-kelompok3.vercel.app>

---

## Identitas & Ketentuan Proyek UTS

* **Bentuk Ujian:** Project pembuatan aplikasi berbasis web (*take-home project*)
* **Waktu Pengerjaan:** 1–2 minggu (UTS Ganjil TA 2026/2027)
* **Sifat:** Kelompok (**Kelompok 3** — Teknik Informatika, Semester 3, Kelas A)
* **Dosen Pengampu:** Teuku Mufizar, M.Kom
* **Platform:** Web (*Responsive Web Application* untuk desktop & mobile tanpa instalasi)
* **Bahasa Pemrograman:** HTML5, CSS3, dan Vanilla JavaScript (ES6+)
* **Framework / Library:** Tailwind CSS, Phosphor Icons, dan grafik vektor murni (SVG)
* **Kelengkapan Pengumpulan:**
  * **Source Code:** Repositori GitHub (`muhammadnurfaaiz812-spec/project-statistika-kelompok3-kelasA-semester3` & `Syahrilmaulanaf/project-statistika-kelompok-3-`)
  * **Aplikasi Live:** Terpasang online melalui Vercel (<https://project-statistika-kelompok3.vercel.app>)
  * **Dokumentasi:** Berkas `README.md` ini beserta laporan dokumentasi proyek kelompok

---

## Fitur Utama Aplikasi

### 1. Modul Statistika Deskriptif (`statistika.html`)

Mengolah sekumpulan data numerik dan menampilkan seluruh hasil dalam tata letak terpadu yang responsif:

* **Mode Input Berdampingan (*Side-by-Side*):**
  * **Input Manual:** Mendukung pemisah spasi, baris baru, titik koma (`;`), maupun koma (`,`), serta otomatis mengenali desimal koma maupun titik.
  * **Upload File CSV:** Mendukung pemilihan berkas maupun *drag-and-drop*, otomatis mengabaikan baris *header* non-angka, serta menyediakan tombol unduh contoh berkas `.csv`.
* **14 Ukuran Statistik Otomatis:**
  1. Jumlah data ($n$)
  2. Total nilai ($\sum x$) dengan algoritma penjumlahan presisi kompensasi Neumaier
  3. Mean / rata-rata ($\bar{x}$)
  4. Median ($Me$)
  5. Modus ($Mo$) — mendukung data unimodal, bimodal/multimodal, serta deteksi kondisi tanpa modus
  6. Nilai minimum ($\min$)
  7. Nilai maksimum ($\max$)
  8. Range / jangkauan ($R = \max - \min$)
  9. Varians — mendukung opsi **Sampel ($s^2$, pembagi $n-1$)** maupun **Populasi ($\sigma^2$, pembagi $n$)**
  10. Standar deviasi ($s$ atau $\sigma$)
  11. Kuartil 1 ($Q_1$) — mendukung 3 metode (Interpolasi Linear, Median Dua Belahan, dan Letak $i(n+1)/4$)
  12. Kuartil 3 ($Q_3$)
  13. Interquartile Range ($IQR = Q_3 - Q_1$)
  14. Deteksi *Outlier* menggunakan aturan pagar Tukey ($Q_1 - 1,5 \times IQR$ dan $Q_3 + 1,5 \times IQR$)
* **Visualisasi Data Interaktif:**
  * **Histogram (SVG):** Pembagian kelas interval otomatis menggunakan aturan Sturges ($k = \lceil \log_2 n + 1 \rceil$).
  * **Boxplot (SVG):** Menampilkan batas minimum-maksimum dalam pagar, kotak $Q_1$–$Q_3$, garis median, penanda mean, serta titik untuk setiap *outlier*.
  * **Tabel Distribusi Frekuensi:** Menampilkan kelas interval, titik tengah ($x_i$), frekuensi ($f_i$), frekuensi relatif ($\%$), dan frekuensi kumulatif.
* **Catatan Rekomendasi & Ekspor:** Memberikan ringkasan kecukupan data otomatis, menyalin hasil ke *clipboard*, atau mengunduh hasil dalam format `.csv`.

### 2. Modul Kalkulator Probabilitas & Distribusi (`probabilitas.html`)

* **A. Probabilitas Dasar:**
  * Menghitung $P(A)$, komplemen $P(A')$, $P(B)$, komplemen $P(B')$, gabungan $P(A \cup B)$, dan irisan $P(A \cap B)$.
  * Mendukung hubungan kejadian **Saling Lepas**, **Independen**, maupun nilai irisan $P(A \cap B)$ bebas lengkap dengan **Diagram Venn SVG dinamis** dan rincian langkah penyelesaian matematis.
* **B. Probabilitas Bersyarat & Teorema Bayes:**
  * Menghitung probabilitas bersyarat $P(A \mid B) = \frac{P(A \cap B)}{P(B)}$ beserta interpretasinya.
  * Implementasi **Teorema Bayes** pada studi kasus sistem deteksi *email phishing*, menampilkan probabilitas email ditandai $P(\text{Ditandai})$, probabilitas posterior $P(\text{Phishing} \mid \text{Ditandai})$, grafik proporsi *True Positive* vs *False Positive*, visualisasi frekuensi alami (1.000 email), serta interpretasi otomatis.
* **C. Distribusi Probabilitas Diskrit:**
  * Menghitung peluang tepat $P(X = k)$, kumulatif $P(X \le k)$, dan minimal $P(X \ge k)$ untuk **Distribusi Binomial** dan **Distribusi Poisson** beserta grafik Fungsi Massa Probabilitas (PMF) interaktif.
* **D. Simulasi Eksperimen (Monte Carlo):**
  * Simulasi pelemparan koin dan dadu (tombol cepat $\times 1$, $\times 10$, $\times 100$, $\times 1.000$ maupun input jumlah bebas $1\text{–}10.000$) dengan grafik logaritmik konvergensi frekuensi relatif menuju peluang teoretis.

---

## Verifikasi Contoh Kasus Naskah Soal UTS

1. **Contoh Kasus Probabilitas Dasar:**
   * Diketahui $P(A) = 0,3$ dan $P(B) = 0,4$ (saling lepas, sehingga $P(A \cap B) = 0$).
   * Hasil aplikasi: $P(A \cup B) = 0,3 + 0,4 - 0 = 0,7$ ($70\%$).
2. **Contoh Kasus Teorema Bayes (Filter Phishing):**
   * Diketahui prevalensi phishing $P(P) = 8\%$, sensitivitas $P(T \mid P) = 92\%$, dan *false positive* $P(T \mid P') = 3\%$.
   * Hasil aplikasi:
     * Probabilitas email ditandai sistem: $P(T) = (0,92 \times 0,08) + (0,03 \times 0,92) = 0,1012$ ($10,12\%$).
     * Probabilitas email benar-benar phishing jika ditandai: $P(P \mid T) = \frac{0,0736}{0,1012} \approx 0,7273$ ($72,73\%$).

---

## Cara Menjalankan Proyek Secara Lokal

1. Unduh atau *clone* repositori ini ke komputer lokal:
   ```bash
   git clone https://github.com/muhammadnurfaaiz812-spec/project-statistika-kelompok3-kelasA-semester3.git
   ```
2. Masuk ke folder proyek, lalu buka berkas `statistika.html` (atau `probabilitas.html`) langsung menggunakan peramban modern (Chrome, Edge, Firefox) atau melalui ekstensi *Live Server*.

---

## Struktur Direktori

```text
project-statistika-kelompok3-kelasA-semester3/
├── statistika.html         # Halaman utama Modul Statistika Deskriptif (Soal 1)
├── probabilitas.html       # Halaman Modul Kalkulator Probabilitas, Bayes & Distribusi (Soal 2)
├── vercel.json             # Konfigurasi routing deployment Vercel
├── README.md               # Dokumentasi proyek
├── css/
│   ├── statistika.css      # Gaya komponen & tata letak utama aplikasi
│   └── probabilitas.css    # Gaya khusus modul probabilitas, Bayes, PMF & simulasi
├── images/
│   ├── favicon.ico.svg     # Ikon logo vektor utama (header & favicon)
│   └── favicon.svg         # Ikon vektor tab browser
└── js/
    ├── app.js              # Utilitas bersama & validasi umum
    ├── statistika.js       # Engine perhitungan 14 ukuran statistik & grafik SVG
    └── probabilitas.js     # Engine perhitungan probabilitas, Bayes, distribusi & simulasi
```