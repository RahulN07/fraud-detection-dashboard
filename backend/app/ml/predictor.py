import os
import numpy as np
import joblib
from typing import Dict, Any
from app.config import settings

FEATURE_COLUMNS = [f"v{i}" for i in range(1, 29)] + ["amount", "time_seconds"]


class FraudPredictor:
    def __init__(self):
        self.rf_model = None
        self.ann_model = None
        self.scaler = None
        self._loaded = False

    def load_models(self):
        print("\n🔍 Loading ML models...")

        print("RF path:", settings.RF_MODEL_PATH)
        print("ANN path:", settings.ANN_MODEL_PATH)
        print("Scaler path:", settings.SCALER_PATH)

        try:
            # 🌲 Load RF
            if os.path.exists(settings.RF_MODEL_PATH):
                self.rf_model = joblib.load(settings.RF_MODEL_PATH)
                print("✅ RF model loaded")
            else:
                print("❌ RF model NOT found")

            # 🧠 Load ANN safely
            try:
                import tensorflow as tf
                if os.path.exists(settings.ANN_MODEL_PATH):
                    self.ann_model = tf.keras.models.load_model(settings.ANN_MODEL_PATH)
                    print("✅ ANN model loaded")
                else:
                    print("❌ ANN model NOT found")
            except Exception as e:
                print(f"❌ ANN load failed: {e}")

            # 📊 Load scaler
            if os.path.exists(settings.SCALER_PATH):
                self.scaler = joblib.load(settings.SCALER_PATH)
                print("✅ Scaler loaded")
            else:
                print("❌ Scaler NOT found")

            self._loaded = True

        except Exception as e:
            print(f"❌ Model loading failed: {e}")
            self._loaded = False

    def _prepare_features(self, data: Dict[str, Any]):
        features = [data.get(col, 0.0) for col in FEATURE_COLUMNS]
        X = np.array(features).reshape(1, -1)

        if self.scaler:
            X = self.scaler.transform(X)

        return X

    def _get_risk_level(self, score: float) -> str:
        if score < 0.2:
            return "LOW"
        elif score < 0.5:
            return "MEDIUM"
        elif score < 0.75:
            return "HIGH"
        return "CRITICAL"

    def predict(self, data: Dict[str, Any]) -> Dict[str, Any]:
        if not self._loaded:
            return self._mock_predict(data.get("amount", 0))

        X = self._prepare_features(data)

        # 🌲 Random Forest (primary model)
        rf_prob = float(self.rf_model.predict_proba(X)[0][1]) if self.rf_model else 0.0
        rf_pred = rf_prob > 0.5

        # 🧠 ANN (secondary model)
        if self.ann_model:
            ann_prob = float(self.ann_model.predict(X, verbose=0)[0][0])
        else:
            ann_prob = rf_prob  # fallback

        ann_pred = ann_prob > 0.7   # stricter threshold

        # 🔥 SMART DECISION SYSTEM
        # Give more weight to RF
        risk_score = (0.7 * rf_prob) + (0.3 * ann_prob)

        if rf_prob > 0.65:
            final_verdict = True
        elif ann_prob > 0.85:
            final_verdict = True
        elif risk_score > 0.7:
            final_verdict = True
        else:
            final_verdict = False

        return {
            "rf_prediction": rf_pred,
            "rf_probability": round(rf_prob, 4),
            "ann_prediction": ann_pred,
            "ann_probability": round(ann_prob, 4),
            "final_verdict": final_verdict,
            "risk_score": round(risk_score, 4),
            "models_agree": rf_pred == ann_pred,
            "risk_level": self._get_risk_level(risk_score),
        }

    def _mock_predict(self, amount: float):
        import random

        base = 0.05
        if amount > 1000:
            base += 0.3
        if amount > 5000:
            base += 0.4

        rf_prob = min(base + random.uniform(-0.05, 0.05), 1)
        ann_prob = min(base + random.uniform(-0.08, 0.08), 1)

        risk_score = (0.7 * rf_prob) + (0.3 * ann_prob)

        final_verdict = (
            rf_prob > 0.65 or
            ann_prob > 0.85 or
            risk_score > 0.7
        )

        return {
            "rf_prediction": rf_prob > 0.5,
            "rf_probability": round(rf_prob, 4),
            "ann_prediction": ann_prob > 0.7,
            "ann_probability": round(ann_prob, 4),
            "final_verdict": final_verdict,
            "risk_score": round(risk_score, 4),
            "models_agree": (rf_prob > 0.5) == (ann_prob > 0.7),
            "risk_level": self._get_risk_level(risk_score),
        }


# ✅ Singleton instance
predictor = FraudPredictor() 