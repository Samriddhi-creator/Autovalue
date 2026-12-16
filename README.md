# AutoValue: Is that used car overpriced?

Enter a used car and its asking price. AutoValue returns an estimated price, an 80% price range, a verdict and the top factors behind the estimate.

**Stack:** Next.js 15, TypeScript, Tailwind CSS, FastAPI, SQLAlchemy, Alembic, PostgreSQL (SQLite locally), scikit-learn, XGBoost.

## Run it locally

You need Python 3.11+ and Node 20+. On macOS, XGBoost also needs `brew install libomp`.

**Terminal 1: backend**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m ml.train                 # about 15-60 seconds
alembic upgrade head               # creates the database tables
uvicorn app.main:app --reload
```

API docs: http://localhost:8000/docs

**Terminal 2: frontend**

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:3000

**Tests**

```bash
cd backend
python -m pytest
```

## Project structure

```
backend/
  data/cardekho.csv      raw dataset
  ml/train.py            cleaning, model comparison, evaluation, saving
  ml/features.py         feature engineering shared by training and serving
  artifacts/             trained model + metrics
  app/main.py            API routes and validation
  app/predictor.py       prediction, price range, SHAP explanations
  app/auth.py            password hashing and JWT
  app/db.py              database tables
  migrations/            Alembic migrations
  tests/                 API tests
frontend/
  app/                   one folder per page
  components/            navbar and valuation form
  lib/api.ts             typed API client
```

## How it works

1. **Data.** About 4,300 CarDekho listings (copy from the public YBI-Foundation/Dataset repo on GitHub). Exact duplicates and extreme values are removed.
2. **Features.** Car age, km, brand, model (first three words of the listing name), fuel, seller, transmission, ownership. Rare categories are grouped.
3. **Target.** `log(price)`, because prices are heavily right-skewed.
4. **Validation.** 20% test split, 5-fold CV on the rest. Encoders and scalers are inside the pipeline, so they are fitted on training folds only.
5. **Price range.** A split-conformal style interval built from out-of-fold residuals. Coverage is checked on the test set.
6. **Explanations.** TreeSHAP values from XGBoost, summed back to the original features. Since the target is logged, each is shown as an approximate percentage effect.

## Results (held-out test set)

| | MAE | RMSE | R² | Median % error |
|---|---|---|---|---|
| Baseline (median of model + year) | ₹1.31 lakh | ₹4.02 lakh | 0.31 | 17.6% |
| XGBoost | ₹1.13 lakh | ₹2.75 lakh | 0.68 | 19.2% |

The 80% range covered 83% of test cars. Note that the simple baseline has a *better median % error*: it is strong on common cars and fails badly on others.

## Known limitations

- Listed prices are not sale prices.
- The data is historical (model years up to 2020) and is not adjusted for today's market.
- No variant-level specs (engine, power, mileage), accident history or city. This is a major reason the range is wide.
- Only brands and models present in the data are accepted.
- SHAP values describe the model's behaviour. They are not causal.
- Auth is portfolio-grade: the JWT is kept in localStorage, and there is no rate limiting, email verification or password reset.

## Deploy

1. **Database:** create a Postgres database (Neon, for example) and copy its connection string.
2. **Backend (Render web service):** root directory `backend`
   - Build: `pip install -r requirements.txt && python -m ml.train`
   - Start: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Env: `DATABASE_URL`, `ENV=production`, `JWT_SECRET` (random, 32+ chars), `CORS_ORIGINS=https://your-app.vercel.app` (no trailing slash)
3. **Frontend (Vercel):** root directory `frontend`, env `NEXT_PUBLIC_API_URL=https://your-api.onrender.com`
