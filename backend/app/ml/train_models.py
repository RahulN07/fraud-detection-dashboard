"""
Train Random Forest + ANN for fraud detection
"""

import argparse
import os

# 🔥 Force CPU (fixes TensorFlow crash on Windows)
os.environ["CUDA_VISIBLE_DEVICES"] = "-1"

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler


# ---------------- RF ---------------- #
def train_random_forest(X_train, y_train, X_test, y_test):
    print("\n🌲 Training Random Forest...")

    rf = RandomForestClassifier(
        n_estimators=120,
        max_depth=25,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )

    rf.fit(X_train, y_train)

    y_pred = rf.predict(X_test)
    y_prob = rf.predict_proba(X_test)[:, 1]

    print("\n📊 RF Results:")
    print(classification_report(y_test, y_pred))
    print("AUC:", roc_auc_score(y_test, y_prob))

    return rf


# ---------------- ANN ---------------- #
def train_ann(X_train, y_train, X_test, y_test):
    print("\n➡️ ENTERED ANN FUNCTION")

    try:
        import tensorflow as tf

        # 🔥 FIX 1: Disable oneDNN (important for Windows)
        os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

        print("✅ TensorFlow version:", tf.__version__)

        # 🔥 FIX 2: Force CPU (avoid GPU crash)
        tf.config.set_visible_devices([], 'GPU')

        print("🧠 Building ANN model...")

        model = tf.keras.Sequential([
            tf.keras.layers.Input(shape=(X_train.shape[1],)),
            tf.keras.layers.Dense(128, activation="relu"),
            tf.keras.layers.BatchNormalization(),
            tf.keras.layers.Dropout(0.3),

            tf.keras.layers.Dense(64, activation="relu"),
            tf.keras.layers.BatchNormalization(),
            tf.keras.layers.Dropout(0.2),

            tf.keras.layers.Dense(32, activation="relu"),
            tf.keras.layers.Dropout(0.1),

            tf.keras.layers.Dense(1, activation="sigmoid"),
        ])

        model.compile(
            optimizer="adam",
            loss="binary_crossentropy",
            metrics=["accuracy", tf.keras.metrics.AUC(name="auc")],
        )

        print("📊 Preparing class weights...")
        neg, pos = np.bincount(y_train)
        class_weight = {0: 1.0, 1: neg / pos}

        print("🚀 Starting training...")

        model.fit(
            X_train,
            y_train,
            epochs=10,               # 🔥 reduce first for testing
            batch_size=256,
            validation_split=0.1,
            class_weight=class_weight,
            verbose=2               # 🔥 important (shows logs)
        )

        print("✅ Training completed")

        print("📊 Evaluating ANN...")
        y_prob = model.predict(X_test, verbose=0).flatten()
        y_pred = (y_prob > 0.5).astype(int)

        print(classification_report(y_test, y_pred))
        print("AUC:", roc_auc_score(y_test, y_prob))

        return model

    except (ImportError, ModuleNotFoundError, OSError, RuntimeError, ValueError, TypeError) as e:
        print("❌ ANN TRAINING ERROR:", str(e))
        return None

# ---------------- MAIN ---------------- #
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=str, default="data/creditcard.csv")
    parser.add_argument("--output", type=str, default="trained_models")
    args = parser.parse_args()

    os.makedirs(args.output, exist_ok=True)

    print("\n📂 Loading dataset...")
    df = pd.read_csv(args.data)

    print(f"Rows: {len(df)} | Fraud: {df['Class'].sum()}")

    features = [f"V{i}" for i in range(1, 29)] + ["Amount", "Time"]
    X = df[features].values
    y = df["Class"].values

    # Scale
    scaler = StandardScaler()
    X = scaler.fit_transform(X)

    joblib.dump(scaler, os.path.join(args.output, "scaler.pkl"))
    print("✅ Scaler saved")

    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    # RF
    rf_model = train_random_forest(X_train, y_train, X_test, y_test)
    rf_path = os.path.join(args.output, "rf_model.pkl")
    joblib.dump(rf_model, rf_path)
    print(f"✅ RF saved at {rf_path}")

    # ANN
    print("\n➡️ Calling ANN training...")
    try:
        ann_model = train_ann(X_train, y_train, X_test, y_test)

        ann_path = os.path.join(args.output, "ann_model.keras")
        ann_model.save(ann_path)

        if os.path.exists(ann_path):
            print(f"✅ ANN saved at {ann_path}")
        else:
            print("❌ ANN NOT saved")

    except (ImportError, ModuleNotFoundError, OSError, RuntimeError, ValueError, TypeError) as e:
        print("❌ ANN FAILED:", str(e))
        print("⚠️ Continuing without ANN...")

    print("\n🎉 DONE")


if __name__ == "__main__":
    main()