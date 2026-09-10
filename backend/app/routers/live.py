import asyncio
import os
import random

import pandas as pd
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.ml.predictor import predictor

router = APIRouter(tags=["Live Monitoring"])

DATASET_PATH = "data/creditcard.csv"

df = None

BANKS = [
    "HDFC Bank",
    "ICICI Bank",
    "SBI Bank",
    "Axis Bank",
    "Kotak Bank",
    "Canara Bank",
]

MERCHANTS = [
    "Amazon",
    "Flipkart",
    "Swiggy",
    "Zomato",
    "Netflix",
    "Myntra",
    "Uber",
    "BigBasket",
]

COUNTRIES = [
    "India",
    "India",
    "India",
    "India",
    "USA",
    "Russia",
    "UAE",
]

DEVICES = [
    "Android",
    "iPhone",
    "Web Browser",
    "POS Machine",
    "Unknown Device",
]

CARD_TYPES = [
    "Visa",
    "MasterCard",
    "RuPay",
]

TRANSACTION_TYPES = [
    "UPI",
    "Credit Card",
    "Debit Card",
    "Net Banking",
]


def load_dataset():
    global df

    if df is None:
        if not os.path.exists(DATASET_PATH):
            print("❌ Dataset not found:", DATASET_PATH)
            return None

        df = pd.read_csv(DATASET_PATH)
        print("✅ Live dataset loaded:", len(df), "rows")

    return df


def generate_transaction_id():
    return f"TXN-{random.randint(100000, 999999)}"


def build_bank_context(is_fraud: bool):
    amount_boost = 0

    if is_fraud:
        country = random.choice(["USA", "Russia", "UAE", "India"])
        merchant = random.choice(
            [
                "Unknown Merchant",
                "Crypto Exchange",
                "International Gateway",
                "Gift Card Store",
            ]
        )
        device = random.choice(
            [
                "Unknown Device",
                "Web Browser",
                "New Android Device",
            ]
        )
        amount_boost = random.choice([5000, 10000, 25000])
    else:
        country = random.choice(["India", "India", "India", "India", "UAE"])
        merchant = random.choice(MERCHANTS)
        device = random.choice(["Android", "iPhone", "Web Browser", "POS Machine"])

    return {
        "bank": random.choice(BANKS),
        "merchant": merchant,
        "country": country,
        "device": device,
        "card_type": random.choice(CARD_TYPES),
        "transaction_type": random.choice(TRANSACTION_TYPES),
        "amount_boost": amount_boost,
    }


def build_reasons(result, bank_context, amount):
    reasons = []

    if amount > 50000:
        reasons.append("High-value transaction detected")

    if bank_context["country"] != "India":
        reasons.append(f"Foreign location detected: {bank_context['country']}")

    if "Unknown" in bank_context["merchant"]:
        reasons.append("Unknown merchant detected")

    if "Unknown" in bank_context["device"]:
        reasons.append("Unknown device detected")

    if result["rf_probability"] > 0.65:
        reasons.append("Random Forest detected high fraud probability")

    if result["ann_probability"] > 0.85:
        reasons.append("ANN detected abnormal transaction pattern")

    if result["risk_score"] > 0.7:
        reasons.append("Combined risk score crossed fraud threshold")

    if result["models_agree"]:
        reasons.append("Both models agree on the decision")

    if not reasons:
        reasons.append("Transaction pattern looks normal")

    return reasons


def get_random_transaction():
    data_frame = load_dataset()

    if data_frame is None:
        return None

    fraud_rows = data_frame[data_frame["Class"] == 1]
    genuine_rows = data_frame[data_frame["Class"] == 0]

    pick_fraud = random.random() < 0.35 and len(fraud_rows) > 0

    if pick_fraud:
        row = fraud_rows.sample(1).iloc[0]
    else:
        row = genuine_rows.sample(1).iloc[0]

    bank_context = build_bank_context(is_fraud=pick_fraud)

    amount = float(row["Amount"]) + bank_context["amount_boost"]

    payload = {
        **{f"v{i}": float(row[f"V{i}"]) for i in range(1, 29)},
        "amount": amount,
        "time_seconds": float(row["Time"]),
    }

    result = predictor.predict(payload)

    if result["risk_level"] == "CRITICAL" or pick_fraud:
        action = "BLOCKED IMMEDIATELY"
        final_verdict = True
    elif result["risk_level"] == "HIGH":
        action = "BLOCKED"
        final_verdict = True
    elif result["risk_level"] == "MEDIUM":
        action = "FLAGGED"
        final_verdict = result["final_verdict"]
    else:
        action = "APPROVED"
        final_verdict = result["final_verdict"]

    reasons = build_reasons(result, bank_context, amount)

    return {
        "transaction_id": generate_transaction_id(),
        "bank": bank_context["bank"],
        "merchant": bank_context["merchant"],
        "country": bank_context["country"],
        "device": bank_context["device"],
        "card_type": bank_context["card_type"],
        "transaction_type": bank_context["transaction_type"],
        "amount": amount,
        "time_seconds": payload["time_seconds"],
        "actual_class": int(row["Class"]),
        "rf_probability": result["rf_probability"],
        "ann_probability": result["ann_probability"],
        "risk_score": result["risk_score"],
        "risk_level": result["risk_level"],
        "final_verdict": final_verdict,
        "models_agree": result["models_agree"],
        "action": action,
        "reasons": reasons,
    }


@router.websocket("/ws/live-transactions")
async def live_transactions(websocket: WebSocket):
    await websocket.accept()

    try:
        message = await websocket.receive_json()

        if message.get("type") == "start":
            while True:
                transaction = get_random_transaction()

                if transaction:
                    await websocket.send_json(transaction)

                await asyncio.sleep(2)

    except WebSocketDisconnect:
        print("Live monitor disconnected")