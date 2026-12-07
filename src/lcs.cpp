#include "lcs.h"

#include <algorithm>
#include <chrono>
#include <climits>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <new>
#include <sstream>

using namespace std;

static bool bacaBarisCircle(const string &line, int targetId,
                            int &circleId, int &jumlahTarget) {
    istringstream baris(line);
    string namaCircle;
    if (!(baris >> namaCircle)) {
        return false;
    }

    const string awalan = "circle";
    if (namaCircle.compare(0, awalan.length(), awalan) != 0) {
        return false;
    }

    istringstream bacaIdCircle(namaCircle.substr(awalan.length()));
    circleId = -1;
    char karakterEkstra;
    if (!(bacaIdCircle >> circleId) || circleId < 0 ||
        (bacaIdCircle >> karakterEkstra)) {
        return false;
    }

    jumlahTarget = 0;
    int anggotaId = 0;
    while (baris >> anggotaId) {
        if (anggotaId == targetId) {
            if (jumlahTarget == INT_MAX) {
                return false;
            }
            jumlahTarget++;
        }
    }
    return true;
}

bool loadAkun(string namaFile, int targetId, int inputSize, Akun &hasil) {
    if (inputSize < 1 || inputSize > BATAS_INPUT_SIZE) {
        cout << "Ukuran input harus berada pada rentang 1 sampai "
             << BATAS_INPUT_SIZE << "." << endl;
        return false;
    }

    int *circleIds = Nil;
    int *polaBaru = Nil;
    try {
        ifstream file(namaFile.c_str());
        if (!file.is_open()) {
            cout << "Gagal membuka file dataset: " << namaFile << endl;
            return false;
        }

        int jumlahCircleMentah = 0;
        string line;
        int circleId = -1;
        int jumlahTarget = 0;
        while (getline(file, line)) {
            if (bacaBarisCircle(line, targetId, circleId, jumlahTarget) &&
                jumlahTarget > 0) {
                if (jumlahTarget > INT_MAX - jumlahCircleMentah) {
                    cout << "Jumlah keanggotaan terlalu besar untuk diproses." << endl;
                    return false;
                }
                jumlahCircleMentah += jumlahTarget;
            }
        }
        if (file.bad()) {
            cout << "Gagal membaca file dataset: " << namaFile << endl;
            return false;
        }
        if (jumlahCircleMentah == 0) {
            cout << "Akun " << targetId << " tidak memiliki keanggotaan circle "
                 << "pada dataset " << namaFile << "." << endl;
            return false;
        }

        circleIds = new (nothrow) int[jumlahCircleMentah];
        if (circleIds == Nil) {
            cout << "Memori tidak cukup untuk memuat keanggotaan circle." << endl;
            return false;
        }

        file.clear();
        file.seekg(0, ios::beg);
        if (!file) {
            delete[] circleIds;
            circleIds = Nil;
            cout << "Gagal membaca ulang file dataset: " << namaFile << endl;
            return false;
        }

        int terisi = 0;
        while (getline(file, line) && terisi < jumlahCircleMentah) {
            if (bacaBarisCircle(line, targetId, circleId, jumlahTarget)) {
                for (int i = 0; i < jumlahTarget && terisi < jumlahCircleMentah; i++) {
                    circleIds[terisi] = circleId;
                    terisi++;
                }
            }
        }
        if (file.bad() || terisi != jumlahCircleMentah) {
            delete[] circleIds;
            circleIds = Nil;
            cout << "Data circle berubah atau gagal dibaca saat pemrosesan." << endl;
            return false;
        }
        file.close();

        sort(circleIds, circleIds + jumlahCircleMentah);
        int *akhirUnik = unique(circleIds, circleIds + jumlahCircleMentah);
        int jumlahUnik = (int)(akhirUnik - circleIds);
        int panjangAktual = (inputSize < jumlahUnik) ? inputSize : jumlahUnik;
        if (panjangAktual < 1) {
            delete[] circleIds;
            circleIds = Nil;
            cout << "Akun " << targetId << " tidak memiliki keanggotaan circle." << endl;
            return false;
        }

        polaBaru = new (nothrow) int[panjangAktual];
        if (polaBaru == Nil) {
            delete[] circleIds;
            circleIds = Nil;
            cout << "Memori tidak cukup untuk membentuk sekuens akun." << endl;
            return false;
        }
        for (int i = 0; i < panjangAktual; i++) {
            polaBaru[i] = circleIds[i];
        }

        delete[] circleIds;
        circleIds = Nil;
        hapusAkun(hasil);
        hasil.id = targetId;
        hasil.pola = polaBaru;
        hasil.panjang = panjangAktual;
        hasil.ukuranMinta = inputSize;
        polaBaru = Nil;
        return true;
    } catch (const bad_alloc &) {
        delete[] circleIds;
        delete[] polaBaru;
        cout << "Memori tidak cukup saat membaca dataset atau membentuk sekuens." << endl;
        return false;
    }
}

void hapusAkun(Akun &A) {
    if (A.pola != Nil) {
        delete[] A.pola;
        A.pola = Nil;
    }
    A.panjang = 0;
    A.ukuranMinta = 0;
}

int lcsIteratif(const int seq1[], int m, const int seq2[], int n) {
    if (m <= 0 || n <= 0) {
        return 0;
    }

    int *prev = new (nothrow) int[n + 1];
    int *curr = new (nothrow) int[n + 1];
    if (prev == Nil || curr == Nil) {
        delete[] prev;
        delete[] curr;
        return -1;
    }
    for (int j = 0; j <= n; j++) {
        prev[j] = 0;
        curr[j] = 0;
    }

    for (int i = 1; i <= m; i++) {
        curr[0] = 0;
        for (int j = 1; j <= n; j++) {
            if (seq1[i - 1] == seq2[j - 1]) {
                curr[j] = prev[j - 1] + 1;
            } else if (prev[j] > curr[j - 1]) {
                curr[j] = prev[j];
            } else {
                curr[j] = curr[j - 1];
            }
        }
        for (int j = 0; j <= n; j++) {
            prev[j] = curr[j];
        }
    }

    int hasil = prev[n];
    delete[] prev;
    delete[] curr;
    return hasil;
}

/* LCS rekursif naif tanpa memoization. Penghitung membatasi jumlah pemanggilan. */
int lcsRekursif(const int seq1[], int m, const int seq2[], int n,
                long long &langkah, long long batas) {
    if (langkah >= batas) {
        return -1;
    }
    langkah++;

    if (m <= 0 || n <= 0) {
        return 0;
    }
    if (seq1[m - 1] == seq2[n - 1]) {
        int sisa = lcsRekursif(seq1, m - 1, seq2, n - 1, langkah, batas);
        if (sisa < 0) {
            return -1;
        }
        return 1 + sisa;
    }

    int atas = lcsRekursif(seq1, m - 1, seq2, n, langkah, batas);
    if (atas < 0) {
        return -1;
    }
    int kiri = lcsRekursif(seq1, m, seq2, n - 1, langkah, batas);
    if (kiri < 0) {
        return -1;
    }
    return (atas > kiri) ? atas : kiri;
}

HasilLCS ujiLCS(const Akun &A, const Akun &B, int metode, double threshold) {
    HasilLCS hasil;
    hasil.panjangLCS = 0;
    hasil.panjangA = A.panjang;
    hasil.panjangB = B.panjang;
    hasil.kemiripan = 0.0;
    hasil.jaccard = 0.0;
    hasil.statusKemiripan = false;
    hasil.waktuMs = 0.0;
    hasil.gagal = false;
    hasil.dilewati = false;
    hasil.langkah = 0;

    chrono::high_resolution_clock::time_point mulai =
        chrono::high_resolution_clock::now();

    if (metode == 2) {
        hasil.panjangLCS = lcsRekursif(A.pola, A.panjang, B.pola, B.panjang,
                                       hasil.langkah, BATAS_LANGKAH);
        if (hasil.panjangLCS < 0) {
            hasil.dilewati = true;
        }
    } else if (metode == 1) {
        hasil.panjangLCS = lcsIteratif(A.pola, A.panjang, B.pola, B.panjang);
        if (hasil.panjangLCS < 0) {
            hasil.gagal = true;
        }
    } else {
        hasil.gagal = true;
    }

    chrono::high_resolution_clock::time_point selesai =
        chrono::high_resolution_clock::now();
    chrono::duration<double, milli> durasi = selesai - mulai;
    hasil.waktuMs = durasi.count();

    if (!hasil.dilewati && !hasil.gagal) {
        int totalPanjang = A.panjang + B.panjang;
        hasil.kemiripan = (totalPanjang > 0)
            ? (2.0 * hasil.panjangLCS) / (double)totalPanjang * 100.0
            : 0.0;

        int i = 0;
        int j = 0;
        int irisan = 0;
        while (i < A.panjang && j < B.panjang) {
            if (A.pola[i] == B.pola[j]) {
                irisan++;
                i++;
                j++;
            } else if (A.pola[i] < B.pola[j]) {
                i++;
            } else {
                j++;
            }
        }
        int gabungan = A.panjang + B.panjang - irisan;
        hasil.jaccard = (gabungan > 0)
            ? (double)irisan / gabungan * 100.0
            : 0.0;
        hasil.statusKemiripan = hasil.kemiripan >= threshold;
    }

    return hasil;
}

static void sel(const string &isi, int lebar) {
    cout << "| " << right << setw(lebar) << isi << " ";
}

static void selAngka(int nilai, int lebar) {
    if (nilai < 0) {
        sel("-", lebar);
    } else {
        sel(to_string(nilai), lebar);
    }
}

static void selWaktu(double nilai, int lebar) {
    if (nilai < 0.0) {
        sel("-", lebar);
    } else {
        ostringstream oss;
        oss << fixed << setprecision(4) << nilai;
        sel(oss.str(), lebar);
    }
}

static void garisTabel() {
    cout << "+----------+----------+-----------------+----------+-----------------+------------------------+" << endl;
}

void cetakTabel(const int ukuran[], const int lcsI[], const double wIter[],
                const int lcsR[], const double wRek[],
                const string status[], int jumlah) {
    cout << "\n=== TABEL BENCHMARK SINTETIS (RATA-RATA) ===" << endl;
    garisTabel();
    cout << "| Input N | LCS Iter | Waktu Iter (ms) | LCS Rek | Waktu Rek (ms) | Status                 |" << endl;
    garisTabel();

    for (int i = 0; i < jumlah; i++) {
        selAngka(ukuran[i], 8);
        selAngka(lcsI[i], 8);
        selWaktu(wIter[i], 15);
        selAngka(lcsR[i], 8);
        selWaktu(wRek[i], 15);
        sel(status[i], 22);
        cout << "|" << endl;
    }
    garisTabel();
}

void cetakGrafik(const int ukuran[], const double wIter[],
                 const double wRek[], int jumlah) {
    double maksimum = 0.0;
    for (int i = 0; i < jumlah; i++) {
        if (wIter[i] > maksimum) {
            maksimum = wIter[i];
        }
        if (wRek[i] > maksimum) {
            maksimum = wRek[i];
        }
    }
    if (maksimum <= 0.0) {
        maksimum = 1.0;
    }

    const int LEBAR = 40;
    cout << "\n=== GRAFIK WAKTU BENCHMARK SINTETIS (ms) ===" << endl;
    cout << "Legenda: # Iteratif, * Rekursif Naif" << endl;
    for (int i = 0; i < jumlah; i++) {
        cout << "N=" << setw(4) << ukuran[i] << endl;

        if (wIter[i] >= 0.0) {
            int barIteratif = (int)((wIter[i] / maksimum) * LEBAR);
            if (wIter[i] > 0.0 && barIteratif == 0) {
                barIteratif = 1;
            }
            cout << "  [I] |" << string(barIteratif, '#') << " "
                 << fixed << setprecision(4) << wIter[i] << " ms"
                 << defaultfloat << endl;
        } else {
            cout << "  [I] | gagal dihitung" << endl;
        }

        if (wRek[i] >= 0.0) {
            int barRekursif = (int)((wRek[i] / maksimum) * LEBAR);
            if (wRek[i] > 0.0 && barRekursif == 0) {
                barRekursif = 1;
            }
            cout << "  [R] |" << string(barRekursif, '*') << " "
                 << fixed << setprecision(4) << wRek[i] << " ms"
                 << defaultfloat << endl;
        } else {
            cout << "  [R] | dilewati, waktu tidak ditampilkan sebagai hasil selesai" << endl;
        }
    }
}
