# TA-10: Sistem Rekomendasi Jenis Tanaman Pangan Optimal (KNN)

Implementasi praktikum **Tugas Akhir 10 (TA-10) — Pembelajaran Mesin** berdasarkan rancangan **TP-10**:
- **Nama Mahasiswa:** Atsaal Najwan
- **NIM:** 301240012
- **Kelas / Semester:** 5A / Semester 5
- **Dosen Pengampu:** Mohammad Bayu Anggara, S.Kom., M.Kom.
- **Program Studi:** Teknik Informatika — Fakultas Teknologi Informasi, Universitas Bale Bandung

## Struktur Proyek
- `Crop_recommendation.csv` — Dataset rekomendasi tanaman pangan (2.200 baris, 7 fitur numerik, 22 kelas target, 0 *missing value*).
- `TA10_Sistem_Rekomendasi_Tanaman_Pangan.ipynb` — Notebook lengkap (EDA, `StandardScaler`, KNN `K=5` dengan *Euclidean Distance*, analisis *overfitting/underfitting* K=1 vs K=5 vs K=100, tuning K, Confusion Matrix, Classification Report, simulasi prediksi, dan ekspor model).
- `model/knn_crop_pipeline.joblib` — Pipeline terlatih (`StandardScaler` + `KNeighborsClassifier`).
- `model/model_metadata.json` — Metrik evaluasi dan statistik profil 22 jenis tanaman.
- `app.py` — Server web aplikasi Flask untuk rekomendasi tanaman secara interaktif.
- `templates/index.html`, `static/style.css`, `static/app.js` — Antarmuka web responsif.

## Cara Menjalankan Aplikasi Web
1. Pastikan dependensi terpasang:
   ```bash
   pip install -r requirements.txt
   ```
2. (Opsional jika ingin melatih ulang model) Jalankan notebook `TA10_Sistem_Rekomendasi_Tanaman_Pangan.ipynb`.
3. Jalankan server web Flask:
   ```bash
   python app.py
   ```
4. Buka browser dan akses `http://127.0.0.1:5000`.
