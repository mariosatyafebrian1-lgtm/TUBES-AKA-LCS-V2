#ifndef LCS_H_INCLUDED
#define LCS_H_INCLUDED

#include <cstddef>
#include <string>

#define Nil NULL

const int BATAS_INPUT_SIZE = 1000;
const int BATAS_REKURSIF_TOTAL = 26;
const long long BATAS_LANGKAH = 50000000LL;

/* Satu akun direpresentasikan sebagai daftar ID circle terurut menaik. */
struct Akun {
    int id;
    int *pola;
    int panjang;
    int ukuranMinta;
};

struct HasilLCS {
    int panjangLCS;
    int panjangA;
    int panjangB;
    double kemiripan;
    double jaccard;
    bool statusKemiripan;
    double waktuMs;
    bool gagal;
    bool dilewati;
    long long langkah;
};

/* Memuat urutan keanggotaan circle dari file .circles, tanpa pengulangan. */
bool loadAkun(std::string namaFile, int targetId, int inputSize, Akun &hasil);
void hapusAkun(Akun &A);

/* Dua algoritma yang dibandingkan: DP iteratif dan rekursif naif. */
int lcsIteratif(const int seq1[], int m, const int seq2[], int n);
int lcsRekursif(const int seq1[], int m, const int seq2[], int n,
                long long &langkah, long long batas);

/* Pengukuran, tabel, dan grafik benchmark sintetis. */
HasilLCS ujiLCS(const Akun &A, const Akun &B, int metode, double threshold);
void cetakTabel(const int ukuran[], const int lcsI[], const double wIter[],
                const int lcsR[], const double wRek[],
                const std::string status[], int jumlah);
void cetakGrafik(const int ukuran[], const double wIter[],
                 const double wRek[], int jumlah);

#endif /* LCS_H_INCLUDED */
