"""Evaluate an already-selected artifact on an independent labelled dataset."""

import argparse
import json
from pathlib import Path

import joblib
from sklearn.metrics import accuracy_score, brier_score_loss, confusion_matrix, f1_score, precision_score, recall_score

from .schema import TARGET, model_columns
from .validation import load_and_validate


def evaluate(model_path: str, dataset_path: str) -> dict:
    frame, report = load_and_validate(dataset_path)
    schema_path = Path(model_path).with_name("feature_schema.json")
    features = json.loads(schema_path.read_text())["features"] if schema_path.exists() else model_columns(list(frame.columns))
    x = frame[features]
    y = frame[TARGET]
    model = joblib.load(model_path)
    predicted = model.predict(x)
    metadata_path = Path(model_path).with_name("model_metadata.json")
    version = json.loads(metadata_path.read_text()).get("modelVersion") if metadata_path.exists() else None
    return {
        "modelVersion": version,
        "datasetRows": report.rows,
        "accuracy": accuracy_score(y, predicted),
        "precision": precision_score(y, predicted, pos_label="Placed", zero_division=0),
        "recall": recall_score(y, predicted, pos_label="Placed", zero_division=0),
        "f1": f1_score(y, predicted, pos_label="Placed", zero_division=0),
        "confusionMatrix": confusion_matrix(y, predicted).tolist(),
        "brierScore": brier_score_loss(y == "Placed", model.predict_proba(x)[:, list(model.classes_).index("Placed")]),
        "evaluationType": "external",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("model")
    parser.add_argument("dataset")
    args = parser.parse_args()
    print(json.dumps(evaluate(args.model, args.dataset), indent=2))
