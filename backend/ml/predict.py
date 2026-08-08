# Scikit-Learn Prediction Handler
import pickle
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")

def predict_risk(files_changed: int, pr_size: int, coverage: float, failed_tests: int, critical_service: bool):
    """
    Predicts release stability and deployment risk probability.
    Uses serialized RandomForestClassifier if present, falls back gracefully to regression thresholds otherwise.
    """
    if os.path.exists(MODEL_PATH):
        try:
            with open(MODEL_PATH, "rb") as f:
                model = pickle.load(f)
            
            # Predict probability
            X_input = [[files_changed, pr_size, coverage, failed_tests, int(critical_service)]]
            # Returns [prob_success, prob_fail]
            probs = model.predict_proba(X_input)[0]
            probability = int(probs[1] * 100)
        except Exception as e:
            print(f"Prediction deserialization error: {e}. Reverting to fallback equations.")
            probability = run_fallback_calculation(files_changed, pr_size, coverage, failed_tests, critical_service)
    else:
        probability = run_fallback_calculation(files_changed, pr_size, coverage, failed_tests, critical_service)

    risk_class = "LOW"
    if probability >= 80:
        risk_class = "CRITICAL"
    elif probability >= 55:
        risk_class = "HIGH"
    elif probability >= 30:
        risk_class = "MEDIUM"

    return probability, risk_class

def run_fallback_calculation(files_changed: int, pr_size: int, coverage: float, failed_tests: int, critical_service: bool):
    score = 0
    # Size metrics
    if pr_size > 1000:
        score += 25
    elif pr_size > 400:
        score += 15
    else:
        score += 5

    # Coverage metrics
    score += (100 - coverage) * 0.2
    
    # Blockers metrics
    if failed_tests > 0:
        score += min(30, failed_tests * 10)

    # Core tiers multiplier
    if critical_service:
        score += 15

    return min(100, max(5, int(score)))

def matching_incidents(title: str, description: str):
    """
    Mock similar incidents matching database (Used for memory grounding).
    """
    matches = []
    text = f"{title or ''} {description or ''}".lower()
    
    if "pool" in text or "postgres" in text or "db" in text or "database" in text:
        matches.append("DB_EXHAUSTION_104")
    if "key" in text or "cipher" in text or "cryptography" in text or "certificate" in text:
        matches.append("CIPHER_CORRUPTION_089")
    if "memory" in text or "leak" in text or "socket" in text:
        matches.append("MEMORY_OOM_KILLED_231")
        
    return matches
