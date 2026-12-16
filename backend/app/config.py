import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./autovalue.db")
for prefix in ("postgres://", "postgresql://"):
    if DATABASE_URL.startswith(prefix):
        DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len(prefix):]
        break
ENV = os.getenv("ENV", "development")
JWT_SECRET = os.getenv("JWT_SECRET", "dev-only-secret-change-me-before-deploying")
if ENV == "production" and (JWT_SECRET.startswith("dev-only") or len(JWT_SECRET) < 32):
    raise RuntimeError("Set JWT_SECRET to a random string of 32+ characters")

CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,"
        "http://127.0.0.1:3000,"
        "https://autovalue-pybz.vercel.app,"
        "https://autovalue-kvqy.vercel.app,"
        "https://autovalue-4qno.vercel.app"
    ).split(",")
    if origin.strip()
]
