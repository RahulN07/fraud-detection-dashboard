from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.transaction import Prediction, Transaction
from app.models.user import User
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/admin", tags=["Admin"])
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


class AdminAction(BaseModel):
    note: str | None = None


def require_admin(user: User):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")


@router.get("/transactions")
def list_admin_transactions(
    db: DatabaseSession,
    current_user: CurrentUser,
    status: str | None = None,
):
    require_admin(current_user)

    query = db.query(Transaction, Prediction).outerjoin(
        Prediction, Transaction.transaction_id == Prediction.transaction_id
    )

    if status:
        query = query.filter(Transaction.status == status)

    results = query.order_by(Transaction.created_at.desc()).limit(100).all()

    return [
        {
            "transaction_id": t.transaction_id,
            "amount": float(t.amount),
            "status": t.status,
            "is_fraud": t.is_fraud,
            "risk_score": p.risk_score if p else 0,
            "rf_probability": p.rf_probability if p else 0,
            "ann_probability": p.ann_probability if p else 0,
            "models_agree": p.models_agree if p else False,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t, p in results
    ]


def update_transaction_status(
    transaction_id: str,
    new_status: str,
    note: str | None,
    db: Session,
    current_user: User,
):
    txn = db.query(Transaction).filter_by(transaction_id=transaction_id).first()

    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")

    txn.status = new_status
    txn.admin_action_by = current_user.id
    txn.admin_action_at = datetime.now(timezone.utc)
    txn.admin_note = note

    db.commit()
    db.refresh(txn)

    return {
        "message": f"Transaction {new_status.lower()}",
        "transaction_id": transaction_id,
        "status": new_status,
    }


@router.post("/transactions/{transaction_id}/approve")
def approve_transaction(
    transaction_id: str,
    payload: AdminAction,
    db: DatabaseSession,
    current_user: CurrentUser,
):
    require_admin(current_user)
    return update_transaction_status(
        transaction_id, "APPROVED", payload.note, db, current_user
    )


@router.post("/transactions/{transaction_id}/block")
def block_transaction(
    transaction_id: str,
    payload: AdminAction,
    db: DatabaseSession,
    current_user: CurrentUser,
):
    require_admin(current_user)
    return update_transaction_status(
        transaction_id, "BLOCKED", payload.note, db, current_user
    )


@router.post("/transactions/{transaction_id}/review")
def review_transaction(
    transaction_id: str,
    payload: AdminAction,
    db: DatabaseSession,
    current_user: CurrentUser,
):
    require_admin(current_user)
    return update_transaction_status(
        transaction_id, "UNDER_REVIEW", payload.note, db, current_user
    )
