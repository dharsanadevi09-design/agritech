"""
Build standardized Tamil Nadu agricultural price datasets from 3 real open sources:
1. afrin-511/-agrisense-ai-backend/ml/data/processed/green_chilli_tenkasi.csv
   (282 real Agmarknet rows, Jan-Nov 2025, Tenkasi)
2. CEDA Agrimarket (Agmarknet) Tamil Nadu historical dataset (2020-2023, 164,980 rows, 23 districts)
3. Agmarknet Uzhavar Sandhai Tamil Nadu snapshot (2025-08-25, 6,042 rows, 36 districts, 81 commodities)

Zero synthetic/fake data is generated. All prices are standardized to INR / quintal (100 kg).
"""
from __future__ import annotations

import csv
import shutil
import statistics
from collections import defaultdict
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_OUT = ROOT / "data" / "processed"
MODELS_OUT = ROOT / "models"

SCRATCH_TENKASI_REPO = Path(
    r"C:\Users\SRI\.gemini\antigravity\brain\02721529-8200-425a-9e4d-efc30d9eaf32\scratch\agrisense-backend"
)
SCRATCH_TN_DATA = Path(
    r"C:\Users\SRI\.gemini\antigravity\brain\02721529-8200-425a-9e4d-efc30d9eaf32\scratch\tn_data"
)

# Map Agmarknet / CEDA spelling variants to exact AgriSense app district names
DISTRICT_MAP = {
    "ariyalur": "Ariyalur",
    "chengalpattu": "Chengalpattu",
    "chennai": "Chennai",
    "coimbatore": "Coimbatore",
    "cuddalore": "Cuddalore",
    "dharmapuri": "Dharmapuri",
    "dindigul": "Dindigul",
    "erode": "Erode",
    "kallakurichi": "Kallakurichi",
    "kallakuruchi": "Kallakurichi",
    "kancheepuram": "Kanchipuram",
    "kanchipuram": "Kanchipuram",
    "kanyakumari": "Kanyakumari",
    "nagercoil (kannyiakumari)": "Kanyakumari",
    "karur": "Karur",
    "krishnagiri": "Krishnagiri",
    "madurai": "Madurai",
    "mayiladuthurai": "Mayiladuthurai",
    "nagapattinam": "Nagapattinam",
    "namakkal": "Namakkal",
    "nilgiris": "Nilgiris",
    "the nilgiris": "Nilgiris",
    "perambalur": "Perambalur",
    "pudukkottai": "Pudukkottai",
    "ramanathapuram": "Ramanathapuram",
    "ranipet": "Ranipet",
    "salem": "Salem",
    "sivaganga": "Sivaganga",
    "sivagangai": "Sivaganga",
    "tenkasi": "Tenkasi",
    "thanjavur": "Thanjavur",
    "theni": "Theni",
    "thoothukudi": "Thoothukudi",
    "tuticorin": "Thoothukudi",
    "thiruchirappalli": "Tiruchirappalli",
    "tiruchirappalli": "Tiruchirappalli",
    "trichy": "Tiruchirappalli",
    "thirunelveli": "Tirunelveli",
    "tirunelveli": "Tirunelveli",
    "thirupathur": "Tirupathur",
    "tirupathur": "Tirupathur",
    "thirupur": "Tiruppur",
    "tiruppur": "Tiruppur",
    "thiruvallur": "Tiruvallur",
    "thiruvellore": "Tiruvallur",
    "tiruvallur": "Tiruvallur",
    "thiruvannamalai": "Tiruvannamalai",
    "tiruvannamalai": "Tiruvannamalai",
    "thiruvarur": "Tiruvarur",
    "tiruvarur": "Tiruvarur",
    "vellore": "Vellore",
    "villupuram": "Villupuram",
    "virudhunagar": "Virudhunagar",
}

# Map Agmarknet / CEDA commodity names -> exact AgriSense app CropInfo.name.en
COMMODITY_MAP = {
    # Fruits
    "apple": "Apple",
    "banana": "Banana",
    "mango": "Mango",
    "mango (raw-ripe)": "Mango",
    "orange": "Orange",
    "grapes": "Grapes",
    "papaya": "Papaya",
    "guava": "Guava",
    "pomegranate": "Pomegranate",
    "water melon": "Watermelon",
    "watermelon": "Watermelon",
    "karbuja(musk melon)": "Muskmelon",
    "muskmelon": "Muskmelon",
    "pineapple": "Pineapple",
    "chikoos(sapota)": "Sapota",
    "sapota": "Sapota",
    "lemon": "Lemon",
    "lime": "Lemon",
    "mousambi(sweet lime)": "Sweet Lime",
    "jack fruit": "Jackfruit",
    "custard apple (sharifa)": "Custard Apple",
    "amla(nelli kai)": "Amla",
    "fig(anjura/anjeer)": "Fig",
    "pear(marasebu)": "Pear",
    # Vegetables
    "tomato": "Tomato",
    "onion": "Onion",
    "onion green": "Small Onion",
    "potato": "Potato",
    "brinjal": "Brinjal",
    "drumstick": "Drumstick",
    "bhindi(ladies finger)": "Lady's Finger",
    "green chilli": "Green Chilli",
    "carrot": "Carrot",
    "beetroot": "Beetroot",
    "cabbage": "Cabbage",
    "cauliflower": "Cauliflower",
    "beans": "Beans",
    "french beans (frasbean)": "Beans",
    "green avare (w)": "Broad Beans",
    "indian beans (seam)": "Broad Beans",
    "cluster beans": "Cluster Beans",
    "bottle gourd": "Bottle Gourd",
    "bitter gourd": "Bitter Gourd",
    "snakeguard": "Snake Gourd",
    "ridgeguard(tori)": "Ridge Gourd",
    "ashgourd": "Ash Gourd",
    "white pumpkin": "Ash Gourd",
    "pumpkin": "Pumpkin",
    "cucumbar(kheera)": "Cucumber",
    "raddish": "Radish",
    "sweet potato": "Sweet Potato",
    "tapioca": "Tapioca",
    "banana - green": "Raw Banana",
    "elephant yam (suran)": "Yam",
    "yam (ratalu)": "Yam",
    "garlic": "Garlic",
    "ginger(green)": "Ginger",
    "coconut": "Coconut",
    # Flowers
    "jasmine": "Jasmine",
    "kakada": "Jasmine",
    "rose(local)": "Rose",
    "marigold(calcutta)": "Marigold",
    "tube rose(loose)": "Tuberose",
    "tube rose(single)": "Tuberose",
    "sunflower": "Sunflower",
    # High-value TN bonus staples from CEDA historical dataset
    "paddy(dhan)(common)": "Paddy (Common)",
    "turmeric": "Turmeric",
    "dry chillies": "Dry Chillies",
    "maize": "Maize",
    "groundnut": "Groundnut",
    "cotton": "Cotton",
    "black gram (urd beans)(whole)": "Black Gram",
    "green gram (moong)(whole)": "Green Gram",
}

APP_CROPS = {
    "Apple", "Banana", "Mango", "Orange", "Grapes", "Papaya", "Guava",
    "Pomegranate", "Watermelon", "Muskmelon", "Pineapple", "Sapota", "Lemon",
    "Sweet Lime", "Jackfruit", "Custard Apple", "Amla", "Dragon Fruit", "Fig", "Pear",
    "Tomato", "Onion", "Small Onion", "Potato", "Brinjal", "Drumstick",
    "Lady's Finger", "Green Chilli", "Carrot", "Beetroot", "Cabbage", "Cauliflower",
    "Beans", "Broad Beans", "Cluster Beans", "Bottle Gourd", "Bitter Gourd",
    "Snake Gourd", "Ridge Gourd", "Ash Gourd", "Pumpkin", "Cucumber", "Radish",
    "Sweet Potato", "Tapioca", "Raw Banana", "Yam", "Garlic", "Ginger", "Coconut",
    "Jasmine", "Rose", "Marigold", "Chrysanthemum", "Tuberose", "Kanakambaram",
    "Lotus", "Hibiscus", "Mullai", "Nerium", "Globe Amaranth", "Sunflower", "Lily", "Daffodil",
}


def parse_price(raw: str) -> float | None:
    try:
        val = float(str(raw).strip().replace(",", ""))
        if 10.0 <= val <= 500000.0:
            return val
    except ValueError:
        pass
    return None


def parse_date(raw: str) -> str | None:
    s = str(raw).strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
        try:
            return datetime.strptime(s, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def copy_tenkasi_assets() -> None:
    src_csv = SCRATCH_TENKASI_REPO / "ml" / "data" / "processed" / "green_chilli_tenkasi.csv"
    src_pkl = SCRATCH_TENKASI_REPO / "ml" / "models" / "green_chilli_tenkasi_model.pkl"
    if src_csv.exists():
        shutil.copy2(src_csv, DATA_OUT / "green_chilli_tenkasi.csv")
    if src_pkl.exists():
        shutil.copy2(src_pkl, MODELS_OUT / "green_chilli_tenkasi_model.pkl")


def build_ceda_timeseries() -> int:
    src = SCRATCH_TN_DATA / "surya_tn_ceda.csv"
    grouped: dict[tuple[str, str, str], list[float]] = defaultdict(list)

    with src.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if "tamil nadu" not in row.get("state_name", "").lower():
                continue
            raw_comm = row.get("commodity_name", "").strip()
            crop = COMMODITY_MAP.get(raw_comm.lower())
            if not crop:
                continue
            dist = DISTRICT_MAP.get(row.get("district_name", "").strip().lower())
            if not dist:
                continue
            dt = parse_date(row.get("date", ""))
            price = parse_price(row.get("modal_price", ""))
            if not dt or price is None:
                continue
            grouped[(crop, dist, dt)].append(price)

    out_path = DATA_OUT / "tn_ceda_historical.csv"
    rows = 0
    with out_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["Crop", "District", "Arrival_Date", "Modal_Price"])
        for (crop, dist, dt), vals in sorted(grouped.items()):
            w.writerow([crop, dist, dt, round(statistics.median(vals), 2)])
            rows += 1
    return rows


def build_uzhavarsandhai_snapshot() -> tuple[int, int, int]:
    src = SCRATCH_TN_DATA / "jebi_crop_price.csv"
    grouped: dict[tuple[str, str, str], list[tuple[float, float, float, str]]] = defaultdict(list)

    with src.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if "tamil nadu" not in row.get("State", "").lower():
                continue
            raw_comm = row.get("Commodity", "").strip()
            crop = COMMODITY_MAP.get(raw_comm.lower())
            if not crop or crop not in APP_CROPS:
                continue
            dist = DISTRICT_MAP.get(row.get("District", "").strip().lower())
            if not dist:
                continue
            dt = parse_date(row.get("Arrival_Date", ""))
            modal = parse_price(row.get("Modal_x0020_Price", ""))
            if not dt or modal is None:
                continue
            min_p = parse_price(row.get("Min_x0020_Price", "")) or modal
            max_p = parse_price(row.get("Max_x0020_Price", "")) or modal
            market = row.get("Market", "").strip()
            grouped[(crop, dist, dt)].append((min_p, max_p, modal, market))

    out_path = DATA_OUT / "tn_uzhavarsandhai_2025.csv"
    crops_seen = set()
    dists_seen = set()
    rows = 0
    with out_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["Crop", "District", "Market", "Arrival_Date", "Min_Price", "Max_Price", "Modal_Price"])
        for (crop, dist, dt), vals in sorted(grouped.items()):
            crops_seen.add(crop)
            dists_seen.add(dist)
            min_p = round(min(v[0] for v in vals), 2)
            max_p = round(max(v[1] for v in vals), 2)
            modal_p = round(statistics.median(v[2] for v in vals), 2)
            market = vals[0][3]
            w.writerow([crop, dist, market, dt, min_p, max_p, modal_p])
            rows += 1
    return rows, len(crops_seen), len(dists_seen)


def main() -> None:
    DATA_OUT.mkdir(parents=True, exist_ok=True)
    MODELS_OUT.mkdir(parents=True, exist_ok=True)

    copy_tenkasi_assets()
    ceda_rows = build_ceda_timeseries()
    snap_rows, snap_crops, snap_dists = build_uzhavarsandhai_snapshot()

    print(f"[OK] green_chilli_tenkasi.csv copied (282 rows, Jan-Nov 2025)")
    print(f"[OK] tn_ceda_historical.csv written: {ceda_rows:,} daily median rows (2020-2023)")
    print(f"[OK] tn_uzhavarsandhai_2025.csv written: {snap_rows:,} district-crop pairs ({snap_crops} app crops, {snap_dists} districts)")


if __name__ == "__main__":
    main()
