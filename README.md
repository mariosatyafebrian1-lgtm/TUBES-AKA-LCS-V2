# Circle Similarity — TUBES AKA

Website analitik untuk membandingkan keanggotaan circle dua akun Facebook dari
Stanford Facebook Ego Network. Sekuens dimuat dari file `.circles` dan seluruh
perhitungan LCS serta waktu benchmark berasal dari source code C++ proyek.

Analisis hanya mengukur kesamaan keanggotaan circle. File `.circles` tidak
memuat urutan waktu; ID circle diurutkan menaik dan dibuat unik, sehingga LCS
pada representasi ini setara dengan jumlah circle yang sama. Hasil bukan
deteksi bot atau ukuran perilaku temporal.

## Struktur proyek

```text
backend/
  server.mjs                 # API HTTP Node.js dan compiler adapter
  src/circles_api.cpp        # Adapter JSON ke loader dan algoritma C++
  bin/                       # Executable hasil kompilasi (dibuat otomatis)
frontend/
  src/App.jsx                # Dashboard, analisis, benchmark, dataset, metodologi
  src/styles.css             # Tampilan responsif dan Tailwind CSS
  vite.config.js             # Proxy /api ke backend
src/
  main.cpp                   # Aplikasi console lama, dipertahankan
  lcs.cpp                    # Loader .circles dan implementasi LCS inti
  lcs.h
facebook/                    # Dataset ego network; API hanya memindai *.circles
```

Adapter memanggil `loadAkun` dan `ujiLCS` dari `src/lcs.cpp`; implementasi
algoritma inti tidak dipindahkan ke JavaScript atau Node. Tidak ada data hasil
analisis atau benchmark yang ditanam di frontend.

`generate_validation.py` dan `validation.json` adalah artefak lama yang merujuk
ke `.feat`; keduanya tidak dipakai oleh website, API, atau perhitungan proyek
`.circles` ini.

## Persyaratan

- Node.js 20 atau lebih baru dan npm
- GCC/G++ yang mendukung C++11, tersedia sebagai perintah `g++`
- Dataset pada folder `facebook/`

## Menjalankan lokal

Buka dua terminal dari direktori proyek.

Terminal 1 — API dan kompilasi adapter C++ saat server mulai:

```bash
npm start
```

Terminal 2 — frontend Vite:

```bash
cd frontend
npm install
npm run dev
```

Buka URL Vite yang ditampilkan di terminal (biasanya `http://127.0.0.1:5173`).
Frontend meneruskan request `/api` ke `http://127.0.0.1:8787`. Untuk build
frontend produksi, jalankan `npm run build` dari direktori proyek, kemudian
jalankan `npm start` dan buka `http://127.0.0.1:8787`.

Port API dapat diubah dengan environment variable `API_PORT`; compiler C++
dapat dipilih melalui `CXX` (default `g++`).

## API

Semua respons menggunakan JSON.

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/api/health` | Status API, core C++, dan jumlah dataset |
| `GET` | `/api/datasets` | Ego network yang memiliki file `.circles` |
| `GET` | `/api/datasets/{egoId}/accounts` | ID anggota yang diekstrak adapter C++ dari `.circles` |
| `POST` | `/api/analyze` | Analisis pasangan akun dari dataset asli |
| `POST` | `/api/benchmark` | Benchmark sintetis dengan implementasi C++ |

Contoh analisis:

```json
{
  "egoId": "0",
  "accountA": 71,
  "accountB": 54,
  "algorithm": "iterative",
  "inputSize": 1000,
  "threshold": 75
}
```

`algorithm` menerima `iterative` atau `recursive`. Respons analisis memuat ID
akun, sekuens circle yang dimuat, panjang sekuens, panjang LCS, Dice, Jaccard,
waktu dalam milidetik, status ambang, jumlah langkah rekursif, serta status
eksekusi. Nilai metrik dan waktu penyelesaian bernilai `null` jika rekursif
dilewati. Waktu hingga batas langkah, jika terjadi, dilaporkan terpisah.

Contoh benchmark:

```json
{
  "sizes": [10, 100, 250, 500, 1000],
  "recursiveLimit": 26
}
```

Untuk setiap N, backend membentuk pasangan yang sama seperti program console:
A berisi `0..N-1`, B berisi `N..2N-1`. Implementasi melakukan rata-rata lima
pengulangan iteratif dan hingga tiga pengulangan rekursif yang selesai.
Rekursif dilewati jika total elemen melampaui batas yang dipilih (maksimum 26)
atau batas 50.000.000 langkah dari source code tercapai. Waktu pengujian yang
dilewati tidak digunakan sebagai angka waktu selesai.

## Algoritma dan batasan

- LCS iteratif: O(m × n) waktu, O(n) ruang dengan dua baris dynamic programming.
- LCS rekursif naif: eksponensial pada kasus terburuk, tanpa memoization.
- Ukuran analisis dan benchmark: 1–1.000.
- Loader memakai ID circle menaik dan unik, sesuai implementasi `.circles`.
- Jika input size analisis lebih kecil dari sekuens, loader menggunakan awalan
  ID circle menaik; data tidak diulang.
- Dice: `2 × LCS(A,B) / (|A| + |B|) × 100%`.
- Jaccard: `|A ∩ B| / |A ∪ B| × 100%`.
- Jika kedua sekuens kosong, implementasi memberi 0% untuk Dice dan Jaccard.
- Ambang hanya mengelompokkan nilai kemiripan; tidak menyimpulkan akun sebagai
  bot.

## Pengujian manual API

Setelah `npm start`, endpoint dapat diperiksa dengan browser atau `curl`:

```bash
curl http://127.0.0.1:8787/api/health
curl http://127.0.0.1:8787/api/datasets
curl http://127.0.0.1:8787/api/datasets/0/accounts
```

Untuk body `POST /api/analyze` dan `POST /api/benchmark`, lihat contoh JSON di
atas. Adapter C++ juga dapat dikompilasi manual:

```bash
g++ -std=c++11 -O2 -Wall -Wextra backend/src/circles_api.cpp src/lcs.cpp -o backend/bin/circles_api
```
