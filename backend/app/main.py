from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from app.ml.predictor import predictor
from app.routers import analytics, auth, live, predict, reports, transactions


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("\n🚀 Starting application...")

    # DB
    Base.metadata.create_all(bind=engine)
    print("✅ Database ready")

    # Load ML models
    predictor.load_models()

    yield

    print("🔻 Shutdown complete")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Fraud Detection API",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(predict.router)
app.include_router(analytics.router)
app.include_router(reports.router)
app.include_router(transactions.router)
app.include_router(live.router)


@app.get("/")
def root():
    return {"status": "running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"models_loaded": predictor._loaded}