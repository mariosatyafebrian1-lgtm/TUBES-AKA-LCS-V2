#include "../../src/lcs.h"

#include <algorithm>
#include <climits>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <new>
#include <sstream>
#include <string>

using namespace std;

static bool parseAngka(const char *teks, int &hasil) {
    if (teks == NULL || *teks == '\0') {
        return false;
    }
    char *akhir = NULL;
    long nilai = strtol(teks, &akhir, 10);
    if (akhir == teks || *akhir != '\0' || nilai < INT_MIN || nilai > INT_MAX) {
        return false;
    }
    hasil = (int)nilai;
    return true;
}

static bool parseDesimal(const char *teks, double &hasil) {
    if (teks == NULL || *teks == '\0') return false;
    char *akhir = NULL;
    double nilai = strtod(teks, &akhir);
    if (akhir == teks || *akhir != '\0' || !isfinite(nilai)) return false;
    hasil = nilai;
    return true;
}

static bool namaCircleValid(const string &nama) {
    const string awalan = "circle";
    if (nama.compare(0, awalan.length(), awalan) != 0) {
        return false;
    }
    int id = -1;
    char ekstra = 0;
    istringstream baca(nama.substr(awalan.length()));
    return (baca >> id) && id >= 0 && !(baca >> ekstra);
}

static bool hitungAnggota(const string &path, int &jumlah) {
    ifstream file(path.c_str());
    if (!file.is_open()) {
        return false;
    }
    jumlah = 0;
    string baris;
    while (getline(file, baris)) {
        istringstream input(baris);
        string nama;
        if (!(input >> nama) || !namaCircleValid(nama)) {
            continue;
        }
        int akun = 0;
        while (input >> akun) {
            if (jumlah == INT_MAX) {
                return false;
            }
            jumlah++;
        }
    }
    return !file.bad();
}

static bool loadDaftarAkun(const string &path, int *ids, int kapasitas,
                           int &terisi) {
    ifstream file(path.c_str());
    if (!file.is_open()) {
        return false;
    }
    terisi = 0;
    string baris;
    while (getline(file, baris)) {
        istringstream input(baris);
        string nama;
        if (!(input >> nama) || !namaCircleValid(nama)) {
            continue;
        }
        int akun = 0;
        while (input >> akun) {
            if (terisi >= kapasitas) {
                return false;
            }
            ids[terisi++] = akun;
        }
    }
    return !file.bad();
}

static void kutipJson(const string &teks) {
    cout << '"';
    for (size_t i = 0; i < teks.size(); i++) {
        unsigned char c = (unsigned char)teks[i];
        if (c == '"' || c == '\\') {
            cout << '\\' << (char)c;
        } else if (c == '\n') {
            cout << "\\n";
        } else if (c == '\r') {
            cout << "\\r";
        } else if (c == '\t') {
            cout << "\\t";
        } else if (c < 32) {
            cout << ' ';
        } else {
            cout << (char)c;
        }
    }
    cout << '"';
}

static void cetakArray(const int *data, int jumlah) {
    cout << '[';
    for (int i = 0; i < jumlah; i++) {
        if (i > 0) {
            cout << ',';
        }
        cout << data[i];
    }
    cout << ']';
}

static int daftarAkun(const string &path) {
    int jumlahMentah = 0;
    if (!hitungAnggota(path, jumlahMentah)) {
        cout << "{\"success\":false,\"error\":\"File .circles tidak dapat dibaca.\"}";
        return 1;
    }
    int *ids = jumlahMentah > 0 ? new (nothrow) int[jumlahMentah] : NULL;
    if (jumlahMentah > 0 && ids == NULL) {
        cout << "{\"success\":false,\"error\":\"Memori tidak cukup untuk membaca daftar akun.\"}";
        return 1;
    }
    int terisi = 0;
    if (!loadDaftarAkun(path, ids, jumlahMentah, terisi)) {
        delete[] ids;
        cout << "{\"success\":false,\"error\":\"Gagal membaca daftar anggota .circles.\"}";
        return 1;
    }
    if (terisi > 0) sort(ids, ids + terisi);
    int *akhirUnik = terisi > 0 ? unique(ids, ids + terisi) : ids;
    int jumlahUnik = terisi > 0 ? (int)(akhirUnik - ids) : 0;
    cout << "{\"success\":true,\"accounts\":";
    cetakArray(ids, jumlahUnik);
    cout << '}';
    delete[] ids;
    return 0;
}

static void cetakHasilAnalisis(const Akun &A, const Akun &B,
                               const HasilLCS &hasil, const string &algoritma,
                               double threshold) {
    cout << "{\"success\":true,\"algorithm\":";
    kutipJson(algoritma);
    cout << ",\"accountA\":" << A.id << ",\"accountB\":" << B.id;
    cout << ",\"sequenceA\":";
    cetakArray(A.pola, A.panjang);
    cout << ",\"sequenceB\":";
    cetakArray(B.pola, B.panjang);
    cout << ",\"lengthA\":" << hasil.panjangA
         << ",\"lengthB\":" << hasil.panjangB;
    if (hasil.dilewati) {
        cout << ",\"lcsLength\":null,\"dice\":null,\"jaccard\":null"
             << ",\"similarityStatus\":null,\"executionTimeMs\":null"
             << ",\"timeToLimitMs\":" << fixed << setprecision(6) << hasil.waktuMs
             << ",\"steps\":" << hasil.langkah
             << ",\"status\":\"skipped\",\"reason\":\"Batas 50.000.000 langkah tercapai; hasil LCS tidak dilaporkan.\"";
    } else if (hasil.gagal) {
        cout << ",\"lcsLength\":null,\"dice\":null,\"jaccard\":null"
             << ",\"similarityStatus\":null,\"executionTimeMs\":null"
             << ",\"status\":\"failed\",\"reason\":\"Alokasi memori atau metode LCS gagal.\"";
    } else {
        cout << ",\"lcsLength\":" << hasil.panjangLCS
             << ",\"dice\":" << fixed << setprecision(6) << hasil.kemiripan
             << ",\"jaccard\":" << hasil.jaccard
             << ",\"threshold\":" << threshold
             << ",\"similarityStatus\":"
             << (hasil.statusKemiripan ? "\"meets_threshold\"" : "\"below_threshold\"")
             << ",\"executionTimeMs\":" << hasil.waktuMs
             << ",\"timeToLimitMs\":null,\"steps\":" << hasil.langkah
             << ",\"status\":\"completed\",\"reason\":null";
    }
    cout << '}';
}

static int analisis(const string &path, int idA, int idB,
                    const string &algoritma, int inputSize, double threshold) {
    Akun A = {idA, Nil, 0, 0};
    Akun B = {idB, Nil, 0, 0};
    ostringstream pesan;
    streambuf *aliranLama = cout.rdbuf(pesan.rdbuf());
    bool suksesA = loadAkun(path, idA, inputSize, A);
    bool suksesB = suksesA && loadAkun(path, idB, inputSize, B);
    cout.rdbuf(aliranLama);
    if (!suksesA || !suksesB) {
        string alasan = pesan.str();
        if (alasan.empty()) {
            alasan = "Akun tidak ditemukan di file .circles atau dataset gagal dimuat.";
        }
        cout << "{\"success\":false,\"error\":";
        kutipJson(alasan);
        cout << '}';
        hapusAkun(A);
        hapusAkun(B);
        return 1;
    }

    if (algoritma == "recursive" && A.panjang + B.panjang > BATAS_REKURSIF_TOTAL) {
        cout << "{\"success\":true,\"algorithm\":\"recursive\",\"accountA\":" << A.id
             << ",\"accountB\":" << B.id;
        cout << ",\"sequenceA\":";
        cetakArray(A.pola, A.panjang);
        cout << ",\"sequenceB\":";
        cetakArray(B.pola, B.panjang);
        cout << ",\"lengthA\":" << A.panjang << ",\"lengthB\":" << B.panjang
             << ",\"lcsLength\":null,\"dice\":null,\"jaccard\":null"
             << ",\"threshold\":" << threshold
             << ",\"similarityStatus\":null,\"executionTimeMs\":null"
             << ",\"timeToLimitMs\":null,\"steps\":0,\"status\":\"skipped\""
             << ",\"reason\":\"Jumlah elemen sekuens melebihi batas rekursif aman 26.\"}";
        hapusAkun(A);
        hapusAkun(B);
        return 0;
    }

    int metode = algoritma == "recursive" ? 2 : 1;
    HasilLCS hasil = ujiLCS(A, B, metode, threshold);
    cetakHasilAnalisis(A, B, hasil, algoritma, threshold);
    hapusAkun(A);
    hapusAkun(B);
    return hasil.gagal ? 1 : 0;
}

static bool parseSizes(const string &teks, int ukuran[], int &jumlah) {
    jumlah = 0;
    string token;
    istringstream input(teks);
    while (getline(input, token, ',')) {
        if (jumlah >= 20) {
            return false;
        }
        int nilai = 0;
        if (!parseAngka(token.c_str(), nilai) || nilai < 1 || nilai > BATAS_INPUT_SIZE) {
            return false;
        }
        ukuran[jumlah++] = nilai;
    }
    return jumlah > 0;
}

static bool buatSintetis(int n, Akun &A, Akun &B) {
    A.id = -1;
    B.id = -2;
    A.ukuranMinta = n;
    B.ukuranMinta = n;
    A.pola = new (nothrow) int[n];
    if (A.pola == Nil) {
        return false;
    }
    B.pola = new (nothrow) int[n];
    if (B.pola == Nil) {
        hapusAkun(A);
        return false;
    }
    A.panjang = n;
    B.panjang = n;
    for (int i = 0; i < n; i++) {
        A.pola[i] = i;
        B.pola[i] = n + i;
    }
    return true;
}

static int benchmark(const string &sizesText, int batasRekursif) {
    int ukuran[20];
    int jumlah = 0;
    if (!parseSizes(sizesText, ukuran, jumlah) || batasRekursif < 0 ||
        batasRekursif > BATAS_REKURSIF_TOTAL) {
        cout << "{\"success\":false,\"error\":\"Ukuran benchmark atau batas rekursif tidak valid.\"}";
        return 1;
    }

    cout << "{\"success\":true,\"sizes\":[";
    for (int i = 0; i < jumlah; i++) {
        if (i > 0) {
            cout << ',';
        }
        Akun A = {-1, Nil, 0, 0};
        Akun B = {-2, Nil, 0, 0};
        if (!buatSintetis(ukuran[i], A, B)) {
            hapusAkun(A);
            hapusAkun(B);
            cout << "{\"success\":false,\"error\":\"Alokasi data sintetis gagal.\"}";
            return 1;
        }

        int lcsIteratif = -1;
        double waktuIteratif = 0.0;
        bool iteratifSelesai = true;
        for (int ulang = 0; ulang < 5 && iteratifSelesai; ulang++) {
            HasilLCS hasil = ujiLCS(A, B, 1, 0.0);
            if (hasil.gagal || hasil.dilewati) {
                iteratifSelesai = false;
            } else {
                lcsIteratif = hasil.panjangLCS;
                waktuIteratif += hasil.waktuMs;
            }
        }
        if (iteratifSelesai) {
            waktuIteratif /= 5.0;
        } else {
            waktuIteratif = -1.0;
            lcsIteratif = -1;
        }

        bool rekursifSelesai = false;
        bool langkahTercapai = false;
        int lcsRekursif = -1;
        double waktuRekursif = -1.0;
        double waktuBatas = -1.0;
        if (iteratifSelesai && 2 * ukuran[i] <= batasRekursif) {
            double total = 0.0;
            int jumlahSelesai = 0;
            rekursifSelesai = true;
            for (int ulang = 0; ulang < 3 && rekursifSelesai; ulang++) {
                HasilLCS hasil = ujiLCS(A, B, 2, 0.0);
                if (hasil.dilewati) {
                    rekursifSelesai = false;
                    langkahTercapai = true;
                    waktuBatas = hasil.waktuMs;
                } else if (hasil.gagal || hasil.panjangLCS != lcsIteratif) {
                    rekursifSelesai = false;
                } else {
                    lcsRekursif = hasil.panjangLCS;
                    total += hasil.waktuMs;
                    jumlahSelesai++;
                }
            }
            if (rekursifSelesai && jumlahSelesai > 0) {
                waktuRekursif = total / jumlahSelesai;
            }
        }

        cout << "{\"inputSize\":" << ukuran[i]
             << ",\"lcsIterative\":";
        if (lcsIteratif >= 0) cout << lcsIteratif; else cout << "null";
        cout << ",\"iterativeTimeMs\":";
        if (waktuIteratif >= 0.0) cout << fixed << setprecision(6) << waktuIteratif; else cout << "null";
        cout << ",\"lcsRecursive\":";
        if (lcsRekursif >= 0) cout << lcsRekursif; else cout << "null";
        cout << ",\"recursiveTimeMs\":";
        if (waktuRekursif >= 0.0) cout << fixed << setprecision(6) << waktuRekursif; else cout << "null";
        cout << ",\"recursiveTimeToLimitMs\":";
        if (waktuBatas >= 0.0) cout << fixed << setprecision(6) << waktuBatas; else cout << "null";
        cout << ",\"recursiveStatus\":";
        if (!iteratifSelesai) {
            kutipJson("Iteratif gagal");
        } else if (2 * ukuran[i] > batasRekursif) {
            kutipJson("Dilewati: batas ukuran");
        } else if (rekursifSelesai) {
            kutipJson("Selesai");
        } else if (langkahTercapai) {
            kutipJson("Dilewati: batas langkah");
        } else {
            kutipJson("Rekursif gagal");
        }
        cout << '}';
        hapusAkun(A);
        hapusAkun(B);
    }
    cout << "],\"iterations\":{\"iterative\":5,\"recursive\":3},"
         << "\"recursiveElementLimit\":" << batasRekursif
         << ",\"recursiveStepLimit\":" << BATAS_LANGKAH << '}';
    return 0;
}

int main(int argc, char *argv[]) {
    if (argc < 2) {
        cout << "{\"success\":false,\"error\":\"Perintah adapter tidak disebutkan.\"}";
        return 1;
    }
    string operasi = argv[1];
    if (operasi == "accounts" && argc == 3) {
        return daftarAkun(argv[2]);
    }
    if (operasi == "analyze" && argc == 8) {
        int idA = 0;
        int idB = 0;
        int inputSize = 0;
        double threshold = 0.0;
        if (!parseAngka(argv[3], idA) || !parseAngka(argv[4], idB) ||
            !parseAngka(argv[6], inputSize) || !parseDesimal(argv[7], threshold) ||
            inputSize < 1 || inputSize > BATAS_INPUT_SIZE ||
            threshold < 0.0 || threshold > 100.0 ||
            (string(argv[5]) != "iterative" && string(argv[5]) != "recursive")) {
            cout << "{\"success\":false,\"error\":\"Parameter analisis tidak valid.\"}";
            return 1;
        }
        return analisis(argv[2], idA, idB, argv[5], inputSize, threshold);
    }
    if (operasi == "benchmark" && argc == 4) {
        int batas = 0;
        if (!parseAngka(argv[3], batas)) {
            cout << "{\"success\":false,\"error\":\"Batas rekursif tidak valid.\"}";
            return 1;
        }
        return benchmark(argv[2], batas);
    }
    cout << "{\"success\":false,\"error\":\"Perintah adapter tidak dikenal atau argumen tidak lengkap.\"}";
    return 1;
}
