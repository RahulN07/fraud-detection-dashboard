import csv
import io
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.transaction import Prediction, Report, Transaction
from app.models.user import User
from app.utils.auth import get_current_user

router = APIRouter(prefix="/api/reports", tags=["Reports"])
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/")
def list_reports(
    db: DatabaseSession,
    current_user: CurrentUser,
):
    reports = db.query(Report).order_by(Report.created_at.desc()).limit(20).all()
    return reports


@router.get("/export/csv")
def export_csv(
    db: DatabaseSession,
    current_user: CurrentUser,
    date_from: str = Query(None),
    date_to: str = Query(None),
    fraud_only: bool = Query(False),
):

    query = db.query(Transaction, Prediction).outerjoin(
        Prediction, Transaction.transaction_id == Prediction.transaction_id
    )

    # 🔥 FIXED DATE HANDLING
    if date_from:
        try:
            start_date = datetime.strptime(date_from, "%Y-%m-%d").replace(
                tzinfo=timezone.utc
            )
            query = query.filter(Transaction.created_at >= start_date)
        except ValueError:
            pass

    if date_to:
        try:
            # 🔥 IMPORTANT: include full day
            end_date = datetime.strptime(date_to, "%Y-%m-%d").replace(
                tzinfo=timezone.utc
            )
            end_date = end_date.replace(hour=23, minute=59, second=59)

            query = query.filter(Transaction.created_at <= end_date)
        except ValueError:
            pass

    if fraud_only:
        query = query.filter(Transaction.is_fraud == True)

    results = query.order_by(Transaction.created_at.desc()).limit(10000).all()

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(
        [
            "Transaction ID",
            "Amount",
            "Time (s)",
            "Is Fraud",
            "RF Prediction",
            "RF Probability",
            "ANN Prediction",
            "ANN Probability",
            "Final Verdict",
            "Risk Score",
            "Models Agree",
            "Created At",
        ]
    )

    total_fraud = 0

    for t, p in results:
        if t.is_fraud:
            total_fraud += 1

        writer.writerow(
            [
                t.transaction_id,
                float(t.amount),
                t.time_seconds,
                "FRAUD" if t.is_fraud else "GENUINE",
                "FRAUD" if (p and p.rf_prediction) else "GENUINE",
                p.rf_probability if p else "",
                "FRAUD" if (p and p.ann_prediction) else "GENUINE",
                p.ann_probability if p else "",
                "FRAUD" if (p and p.final_verdict) else "GENUINE",
                p.risk_score if p else "",
                "YES" if (p and p.models_agree) else "NO",
                t.created_at.isoformat() if t.created_at else "",
            ]
        )

    report = Report(
        report_name=f"fraud_report_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv",
        report_type="fraud_summary",
        generated_by=current_user.id,
        date_from=date_from,
        date_to=date_to,
        total_transactions=len(results),
        total_fraud=total_fraud,
        fraud_rate=round((total_fraud / len(results) * 100) if results else 0, 2),
    )

    db.add(report)
    db.commit()

    output.seek(0)

    filename = (
        f"fraud_report_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv"
    )

    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/summary")
def get_summary(
    db: DatabaseSession,
    current_user: CurrentUser,
):
    """Quick fraud summary stats."""
    total = db.query(func.count(Transaction.id)).scalar() or 0
    fraud = (
        db.query(func.count(Transaction.id))
        .filter(Transaction.is_fraud == True)
        .scalar()
        or 0
    )
    avg_risk = db.query(func.avg(Prediction.risk_score)).scalar() or 0
    reports_count = db.query(func.count(Report.id)).scalar() or 0

    return {
        "total_transactions": total,
        "total_fraud": fraud,
        "total_genuine": total - fraud,
        "fraud_rate": round((fraud / total * 100) if total > 0 else 0, 2),
        "avg_risk_score": round(float(avg_risk), 4),
        "reports_generated": reports_count,
    }
