/* file : main.cpp */
#include <iostream>
#include <fstream>
#include <iomanip>
#include <new>
#include <string>
#include "lcs.h"

using namespace std;

const int MAX_UJI = 20;
const int ULANGAN_ITERATIF = 5;
const int ULANGAN_REKURSIF = 3;
const double THRESHOLD_DEFAULT = 60.0;

bool bacaMenu(int &nilai) {
    if (cin >> nilai) {
        return true;
    }
    if (cin.eof()) {
        return false;
    }
    cin.clear();
    string buang;
    getline(cin, buang);
    cout << "  ! Masukan harus angka, coba lagi." << endl;
    return false;
}

bool bacaMenuDouble(double &nilai) {
    if (cin >> nilai) {
        return true;
    }
    if (cin.eof()) {
        return false;
    }
    cin.clear();
    string buang;
    getline(cin, buang);
    cout << "  ! Masukan harus angka, coba lagi." << endl;
    return false;
}

void bersihkanBaris() {
    string buang;
    getline(cin, buang);
}

string cariPathCircles(const string &egoId) {
    string kandidat[3];
    kandidat[0] = "facebook/" + egoId + ".circles";
    kandidat[1] = "../facebook/" + egoId + ".circles";
    kandidat[2] = "data/facebook/" + egoId + ".circles";

    for (int i = 0; i < 3; i++) {
        ifstream cek(kandidat[i].c_str());
        if (cek.is_open()) {
            cek.close();
            return kandidat[i];
        }
    }
    return kandidat[0];
}

bool egoValid(const string &egoId) {
    ifstream cek(cariPathCircles(egoId).c_str());
    bool ok = cek.is_open();
    if (ok) {
        cek.close();
    }
    return ok;
}

void tampilHasil(int idA, int idB, const string &metode, const HasilLCS &hasil,
                 double threshold) {
    cout << "\n----------------------------------------" << endl;
    cout << "Metode              : " << metode << endl;
    cout << "Pasangan akun       : " << idA << " vs " << idB << endl;
    cout << "Circle aktual       : A=" << hasil.panjangA
         << "  B=" << hasil.panjangB << endl;

    if (hasil.gagal) {
        cout << "Status kemiripan    : GAGAL, alokasi memori tidak berhasil" << endl;
        cout << "Panjang LCS dan waktu tidak tersedia." << endl;
        cout << "----------------------------------------" << endl;
        return;
    }

    if (hasil.dilewati) {
        cout << "Panjang LCS         : -" << endl;
        cout << "Kemiripan Dice      : -" << endl;
        cout << "Status kemiripan    : DILEWATI, batas langkah tercapai" << endl;
        cout << "Waktu sampai batas  : " << fixed << setprecision(4)
             << hasil.waktuMs << " ms" << defaultfloat << endl;
        cout << "Langkah hingga batas: " << hasil.langkah << endl;
        cout << "----------------------------------------" << endl;
        return;
    }

    cout << "Panjang LCS         : " << hasil.panjangLCS << endl;
    cout << fixed << setprecision(2);
    cout << "Kemiripan Dice      : " << hasil.kemiripan << "%" << endl;
    cout << "Jaccard             : " << hasil.jaccard << "%" << endl;
    cout << defaultfloat;
    cout << "Ambang kemiripan    : " << fixed << setprecision(2) << threshold << "%" << endl;
    cout << "Status kemiripan    : "
         << (hasil.statusKemiripan ? "MEMENUHI AMBANG" : "DI BAWAH AMBANG") << endl;
    cout << "Waktu running       : " << fixed << setprecision(4)
         << hasil.waktuMs << " ms" << defaultfloat << endl;
    if (hasil.langkah > 0) {
        cout << "Jumlah langkah rekursif: " << hasil.langkah << endl;
    }
    cout << "----------------------------------------" << endl;
}

void menuDeteksi(const string &egoId, int idA, int idB, double threshold) {
    cout << "\nPilih algoritma:" << endl;
    cout << "  1. LCS Iteratif (Dynamic Programming)" << endl;
    cout << "  2. LCS Rekursif Naif (tanpa memoization)" << endl;
    cout << "  3. Keduanya" << endl;
    cout << "Pilihan (1/2/3): ";

    int metode = 0;
    if (!bacaMenu(metode) || metode < 1 || metode > 3) {
        cout << "  ! Pilihan algoritma tidak valid." << endl;
        return;
    }

    int inputSize = BATAS_INPUT_SIZE;
    cout << "Ukuran maksimum sekuens per akun (1-" << BATAS_INPUT_SIZE << "): ";
    if (!bacaMenu(inputSize) || inputSize < 1 || inputSize > BATAS_INPUT_SIZE) {
        cout << "  ! Input size harus berada pada rentang 1 sampai "
             << BATAS_INPUT_SIZE << "." << endl;
        return;
    }

    Akun A = {idA, Nil, 0, 0};
    Akun B = {idB, Nil, 0, 0};
    string fileCircles = cariPathCircles(egoId);
    if (!loadAkun(fileCircles, idA, inputSize, A) ||
        !loadAkun(fileCircles, idB, inputSize, B)) {
        cout << "Gagal memuat keanggotaan circle akun dari " << fileCircles << endl;
        cout << "Pastikan kedua ID akun tercantum sebagai anggota circle." << endl;
        hapusAkun(A);
        hapusAkun(B);
        return;
    }

    cout << "Data sumber          : " << fileCircles << endl;
    cout << "Batas input diminta  : " << inputSize << endl;
    cout << "Keanggotaan terpakai : A=" << A.panjang << ", B=" << B.panjang << endl;
    if (A.panjang < inputSize || B.panjang < inputSize) {
        cout << "Pola memakai semua circle yang tersedia; tidak ada data yang diulang." << endl;
    }

    if (metode == 1 || metode == 3) {
        HasilLCS hasilIteratif = ujiLCS(A, B, 1, threshold);
        tampilHasil(idA, idB, "LCS Iteratif (O(m*n))", hasilIteratif, threshold);
    }

    if (metode == 2 || metode == 3) {
        if (A.panjang + B.panjang <= BATAS_REKURSIF_TOTAL) {
            HasilLCS hasilRekursif = ujiLCS(A, B, 2, threshold);
            tampilHasil(idA, idB, "LCS Rekursif Naif", hasilRekursif, threshold);
        } else {
            cout << "\nLCS Rekursif Naif: DILEWATI karena jumlah elemen kedua sekuens ("
                 << A.panjang + B.panjang << ") melebihi batas aman "
                 << BATAS_REKURSIF_TOTAL << "." << endl;
        }
    }

    hapusAkun(A);
    hapusAkun(B);
}

bool buatDataSintetis(int inputSize, Akun &A, Akun &B) {
    A.id = -1;
    B.id = -2;
    A.ukuranMinta = inputSize;
    B.ukuranMinta = inputSize;
    A.pola = new (nothrow) int[inputSize];
    if (A.pola == Nil) {
        cout << "Memori tidak cukup untuk membuat sekuens sintetis A." << endl;
        return false;
    }
    B.pola = new (nothrow) int[inputSize];
    if (B.pola == Nil) {
        hapusAkun(A);
        cout << "Memori tidak cukup untuk membuat sekuens sintetis B." << endl;
        return false;
    }
    A.panjang = inputSize;
    B.panjang = inputSize;

    for (int i = 0; i < inputSize; i++) {
        A.pola[i] = i;
        B.pola[i] = inputSize + i;
    }
    return true;
}

void menuBenchmark() {
    int ukuran[MAX_UJI];
    int lcsI[MAX_UJI];
    double wIter[MAX_UJI];
    int lcsR[MAX_UJI];
    double wRek[MAX_UJI];
    string status[MAX_UJI];
    int jumlah = 0;

    cout << "\nBenchmark ini menggunakan data sintetis, terpisah dari akun .circles." << endl;
    cout << "Dua sekuens sintetis dibuat per ukuran dan dipakai bersama oleh kedua algoritma." << endl;
    cout << "Pilih variasi input size:" << endl;
    cout << "  1. Preset (1, 2, 3, 5, 8, 10, 12, 13, 14, 20, 50, 100, 250, 500, 1000)" << endl;
    cout << "  2. Input manual" << endl;
    cout << "Pilihan (1/2): ";

    int mode = 0;
    if (!bacaMenu(mode)) {
        return;
    }

    if (mode == 1) {
        int preset[15] = {1, 2, 3, 5, 8, 10, 12, 13, 14, 20, 50, 100, 250, 500, 1000};
        jumlah = 15;
        for (int i = 0; i < jumlah; i++) {
            ukuran[i] = preset[i];
        }
    } else if (mode == 2) {
        cout << "Jumlah variasi (1.." << MAX_UJI << "): ";
        if (!bacaMenu(jumlah) || jumlah < 1 || jumlah > MAX_UJI) {
            cout << "  ! Jumlah variasi tidak valid." << endl;
            return;
        }

        bool semuaValid = true;
        for (int i = 0; i < jumlah && semuaValid; i++) {
            cout << "  Input size ke-" << (i + 1) << " (1-" << BATAS_INPUT_SIZE << "): ";
            if (!bacaMenu(ukuran[i]) || ukuran[i] < 1 || ukuran[i] > BATAS_INPUT_SIZE) {
                cout << "  ! Input size harus berada pada rentang 1 sampai "
                     << BATAS_INPUT_SIZE << "." << endl;
                semuaValid = false;
            }
        }
        if (!semuaValid) {
            return;
        }
    } else {
        cout << "  ! Pilihan variasi tidak valid." << endl;
        return;
    }

    int batasRekursif = BATAS_REKURSIF_TOTAL;
    cout << "Batas jumlah elemen gabungan untuk rekursif naif (0-"
         << BATAS_REKURSIF_TOTAL << "): ";
    if (!bacaMenu(batasRekursif) || batasRekursif < 0 ||
        batasRekursif > BATAS_REKURSIF_TOTAL) {
        cout << "  ! Batas rekursif tidak valid." << endl;
        return;
    }

    cout << "\nBenchmark sintetis; A berisi 0..N-1 dan B berisi N..2N-1." << endl;
    cout << "Pengukuran: rata-rata " << ULANGAN_ITERATIF << " iterasi DP dan "
         << ULANGAN_REKURSIF << " iterasi rekursif yang selesai." << endl;

    for (int i = 0; i < jumlah; i++) {
        Akun A = {-1, Nil, 0, 0};
        Akun B = {-2, Nil, 0, 0};
        if (!buatDataSintetis(ukuran[i], A, B)) {
            hapusAkun(A);
            hapusAkun(B);
            return;
        }

        double totalWaktuIteratif = 0.0;
        int panjangIteratif = -1;
        bool iteratifSelesai = true;
        bool gagalAlokasiIteratif = false;
        for (int ulang = 0; ulang < ULANGAN_ITERATIF && iteratifSelesai; ulang++) {
            HasilLCS hasil = ujiLCS(A, B, 1, 0.0);
            if (hasil.gagal) {
                iteratifSelesai = false;
                gagalAlokasiIteratif = true;
            } else if (hasil.dilewati) {
                iteratifSelesai = false;
            } else {
                if (panjangIteratif < 0) {
                    panjangIteratif = hasil.panjangLCS;
                } else if (panjangIteratif != hasil.panjangLCS) {
                    iteratifSelesai = false;
                }
                totalWaktuIteratif += hasil.waktuMs;
            }
        }

        if (iteratifSelesai) {
            lcsI[i] = panjangIteratif;
            wIter[i] = totalWaktuIteratif / ULANGAN_ITERATIF;
        } else {
            lcsI[i] = -1;
            wIter[i] = -1.0;
        }

        lcsR[i] = -1;
        wRek[i] = -1.0;
        if (!iteratifSelesai) {
            status[i] = gagalAlokasiIteratif ? "Gagal alokasi" : "Iteratif gagal";
        } else if (2 * ukuran[i] > batasRekursif) {
            status[i] = "Dilewati: batas ukuran";
        } else {
            double totalWaktuRekursif = 0.0;
            int panjangRekursif = -1;
            int jumlahSelesai = 0;
            bool rekursifSelesai = true;
            bool batasLangkahTercapai = false;

            for (int ulang = 0; ulang < ULANGAN_REKURSIF && rekursifSelesai; ulang++) {
                HasilLCS hasil = ujiLCS(A, B, 2, 0.0);
                if (hasil.dilewati) {
                    rekursifSelesai = false;
                    batasLangkahTercapai = true;
                } else {
                    if (panjangRekursif < 0) {
                        panjangRekursif = hasil.panjangLCS;
                    } else if (panjangRekursif != hasil.panjangLCS) {
                        rekursifSelesai = false;
                    }
                    totalWaktuRekursif += hasil.waktuMs;
                    jumlahSelesai++;
                }
            }

            if (rekursifSelesai && panjangRekursif == lcsI[i]) {
                lcsR[i] = panjangRekursif;
                wRek[i] = totalWaktuRekursif / jumlahSelesai;
                status[i] = "Selesai";
            } else if (batasLangkahTercapai) {
                status[i] = "Dilewati: batas langkah";
            } else if (rekursifSelesai) {
                status[i] = "Hasil LCS berbeda";
            } else {
                status[i] = "Rekursif gagal";
            }
        }

        hapusAkun(A);
        hapusAkun(B);
    }

    cetakTabel(ukuran, lcsI, wIter, lcsR, wRek, status, jumlah);
    cetakGrafik(ukuran, wIter, wRek, jumlah);
}

void menuUbahPengaturan(string &egoId, int &idA, int &idB, double &threshold) {
    cout << "\nEgo ID (0, 107, 348, 414, 686, 698, 1684, 1912, 3437, 3980): ";
    string egoBaru;
    if (!(cin >> egoBaru)) {
        cout << "  ! Gagal membaca ego ID." << endl;
        bersihkanBaris();
        return;
    }
    if (!egoValid(egoBaru)) {
        cout << "  ! File facebook/" << egoBaru
             << ".circles tidak ditemukan, ego ID tidak diubah." << endl;
    } else {
        egoId = egoBaru;
    }

    int idABaru = idA;
    cout << "ID Akun A: ";
    if (bacaMenu(idABaru) && idABaru > 0) {
        idA = idABaru;
    } else {
        cout << "  ! ID akun A tidak diubah." << endl;
    }

    int idBBaru = idB;
    cout << "ID Akun B: ";
    if (bacaMenu(idBBaru) && idBBaru > 0) {
        idB = idBBaru;
    } else {
        cout << "  ! ID akun B tidak diubah." << endl;
    }

    double thresholdBaru = threshold;
    cout << "Ambang kemiripan (0..100, sekarang " << fixed << setprecision(1)
         << threshold << defaultfloat << "): ";
    if (bacaMenuDouble(thresholdBaru) &&
        thresholdBaru >= 0.0 && thresholdBaru <= 100.0) {
        threshold = thresholdBaru;
    } else {
        cout << "  ! Ambang tidak diubah (harus 0..100)." << endl;
    }
}

int main() {
    string egoId = "0";
    int idA = 236;
    int idB = 69;
    double threshold = THRESHOLD_DEFAULT;
    int pilihan = -1;
    bool berjalan = true;

    while (berjalan) {
        cout << "\n====================================================" << endl;
        cout << " ANALISIS KEMIRIPAN KEANGGOTAAN CIRCLE (LCS)" << endl;
        cout << "====================================================" << endl;
        cout << "Dataset: Ego=" << egoId
             << " | Akun A=" << idA
             << " | Akun B=" << idB
             << " | Ambang=" << fixed << setprecision(1) << threshold
             << "%" << defaultfloat << endl;
        cout << " 1. Analisis pasangan akun dari .circles" << endl;
        cout << " 2. Benchmark sintetis Iteratif vs Rekursif Naif" << endl;
        cout << " 3. Ubah dataset, akun, atau ambang kemiripan" << endl;
        cout << " 0. Keluar" << endl;
        cout << "Pilih menu: ";

        if (!bacaMenu(pilihan)) {
            if (cin.eof()) {
                cout << "\nEOF diterima, program selesai." << endl;
                berjalan = false;
            }
        } else if (pilihan == 1) {
            menuDeteksi(egoId, idA, idB, threshold);
        } else if (pilihan == 2) {
            menuBenchmark();
        } else if (pilihan == 3) {
            menuUbahPengaturan(egoId, idA, idB, threshold);
        } else if (pilihan == 0) {
            cout << "Program selesai." << endl;
            berjalan = false;
        } else {
            cout << "  ! Pilihan menu tidak valid (0-3)." << endl;
        }
    }

    return 0;
}
