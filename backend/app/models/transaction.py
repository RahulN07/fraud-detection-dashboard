from sqlalchemy import DECIMAL, TIMESTAMP, Boolean, Column, Float, Integer, String
from sqlalchemy.sql import func

from app.database import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(100), unique=True, nullable=False, index=True)
    v1 = Column(Float)
    v2 = Column(Float)
    v3 = Column(Float)
    v4 = Column(Float)
    v5 = Column(Float)
    v6 = Column(Float)
    v7 = Column(Float)
    v8 = Column(Float)
    v9 = Column(Float)
    v10 = Column(Float)
    v11 = Column(Float)
    v12 = Column(Float)
    v13 = Column(Float)
    v14 = Column(Float)
    v15 = Column(Float)
    v16 = Column(Float)
    v17 = Column(Float)
    v18 = Column(Float)
    v19 = Column(Float)
    v20 = Column(Float)
    v21 = Column(Float)
    v22 = Column(Float)
    v23 = Column(Float)
    v24 = Column(Float)
    v25 = Column(Float)
    v26 = Column(Float)
    v27 = Column(Float)
    v28 = Column(Float)
    amount = Column(DECIMAL(15, 2), default=0.00)
    time_seconds = Column(Float, default=0)
    is_fraud = Column(Boolean, default=False)
    created_at = Column(TIMESTAMP, server_default=func.now())


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(100), nullable=False, index=True)
    rf_prediction = Column(Boolean, nullable=False)
    rf_probability = Column(Float, nullable=False)
    ann_prediction = Column(Boolean, nullable=False)
    ann_probability = Column(Float, nullable=False)
    final_verdict = Column(Boolean, nullable=False)
    risk_score = Column(Float, nullable=False)
    models_agree = Column(Boolean, nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    report_name = Column(String(255), nullable=False)
    report_type = Column(String(50), default="fraud_summary")
    generated_by = Column(Integer, nullable=False)
    date_from = Column(String(20), nullable=True)
    date_to = Column(String(20), nullable=True)
    total_transactions = Column(Integer, default=0)
    total_fraud = Column(Integer, default=0)
    fraud_rate = Column(Float, default=0.0)
    file_path = Column(String(500), nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
