# AgriSense AI — Tamil Nadu Datasets (Visible View)

Source file: `AgriSense_AI_Tamil_Nadu_Datasets.xlsx` (1,172,447 bytes)

> VS Code cannot display `.xlsx` binary files directly — use this Markdown file, the CSV files in `backend/ml/data/processed/`, or open `View_Datasets.html` in a browser for searchable full tables.

## Summary_Overview (4 rows × 5 cols)

| Sheet | Rows | Period | Coverage | Source |
| --- | --- | --- | --- | --- |
| Tenkasi_Chilli_2025 | 282 | 2025-01-01 to 2025-11-04 | Green Chilli, Tenkasi | Agmarknet (afrin-511/-agrisense-ai-backend) |
| Uzhavar_Sandhai_2025 | 1396 | 2025-08-25 (Snapshot) | 53 crops x 36 TN districts | Official Agmarknet TN Uzhavar Sandhai |
| CEDA_Historical_2020_23 | 46239 | 2020-01-01 to 2023-12-31 | 20 crops x 23 TN districts | CEDA Agrimarket / Agmarknet (cleaned from 164,980 rows) |
| ML_Models_Metrics | 83 | Chronological 80/20 Holdout | 83 trained scikit-learn models | Linear Regression + Ridge Regression |

## ML_Models_Metrics (83 rows × 8 cols)

| Crop | District | Algorithm | Dataset | Days | MAE_Rs_per_Qtl | RMSE_Rs_per_Qtl | R2_Score |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Green Chilli | Tenkasi | Linear Regression | Agmarknet 2025 | 282 | 580.0 | 731.37 | -0.0949 |
| Banana | Theni | Ridge Time-Series | CEDA 2020-2023 | 1007 | 27.72 | 131.55 | -0.159 |
| Black Gram | Ariyalur | Ridge Time-Series | CEDA 2020-2023 | 75 | 369.49 | 482.15 | 0.049 |
| Black Gram | Cuddalore | Ridge Time-Series | CEDA 2020-2023 | 671 | 600.52 | 815.71 | 0.343 |
| Black Gram | Nagapattinam | Ridge Time-Series | CEDA 2020-2023 | 58 | 677.2 | 745.36 | -3.133 |
| Black Gram | Namakkal | Ridge Time-Series | CEDA 2020-2023 | 47 | 2436.48 | 2504.86 | -34.078 |
| Black Gram | Salem | Ridge Time-Series | CEDA 2020-2023 | 49 | 332.53 | 450.15 | -7.97 |
| Black Gram | Thanjavur | Ridge Time-Series | CEDA 2020-2023 | 54 | 4807.4 | 5073.09 | -5.533 |
| Black Gram | Tiruvannamalai | Ridge Time-Series | CEDA 2020-2023 | 188 | 1004.32 | 1415.19 | -0.445 |
| Black Gram | Vellore | Ridge Time-Series | CEDA 2020-2023 | 508 | 900.72 | 1251.03 | -0.114 |
| Black Gram | Villupuram | Ridge Time-Series | CEDA 2020-2023 | 876 | 328.14 | 411.1 | 0.585 |
| Bottle Gourd | Dindigul | Ridge Time-Series | CEDA 2020-2023 | 65 | 103.26 | 123.06 | -2.895 |
| Coconut | Coimbatore | Ridge Time-Series | CEDA 2020-2023 | 1452 | 75.24 | 103.65 | 0.797 |
| Coconut | Dindigul | Ridge Time-Series | CEDA 2020-2023 | 978 | 236.22 | 366.73 | -0.066 |
| Coconut | Erode | Ridge Time-Series | CEDA 2020-2023 | 1283 | 186.19 | 373.01 | 0.128 |
| Coconut | Kanyakumari | Ridge Time-Series | CEDA 2020-2023 | 126 | 451.87 | 529.94 | -0.671 |
| Coconut | Madurai | Ridge Time-Series | CEDA 2020-2023 | 326 | 6.49 | 8.44 | 0.697 |
| Coconut | Namakkal | Ridge Time-Series | CEDA 2020-2023 | 597 | 217.58 | 336.38 | -0.105 |
| Coconut | Salem | Ridge Time-Series | CEDA 2020-2023 | 1133 | 92.47 | 139.77 | -0.128 |
| Coconut | Theni | Ridge Time-Series | CEDA 2020-2023 | 1181 | 158.79 | 286.61 | -0.197 |
| Coconut | Tiruvannamalai | Ridge Time-Series | CEDA 2020-2023 | 84 | 1004.53 | 1225.5 | -0.186 |
| Coconut | Villupuram | Ridge Time-Series | CEDA 2020-2023 | 115 | 180.33 | 210.1 | -0.334 |
| Cotton | Cuddalore | Ridge Time-Series | CEDA 2020-2023 | 560 | 473.95 | 681.17 | 0.323 |
| Cotton | Dindigul | Ridge Time-Series | CEDA 2020-2023 | 164 | 240.06 | 289.7 | -3.445 |
| Cotton | Erode | Ridge Time-Series | CEDA 2020-2023 | 477 | 115.8 | 171.17 | 0.481 |
| Cotton | Madurai | Ridge Time-Series | CEDA 2020-2023 | 1216 | 239.78 | 443.29 | 0.564 |
| Cotton | Nagapattinam | Ridge Time-Series | CEDA 2020-2023 | 246 | 399.39 | 699.63 | 0.81 |
| Cotton | Salem | Ridge Time-Series | CEDA 2020-2023 | 1028 | 214.26 | 288.22 | 0.76 |
| Cotton | Thanjavur | Ridge Time-Series | CEDA 2020-2023 | 181 | 367.0 | 475.78 | 0.67 |
| Cotton | Theni | Ridge Time-Series | CEDA 2020-2023 | 1243 | 307.38 | 436.07 | 0.457 |

*Showing first 30 of 83 rows — open `View_Datasets.html` or Excel to browse all rows.*

## Tenkasi_Chilli_2025 (282 rows × 5 cols)

| Market | Commodity | Arrival_Date | Modal_Price | Price_INR_per_Kg |
| --- | --- | --- | --- | --- |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-04-12 | 3000 | 30 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-06-26 | 6000 | 60 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-08-23 | 5000 | 50 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-08-04 | 6000 | 60 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-07-22 | 7000 | 70 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-10-02 | 6000 | 60 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-04-29 | 3000 | 30 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-03-27 | 3000 | 30 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-06-22 | 7000 | 70 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-01-24 | 5000 | 50 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-08-11 | 6000 | 60 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-09-19 | 6000 | 60 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-02-18 | 4000 | 40 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-04-05 | 3000 | 30 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-05-25 | 5000 | 50 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-01-10 | 6000 | 60 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-07-13 | 5000 | 50 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-06-18 | 6000 | 60 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-03-31 | 3000 | 30 |
| Tenkasi (Uzhavar Sandhai ) | Green Chilli | 2025-10-06 | 7000 | 70 |

*Showing first 20 of 282 rows — open `View_Datasets.html` or Excel to browse all rows.*

## Uzhavar_Sandhai_2025 (1,396 rows × 8 cols)

| Crop | District | Market | Arrival_Date | Min_Price | Max_Price | Modal_Price | Modal_INR_per_Kg |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Amla | Chengalpattu | Thirukalukundram(Uzhavar Sandhai ) | 2025-08-25 | 6000 | 9000 | 8500 | 85.0 |
| Amla | Coimbatore | Pollachi(Uzhavar Sandhai ) | 2025-08-25 | 6000 | 8500 | 8500 | 85.0 |
| Amla | Cuddalore | Cuddalore(Uzhavar Sandhai ) | 2025-08-25 | 9000 | 9000 | 9000 | 90.0 |
| Amla | Dharmapuri | Harur(Uzhavar Sandhai ) | 2025-08-25 | 4800 | 8000 | 5500 | 55.0 |
| Amla | Dindigul | Palani(Uzhavar Sandhai ) | 2025-08-25 | 5000 | 6000 | 6000 | 60.0 |
| Amla | Kallakurichi | Sankarapuram(Uzhavar Sandhai ) | 2025-08-25 | 8000 | 8000 | 8000 | 80.0 |
| Amla | Kanchipuram | Kundrathur(Uzhavar Sandhai ) | 2025-08-25 | 7000 | 8000 | 8000 | 80.0 |
| Amla | Kanyakumari | Vadaseri | 2025-08-25 | 5500 | 6000 | 6000 | 60.0 |
| Amla | Karur | Kulithalai(Uzhavar Sandhai ) | 2025-08-25 | 5500 | 8000 | 8000 | 80.0 |
| Amla | Krishnagiri | Krishnagiri(Uzhavar Sandhai ) | 2025-08-25 | 7000 | 10000 | 9000 | 90.0 |
| Amla | Madurai | Melur(Uzhavar Sandhai ) | 2025-08-25 | 7000 | 8000 | 8000 | 80.0 |
| Amla | Nagapattinam | Nagapattinam(Uzhavar Sandhai ) | 2025-08-25 | 6000 | 6000 | 6000 | 60.0 |
| Amla | Namakkal | Kumarapalayam(Uzhavar Sandhai ) | 2025-08-25 | 6000 | 8500 | 7000 | 70.0 |
| Amla | Nilgiris | Udhagamandalam(Uzhavar Sandhai ) | 2025-08-25 | 7500 | 8000 | 8000 | 80.0 |
| Amla | Ranipet | Ranipettai(Uzhavar Sandhai ) | 2025-08-25 | 8000 | 8000 | 8000 | 80.0 |
| Amla | Salem | Mettur(Uzhavar Sandhai ) | 2025-08-25 | 5000 | 7000 | 6500 | 65.0 |
| Amla | Tenkasi | Tenkasi(Uzhavar Sandhai ) | 2025-08-25 | 5000 | 5000 | 5000 | 50.0 |
| Amla | Thanjavur | Kumbakonam (Uzhavar Sandhai ) | 2025-08-25 | 8000 | 8000 | 8000 | 80.0 |
| Amla | Theni | Theni(Uzhavar Sandhai ) | 2025-08-25 | 6000 | 6000 | 6000 | 60.0 |
| Amla | Thoothukudi | Tuticorin(Uzhavar Sandhai ) | 2025-08-25 | 6500 | 7000 | 7000 | 70.0 |

*Showing first 20 of 1,396 rows — open `View_Datasets.html` or Excel to browse all rows.*

## CEDA_Historical_2020_23 (46,239 rows × 5 cols)

| Crop | District | Arrival_Date | Modal_Price | Price_INR_per_Kg |
| --- | --- | --- | --- | --- |
| Ash Gourd | Erode | 2023-11-10 | 350.0 | 3.5 |
| Ash Gourd | Erode | 2023-11-21 | 275.0 | 2.75 |
| Banana | Erode | 2023-09-20 | 2900.0 | 29.0 |
| Banana | Erode | 2023-09-26 | 5125.0 | 51.25 |
| Banana | Erode | 2023-09-28 | 3000.0 | 30.0 |
| Banana | Erode | 2023-10-04 | 2300.0 | 23.0 |
| Banana | Erode | 2023-10-05 | 3325.0 | 33.25 |
| Banana | Erode | 2023-10-10 | 3600.0 | 36.0 |
| Banana | Erode | 2023-10-12 | 3575.0 | 35.75 |
| Banana | Erode | 2023-10-17 | 2325.0 | 23.25 |
| Banana | Erode | 2023-10-19 | 2850.0 | 28.5 |
| Banana | Erode | 2023-10-26 | 2350.0 | 23.5 |
| Banana | Erode | 2023-10-27 | 2100.0 | 21.0 |
| Banana | Erode | 2023-10-31 | 2900.0 | 29.0 |
| Banana | Erode | 2023-11-01 | 3125.0 | 31.25 |
| Banana | Erode | 2023-11-09 | 2275.0 | 22.75 |
| Banana | Erode | 2023-11-16 | 2125.0 | 21.25 |
| Banana | Erode | 2023-11-20 | 2100.0 | 21.0 |
| Banana | Erode | 2023-11-23 | 1375.0 | 13.75 |
| Banana | Erode | 2023-11-27 | 1950.0 | 19.5 |

*Showing first 20 of 46,239 rows — open `View_Datasets.html` or Excel to browse all rows.*
