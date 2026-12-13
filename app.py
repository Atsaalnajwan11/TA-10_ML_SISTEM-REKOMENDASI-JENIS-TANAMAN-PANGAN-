import csv
import json
import math
import pathlib
import random
from collections import Counter
from flask import Flask, jsonify, render_template, request

BASE_DIR = pathlib.Path(__file__).resolve().parent
REF_MODEL_PATH = BASE_DIR / "model" / "knn_reference.json"
METADATA_PATH = BASE_DIR / "model" / "model_metadata.json"
DATASET_PATH = BASE_DIR / "Crop_recommendation.csv"

app = Flask(
    __name__,
    template_folder=str(BASE_DIR / "templates"),
    static_folder=str(BASE_DIR / "static"),
)
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0
app.config["TEMPLATES_AUTO_RELOAD"] = True

CROP_INFO = {
    "rice": {
        "nama_id": "Padi",
        "kategori": "Serealia",
        "deskripsi": "Cocok untuk lahan basah dengan curah hujan tinggi (180–300 mm), kelembapan udara tinggi (>80%), dan kandungan Nitrogen cukup tinggi."
    },
    "maize": {
        "nama_id": "Jagung",
        "kategori": "Serealia",
        "deskripsi": "Optimal pada lahan dengan drainase baik, suhu hangat-sedang (18–27°C), pH netral hingga sedikit asam, dan curah hujan sedang."
    },
    "chickpea": {
        "nama_id": "Kacang Arab",
        "kategori": "Kacang-kacangan",
        "deskripsi": "Tumbuh baik di iklim sejuk hingga kering dengan kelembapan rendah (<25%) dan kebutuhan Fosfor serta Kalium tinggi."
    },
    "kidneybeans": {
        "nama_id": "Kacang Merah",
        "kategori": "Kacang-kacangan",
        "deskripsi": "Ideal pada suhu sejuk (15–25°C), kelembapan rendah, pH sedikit asam (5.5–6.0), dan pasokan Fosfor tinggi."
    },
    "pigeonpeas": {
        "nama_id": "Kacang Gude",
        "kategori": "Kacang-kacangan",
        "deskripsi": "Tahan terhadap variasi suhu tropis dengan curah hujan sedang hingga tinggi dan kebutuhan Nitrogen tanah rendah."
    },
    "mothbeans": {
        "nama_id": "Kacang Ngengat",
        "kategori": "Kacang-kacangan",
        "deskripsi": "Sangat tahan kekeringan, cocok untuk wilayah bersuhu panas dengan curah hujan rendah (30–75 mm)."
    },
    "mungbean": {
        "nama_id": "Kacang Hijau",
        "kategori": "Kacang-kacangan",
        "deskripsi": "Optimal pada suhu hangat (27–30°C), kelembapan tinggi (80–90%), dan curah hujan ringan hingga sedang."
    },
    "blackgram": {
        "nama_id": "Kacang Hitam (Urad)",
        "kategori": "Kacang-kacangan",
        "deskripsi": "Cocok untuk suhu hangat (25–35°C) dengan kelembapan sedang (60–70%) dan pH tanah netral."
    },
    "lentil": {
        "nama_id": "Lentil",
        "kategori": "Kacang-kacangan",
        "deskripsi": "Tumbuh optimal di daerah agak kering dengan curah hujan rendah (35–55 mm) dan kandungan Fosfor cukup tinggi."
    },
    "pomegranate": {
        "nama_id": "Delima",
        "kategori": "Buah-buahan",
        "deskripsi": "Membutuhkan kelembapan tinggi, suhu sejuk-hangat (18–25°C), curah hujan teratur (~105 mm), serta kandungan Nitrogen rendah."
    },
    "banana": {
        "nama_id": "Pisang",
        "kategori": "Buah-buahan",
        "deskripsi": "Membutuhkan unsur hara N, P, K yang tinggi secara seimbang, kelembapan 75–85%, dan suhu tropis stabil."
    },
    "mango": {
        "nama_id": "Mangga",
        "kategori": "Buah-buahan",
        "deskripsi": "Optimal pada suhu tropis hangat (27–36°C), kelembapan sedang (~50%), dan curah hujan sekitar 90–100 mm."
    },
    "grapes": {
        "nama_id": "Anggur",
        "kategori": "Buah-buahan",
        "deskripsi": "Membutuhkan kadar Fosfor dan Kalium sangat tinggi (K ~200) dengan kelembapan sekitar 80–84%."
    },
    "watermelon": {
        "nama_id": "Semangka",
        "kategori": "Buah-buahan",
        "deskripsi": "Cocok pada lahan kaya Nitrogen (80–120), suhu 24–27°C, kelembapan tinggi, dan curah hujan rendah-sedang."
    },
    "muskmelon": {
        "nama_id": "Melon / Blewah",
        "kategori": "Buah-buahan",
        "deskripsi": "Optimal pada suhu hangat (27–30°C), kelembapan tinggi (>90%), dan curah hujan sangat rendah (20–30 mm)."
    },
    "apple": {
        "nama_id": "Apel",
        "kategori": "Buah-buahan",
        "deskripsi": "Membutuhkan iklim sejuk (21–24°C), kelembapan tinggi (>90%), serta kandungan Fosfor dan Kalium sangat tinggi."
    },
    "orange": {
        "nama_id": "Jeruk",
        "kategori": "Buah-buahan",
        "deskripsi": "Tumbuh baik dengan kelembapan tinggi (>90%), curah hujan ~110 mm, pH netral hingga sedikit basa, dan hara NPK rendah."
    },
    "papaya": {
        "nama_id": "Pepaya",
        "kategori": "Buah-buahan",
        "deskripsi": "Adaptif di daerah tropis lembap (>90%) dengan suhu hangat hingga panas dan komposisi NPK seimbang."
    },
    "coconut": {
        "nama_id": "Kelapa",
        "kategori": "Perkebunan",
        "deskripsi": "Optimal di wilayah pesisir tropis dengan kelembapan sangat tinggi (90–100%) dan curah hujan tinggi (130–225 mm)."
    },
    "cotton": {
        "nama_id": "Kapas",
        "kategori": "Perkebunan",
        "deskripsi": "Memerlukan kadar Nitrogen tinggi (100–140), suhu 22–26°C, pH netral-basa, dan curah hujan sedang."
    },
    "jute": {
        "nama_id": "Yute (Serat Jute)",
        "kategori": "Perkebunan",
        "deskripsi": "Cocok pada lahan lembap dengan curah hujan tinggi (150–200 mm), suhu ~25°C, dan kandungan NPK seimbang."
    },
    "coffee": {
        "nama_id": "Kopi",
        "kategori": "Perkebunan",
        "deskripsi": "Ideal pada lahan kaya Nitrogen (80–120), kelembapan 50–70%, curah hujan 115–200 mm, dan pH tanah netral."
    }
}

PRESET_SCENARIOS = [
    {
        "id": "sawah_padi",
        "label": "Sawah Tropis Basah (Padi)",
        "values": {"N": 85, "P": 48, "K": 40, "temperature": 23.5, "humidity": 82.0, "ph": 6.5, "rainfall": 230.0}
    },
    {
        "id": "kebun_kopi",
        "label": "Dataran Tinggi Lembap (Kopi)",
        "values": {"N": 102, "P": 28, "K": 30, "temperature": 25.5, "humidity": 58.0, "ph": 6.8, "rainfall": 155.0}
    },
    {
        "id": "lahan_jagung",
        "label": "Lahan Tegalan Subur (Jagung)",
        "values": {"N": 78, "P": 48, "K": 20, "temperature": 22.5, "humidity": 65.0, "ph": 6.2, "rainfall": 85.0}
    },
    {
        "id": "kebun_apel",
        "label": "Iklim Sejuk Kaya Kalium (Apel)",
        "values": {"N": 22, "P": 134, "K": 200, "temperature": 22.6, "humidity": 92.3, "ph": 5.9, "rainfall": 112.5}
    },
    {
        "id": "lahan_kering",
        "label": "Lahan Kering Curah Hujan Rendah",
        "values": {"N": 20, "P": 48, "K": 20, "temperature": 28.5, "humidity": 52.0, "ph": 6.5, "rainfall": 45.0}
    }
]


def load_artifacts():
    if not REF_MODEL_PATH.exists() or not METADATA_PATH.exists():
        raise FileNotFoundError(
            "Artefak model belum ditemukan. Pastikan model/knn_reference.json dan model/model_metadata.json tersedia."
        )
    with open(REF_MODEL_PATH, "r", encoding="utf-8") as f:
        ref = json.load(f)
    with open(METADATA_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    means = ref["scaler_mean"]
    scales = ref["scaler_scale"]
    X_raw = ref["X_train_ref"]
    X_scaled = [
        [(row[j] - means[j]) / scales[j] for j in range(len(means))]
        for row in X_raw
    ]
    ref["X_train_scaled"] = X_scaled
    return ref, metadata


model_ref = None
model_metadata = None
dataset_rows = None


def ensure_loaded():
    global model_ref, model_metadata, dataset_rows
    if model_ref is None or model_metadata is None:
        model_ref, model_metadata = load_artifacts()
    if dataset_rows is None and DATASET_PATH.exists():
        with open(DATASET_PATH, "r", encoding="utf-8") as f:
            dataset_rows = list(csv.DictReader(f))


@app.route("/")
def index():
    ensure_loaded()
    css_mtime = int((BASE_DIR / "static" / "style.css").stat().st_mtime)
    js_mtime = int((BASE_DIR / "static" / "app.js").stat().st_mtime)
    return render_template("index.html", asset_v=f"{css_mtime}-{js_mtime}")


@app.route("/api/info", methods=["GET"])
def api_info():
    ensure_loaded()
    return jsonify({
        "metadata": model_metadata,
        "crop_info": CROP_INFO,
        "presets": PRESET_SCENARIOS
    })


@app.route("/api/random-sample", methods=["GET"])
def api_random_sample():
    ensure_loaded()
    if not dataset_rows:
        return jsonify({"error": "Dataset tidak ditemukan."}), 404
    row = random.choice(dataset_rows)
    return jsonify({
        "values": {
            "N": round(float(row["N"]), 2),
            "P": round(float(row["P"]), 2),
            "K": round(float(row["K"]), 2),
            "temperature": round(float(row["temperature"]), 2),
            "humidity": round(float(row["humidity"]), 2),
            "ph": round(float(row["ph"]), 2),
            "rainfall": round(float(row["rainfall"]), 2),
        },
        "actual_label": str(row["label"]),
        "actual_nama_id": CROP_INFO.get(str(row["label"]), {}).get("nama_id", str(row["label"]))
    })


@app.route("/api/predict", methods=["POST"])
def api_predict():
    ensure_loaded()
    payload = request.get_json(silent=True) or {}
    feature_names = model_ref["feature_names"]

    parsed = {}
    validation_rules = {
        "N": (0, 200),
        "P": (0, 200),
        "K": (0, 250),
        "temperature": (0, 55),
        "humidity": (0, 100),
        "ph": (0, 14),
        "rainfall": (0, 400)
    }

    for feat in feature_names:
        if feat not in payload:
            return jsonify({"error": f"Parameter '{feat}' wajib diisi."}), 400
        try:
            val = float(payload[feat])
        except (TypeError, ValueError):
            return jsonify({"error": f"Parameter '{feat}' harus berupa angka valid."}), 400
        if math.isnan(val) or math.isinf(val):
            return jsonify({"error": f"Parameter '{feat}' tidak valid."}), 400
        lo, hi = validation_rules[feat]
        if val < lo or val > hi:
            return jsonify({"error": f"Parameter '{feat}' harus berada pada rentang {lo} s.d. {hi}."}), 400
        parsed[feat] = val

    # Default K=5 sesuai ketentuan TP-10, opsional uji K lain (1..31 atau 100)
    k_val = payload.get("k", 5)
    try:
        k_val = int(k_val)
    except (TypeError, ValueError):
        return jsonify({"error": "Nilai K harus berupa bilangan bulat."}), 400
    if k_val < 1 or k_val > 100:
        return jsonify({"error": "Nilai K harus antara 1 s.d. 100."}), 400

    means = model_ref["scaler_mean"]
    scales = model_ref["scaler_scale"]
    input_vec = [parsed[feat] for feat in feature_names]
    input_scaled = [(input_vec[j] - means[j]) / scales[j] for j in range(len(feature_names))]

    X_train_scaled = model_ref["X_train_scaled"]
    X_train_raw = model_ref["X_train_ref"]
    y_train_ref = model_ref["y_train_ref"]
    classes = model_ref["classes"]

    # Hitung jarak Euclidean terhadap seluruh titik latih yang telah diskalakan
    dist_pairs = []
    for idx, row_scaled in enumerate(X_train_scaled):
        sq_sum = 0.0
        for j in range(len(input_scaled)):
            diff = input_scaled[j] - row_scaled[j]
            sq_sum += diff * diff
        dist_pairs.append((math.sqrt(sq_sum), idx))

    dist_pairs.sort(key=lambda item: (item[0], item[1]))
    k_nearest = dist_pairs[:k_val]

    vote_counts = Counter(y_train_ref[idx] for _, idx in k_nearest)
    # Ikuti urutan kelas leksikografis scikit-learn saat seri
    pred_label = max(classes, key=lambda cls: vote_counts.get(cls, 0))

    # Top-5 kandidat tanaman
    candidates = []
    for cls in classes:
        votes = vote_counts.get(cls, 0)
        if votes > 0:
            prob = votes / k_val
            info = CROP_INFO.get(cls, {"nama_id": cls.title(), "kategori": "-", "deskripsi": ""})
            candidates.append({
                "label": cls,
                "nama_id": info["nama_id"],
                "kategori": info["kategori"],
                "probability": round(prob * 100, 2),
                "votes": votes
            })
    candidates.sort(key=lambda item: item["probability"], reverse=True)
    top_candidates = candidates[:5]

    # Ambil hingga 10 tetangga terdekat untuk inspeksi (maksimal k_val atau 10)
    show_neighbors = min(k_val, 10)
    neighbors = []
    for rank, (dist, idx) in enumerate(k_nearest[:show_neighbors], start=1):
        row = X_train_raw[idx]
        lbl = y_train_ref[idx]
        neighbors.append({
            "rank": rank,
            "label": lbl,
            "nama_id": CROP_INFO.get(lbl, {}).get("nama_id", lbl),
            "distance": round(float(dist), 4),
            "N": round(float(row[0]), 1),
            "P": round(float(row[1]), 1),
            "K": round(float(row[2]), 1),
            "temperature": round(float(row[3]), 1),
            "humidity": round(float(row[4]), 1),
            "ph": round(float(row[5]), 2),
            "rainfall": round(float(row[6]), 1),
        })

    # Perbandingan dengan profil rata-rata tanaman rekomendasi
    rec_profile = model_metadata["crop_profiles"].get(pred_label, {})
    comparison = []
    for feat in feature_names:
        prof = rec_profile.get(feat, {})
        comparison.append({
            "feature": feat,
            "input": round(parsed[feat], 2),
            "crop_mean": prof.get("mean", 0),
            "crop_min": prof.get("min", 0),
            "crop_max": prof.get("max", 0),
            "in_range": prof.get("min", -1e9) <= parsed[feat] <= prof.get("max", 1e9)
        })

    rec_info = CROP_INFO.get(pred_label, {"nama_id": pred_label.title(), "kategori": "-", "deskripsi": ""})

    return jsonify({
        "prediction": {
            "label": pred_label,
            "nama_id": rec_info["nama_id"],
            "kategori": rec_info["kategori"],
            "deskripsi": rec_info["deskripsi"],
            "confidence": top_candidates[0]["probability"] if top_candidates else 100.0,
            "votes": top_candidates[0]["votes"] if top_candidates else k_val,
            "k": k_val
        },
        "top_candidates": top_candidates,
        "neighbors": neighbors,
        "comparison": comparison
    })


if __name__ == "__main__":
    ensure_loaded()
    app.run(host="127.0.0.1", port=5000, debug=False)
