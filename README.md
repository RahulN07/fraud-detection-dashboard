# 🛡️ FraudShield — Fraud Detection Analysis Dashboard

Real-time credit card fraud detection using **Random Forest** and **Artificial Neural Network** models, with a FastAPI backend and React dashboard.

---

## 📁 Project Structure

```
fraud-detection/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application entry point
│   │   ├── config.py            # Settings (env vars)
│   │   ├── database.py          # SQLAlchemy engine & session
│   │   ├── models/
│   │   │   ├── user.py          # User ORM model
│   │   │   └── transaction.py   # Transaction, Prediction, Report ORM models
│   │   ├── routers/
│   │   │   ├── auth.py          # /api/auth — login, register, me
│   │   │   ├── predict.py       # /api/predict — run ML inference
│   │   │   ├── analytics.py     # /api/analytics — dashboard, model perf
│   │   │   ├── reports.py       # /api/reports — export CSV
│   │   │   └── transactions.py  # /api/transactions — list, get
│   │   ├── ml/
│   │   │   ├── predictor.py     # FraudPredictor class (RF + ANN inference)
│   │   │   └── train_models.py  # Offline training script
│   │   └── utils/
│   │       └── auth.py          # JWT helpers, password hashing
│   ├── trained_models/          # rf_model.pkl, ann_model.keras, scaler.pkl
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # Router + auth guard
│   │   ├── main.tsx
│   │   ├── index.css            # Tailwind + custom classes
│   │   ├── components/
│   │   │   └── Layout.tsx       # Sidebar navigation
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── PredictionPage.tsx
│   │   │   ├── TransactionsPage.tsx
│   │   │   ├── ModelComparisonPage.tsx
│   │   │   └── ReportsPage.tsx
│   │   └── utils/
│   │       ├── api.ts           # Axios instance + all API calls
│   │       └── AuthContext.tsx  # Auth state (JWT, user)
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
└── database/
    └── schema.sql               # MySQL schema + seed admin user
```

---

## ⚙️ Prerequisites

| Tool | Version |
|------|---------|
| Python | ≥ 3.10 |
| Node.js | ≥ 18 |
| MySQL | ≥ 8.0 |

---

## 🚀 Setup Guide

### 1. Database

```bash
mysql -u root -p < database/schema.sql
```

### 2. Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env .env.local
# Edit .env: set DATABASE_URL, SECRET_KEY

# Run the API server
./venv/Scripts/python.exe -m uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Train Models (optional — skip to use mock predictions)

```bash
# Download dataset from Kaggle:
# https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud
# Place creditcard.csv in backend/data/

cd backend
python -m app.ml.train_models --data data/creditcard.csv --output trained_models
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Dashboard available at: http://localhost:5173

---

## 🔑 Default Credentials

| Field | Value |
|-------|-------|
| Username | `admin` |
| Password | `Admin@123` |

> Change the password immediately after first login in production.

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login (returns JWT) |
| GET | `/api/auth/me` | Current user info |
| POST | `/api/predict/` | Run fraud prediction |
| GET | `/api/predict/history` | Prediction history |
| GET | `/api/analytics/dashboard` | Dashboard KPIs + charts |
| GET | `/api/analytics/model-performance` | RF vs ANN metrics |
| GET | `/api/transactions/` | List transactions |
| GET | `/api/transactions/{id}` | Single transaction detail |
| GET | `/api/reports/` | List generated reports |
| GET | `/api/reports/summary` | Quick stats |
| GET | `/api/reports/export/csv` | Download CSV export |

---

## 🤖 ML Models

### Random Forest
- **Library**: scikit-learn
- **Config**: 100 estimators, balanced class weights, max_depth=20
- **Saved as**: `trained_models/rf_model.pkl`

### Artificial Neural Network
- **Library**: TensorFlow / Keras
- **Architecture**: Dense(128) → BN → Dropout → Dense(64) → BN → Dropout → Dense(32) → Dense(1, sigmoid)
- **Saved as**: `trained_models/ann_model.keras`

### Feature Scaling
- StandardScaler applied to all 30 features (V1–V28, Amount, Time)
- **Saved as**: `trained_models/scaler.pkl`

---

## 📊 Dashboard Features

- **KPIs**: Total transactions, fraud count, fraud rate, total amount
- **Charts**: 7-day trend (line), daily fraud vs genuine (bar), radar model comparison
- **Prediction**: Manual input or Low/Medium/High risk presets
- **Transactions**: Paginated table with risk badges, filter by fraud/genuine
- **Model Comparison**: Radar chart + F1/Precision/Recall/AUC-ROC bars
- **Reports**: CSV export with date filtering, report history

---

## 🔒 Security Notes

- All endpoints (except `/api/auth/login` and `/api/auth/register`) require a valid JWT
- Tokens expire after 60 minutes (configurable)
- Passwords are bcrypt-hashed
- Change `SECRET_KEY` in `.env` before deploying to production





