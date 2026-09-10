import io
import uuid
from typing import Annotated

import pandas as pd
from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.ml.predictor import predictor
from app.models.transaction import Prediction, Transaction
from app.models.user import User
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/predict", tags=["Prediction"])
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
BatchFile = Annotated[UploadFile, File(...)]


class TransactionInput(BaseModel):
    v1: float = 0.0
    v2: float = 0.0
    v3: float = 0.0
    v4: float = 0.0
    v5: float = 0.0
    v6: float = 0.0
    v7: float = 0.0
    v8: float = 0.0
    v9: float = 0.0
    v10: float = 0.0
    v11: float = 0.0
    v12: float = 0.0
    v13: float = 0.0
    v14: float = 0.0
    v15: float = 0.0
    v16: float = 0.0
    v17: float = 0.0
    v18: float = 0.0
    v19: float = 0.0
    v20: float = 0.0
    v21: float = 0.0
    v22: float = 0.0
    v23: float = 0.0
    v24: float = 0.0
    v25: float = 0.0
    v26: float = 0.0
    v27: float = 0.0
    v28: float = 0.0
    amount: float = 100.0
    time_seconds: float = 0.0
    transaction_id: str | None = None


@router.post("/")
def predict(
    payload: TransactionInput,
    db: DatabaseSession,
    current_user: CurrentUser,
):
    transaction_id = payload.transaction_id or str(uuid.uuid4())

    result = predictor.predict(payload.dict())

    transaction = Transaction(
        transaction_id=transaction_id,
        **{k: v for k, v in payload.dict().items() if k != "transaction_id"},
        is_fraud=result["final_verdict"],
    )
    db.add(transaction)
    db.flush()

    prediction = Prediction(
        transaction_id=transaction_id,
        rf_prediction=result["rf_prediction"],
        rf_probability=result["rf_probability"],
        ann_prediction=result["ann_prediction"],
        ann_probability=result["ann_probability"],
        final_verdict=result["final_verdict"],
        risk_score=result["risk_score"],
        models_agree=result["models_agree"],
    )
    db.add(prediction)

    db.commit()

    return {
        "transaction_id": transaction_id,
        "verdict_label": "🚨 FRAUD" if result["final_verdict"] else "✅ GENUINE",
        **result,
    }


# ✅ BATCH UPLOAD (MAIN FEATURE)
@router.post("/batch-upload")
async def batch_upload(file: BatchFile):
    content = await file.read()

    df = pd.read_csv(io.BytesIO(content))

    # 🔥 VERY IMPORTANT (prevents freezing)
    df = df.head(1000)

    results = []

    for _, row in df.iterrows():
        data = row.to_dict()
        result = predictor.predict(data)

        results.append(
            {
                "transaction_id": str(uuid.uuid4()),
                "amount": data.get("Amount", 0),
                "risk_score": result["risk_score"],
                "risk_level": result["risk_level"],
                "final_verdict": result["final_verdict"],
            }
        )

    total = len(results)
    fraud = sum(1 for r in results if r["final_verdict"])

    return {
        "total": total,
        "fraud": fraud,
        "fraud_rate": round((fraud / total) * 100, 2),
        "results": results,
    }


class SamplePredictRequest(BaseModel):
    risk_type: str


@router.post("/sample")
def predict_sample(
    payload: SamplePredictRequest,
    db: DatabaseSession,
    current_user: CurrentUser,
):
    df = pd.read_csv("data/creditcard.csv")

    if payload.risk_type == "high":
        sample = df[df["Class"] == 1].sample(1)
    elif payload.risk_type == "medium":
        sample = df[(df["Amount"] > 500) & (df["Class"] == 0)].sample(1)
    else:
        sample = df[df["Class"] == 0].sample(1)

    row = sample.iloc[0]
    transaction_id = str(uuid.uuid4())

    transaction_data = {
        **{f"v{i}": float(row[f"V{i}"]) for i in range(1, 29)},
        "amount": float(row["Amount"]),
        "time_seconds": float(row["Time"]),
        "transaction_id": transaction_id,
    }

    result = predictor.predict(transaction_data)

    transaction = Transaction(
        transaction_id=transaction_id,
        **{k: v for k, v in transaction_data.items() if k != "transaction_id"},
        is_fraud=result["final_verdict"],
    )
    db.add(transaction)
    db.flush()

    prediction = Prediction(
        transaction_id=transaction_id,
        rf_prediction=result["rf_prediction"],
        rf_probability=result["rf_probability"],
        ann_prediction=result["ann_prediction"],
        ann_probability=result["ann_probability"],
        final_verdict=result["final_verdict"],
        risk_score=result["risk_score"],
        models_agree=result["models_agree"],
    )
    db.add(prediction)
    db.commit()

    return {
        "transaction_id": transaction_id,
        "verdict_label": "🚨 FRAUD" if result["final_verdict"] else "✅ GENUINE",
        **result,
    }
