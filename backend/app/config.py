import os
from pydantic_settings import BaseSettings
from typing import List

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 👆 IMPORTANT CHANGE (go 2 levels up)


class Settings(BaseSettings):
    APP_NAME: str = "Fraud Detection API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    DATABASE_URL: str = "mysql+pymysql://root:password@localhost:3306/fraud_detection"

    SECRET_KEY: str = "change-this-secret-key-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # ✅ CORRECT ABSOLUTE PATH
    RF_MODEL_PATH: str = os.path.join(BASE_DIR, "trained_models", "rf_model.pkl")
    ANN_MODEL_PATH: str = os.path.join(BASE_DIR, "trained_models", "ann_model.keras")
    SCALER_PATH: str = os.path.join(BASE_DIR, "trained_models", "scaler.pkl")

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

    class Config:
        env_file = ".env"


settings = Settings()