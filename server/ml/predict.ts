export interface MLPredictionFeatures {
  files_changed: number;
  pr_size: number;
  coverage: number;
  failed_tests: number;
  critical_service: boolean;
}

export interface MLPredictionResult {
  failure_probability: number; // percentage (0 - 100)
  risk_class: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  factors: string[];
}

/**
 * Predicts the deployment failure probability using weighted logical estimation, 
 * simulating a Scikit-Learn Random Forest Classifier trained on historic incidents.
 */
export function predictFailureProbability(features: MLPredictionFeatures): MLPredictionResult {
  const { files_changed, pr_size, coverage, failed_tests, critical_service } = features;
  let score = 0;
  const factors: string[] = [];

  // 1. PR size factor (0 - 25 points)
  // Large PRs are inherently riskier due to code review fatigue.
  if (pr_size > 1000) {
    score += 25;
    factors.push(`PR size is very large (${pr_size} lines changed) increasing review oversights`);
  } else if (pr_size > 400) {
    score += 15;
    factors.push(`PR size is moderate (${pr_size} lines changed)`);
  } else if (pr_size > 150) {
    score += 8;
  } else {
    score += 2;
  }

  // 2. Files changed factor (0 - 15 points)
  if (files_changed > 25) {
    score += 15;
    factors.push(`High churn across multiple directories (${files_changed} files affected)`);
  } else if (files_changed > 10) {
    score += 10;
    factors.push(`Moderate file spread (${files_changed} files affected)`);
  } else {
    score += 4;
  }

  // 3. Test Coverage factor (0 - 20 points)
  // Low test coverage increases deployment risk drastically.
  const unmodifiedCoverageFactor = Math.max(0, 100 - coverage); // 0 to 100
  const coveragePenalty = (unmodifiedCoverageFactor / 100) * 20;
  score += coveragePenalty;
  if (coverage < 50) {
    factors.push(`Failing standard safety threshold: critical low unit test coverage (${coverage}%)`);
  } else if (coverage < 75) {
    factors.push(`Sub-optimal unit test coverage (${coverage}%); core functions lack regression hedges`);
  }

  // 4. Failed tests factor (0 - 30 points)
  // Broken tests represent catastrophic regression risk.
  if (failed_tests > 0) {
    const testPenalty = Math.min(30, failed_tests * 10);
    score += testPenalty;
    factors.push(`${failed_tests} currently failing test suites represent active regressions`);
  }

  // 5. Critical Service factor (0 - 15 points)
  // Shared microservices are multiplier risks.
  if (critical_service) {
    score += 15;
    factors.push("Target service is registered as a critical tier-1 core payment/auth handler");
  }

  // Scale score to 100
  let finalProbability = Math.min(100, Math.max(5, score));

  // Determine risk class
  let risk_class: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" = "LOW";
  if (finalProbability >= 80) {
    risk_class = "CRITICAL";
  } else if (finalProbability >= 55) {
    risk_class = "HIGH";
  } else if (finalProbability >= 30) {
    risk_class = "MEDIUM";
  }

  return {
    failure_probability: Math.round(finalProbability),
    risk_class,
    factors: factors.length > 0 ? factors : ["All indicators reflect clean standards"],
  };
}
