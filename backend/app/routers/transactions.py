from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from app.database import get_db
from app.models.transaction import Transaction, Prediction
from app.models.user import User
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/transactions", tags=["Transactions"])


@router.get("/")
def list_transactions(
    skip: int = 0,
    limit: int = 50,
    fraud_only: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Transaction, Prediction).outerjoin(
        Prediction, Transaction.transaction_id == Prediction.transaction_id
    )
    if fraud_only is not None:
        query = query.filter(Transaction.is_fraud == fraud_only)

    total = query.count()
    results = query.order_by(Transaction.created_at.desc()).offset(skip).limit(limit).all()

    items = []
    for t, p in results:
        items.append({
            "id": t.id,
            "transaction_id": t.transaction_id,
            "amount": float(t.amount),
            "time_seconds": t.time_seconds,
            "is_fraud": t.is_fraud,
            "risk_score": p.risk_score if p else None,
            "rf_probability": p.rf_probability if p else None,
            "ann_probability": p.ann_probability if p else None,
            "models_agree": p.models_agree if p else None,
            "final_verdict": p.final_verdict if p else None,
            "created_at": t.created_at.isoformat() if t.created_at else None,
            
        })

    return {"total": total, "items": items, "skip": skip, "limit": limit}

@router.get("/my")
def my_transactions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    results = (
        db.query(Transaction, Prediction)
        .outerjoin(Prediction, Transaction.transaction_id == Prediction.transaction_id)
        .filter(Transaction.user_id == current_user.id)
        .order_by(Transaction.created_at.desc())
        .limit(100)
        .all()
    )

    return [
        {
            "id": t.id,
            "transaction_id": t.transaction_id,
            "amount": float(t.amount),
            "time_seconds": t.time_seconds,
            "status": t.status,
            "is_fraud": t.is_fraud,
            "risk_score": p.risk_score if p else 0,
            "final_verdict": p.final_verdict if p else False,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t, p in results
    ]

@router.get("/{transaction_id}")
def get_transaction(
    transaction_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = (
        db.query(Transaction, Prediction)
        .outerjoin(Prediction, Transaction.transaction_id == Prediction.transaction_id)
        .filter(Transaction.transaction_id == transaction_id)
        .first()
    )
    if not result:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Transaction not found")

    t, p = result
    return {
        "transaction": {k: v for k, v in t.__dict__.items() if not k.startswith("_")},
        "prediction": {k: v for k, v in p.__dict__.items() if not k.startswith("_")} if p else None,
    }
