# Scikit-Learn Random Forest Trainer
import pandas as pd
import pickle
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score

def train_scoring_model():
    print("Initializing RandomForestClassifier training cycle...")
    
    # 1. Load CSV set
    try:
        data = pd.read_csv("dataset.csv")
    except FileNotFoundError:
        import os
        # Fallback to absolute context resolving if executing from subdirs
        base_dir = os.path.dirname(os.path.abspath(__file__))
        data = pd.read_csv(os.path.join(base_dir, "dataset.csv"))
        
    X = data[["files_changed", "pr_size", "coverage", "failed_tests", "critical_service"]]
    y = data["failed"]

    # 2. Split dataset
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # 3. Model initialization
    model = RandomForestClassifier(n_estimators=100, max_depth=5, random_state=42)
    model.fit(X_train, y_train)

    # 4. Evaluation
    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Model fit complete. Accuracy Score: {acc * 100:.2f}%")

    # 5. Serialize
    with open("model.pkl", "wb") as f:
        pickle.dump(model, f)
    print("Dumped serialized binary to model.pkl successfully.")

if __name__ == "__main__":
    train_scoring_model()
