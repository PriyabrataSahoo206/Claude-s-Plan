import { db } from '../server/db/database.js';
import { predictFailureProbability } from '../server/ml/predict.js';
import { findSimilarIncidents } from '../server/services/embedding.js';

async function runIntegrityTests() {
  console.log('🧪 Starting ReleaseShield AI Automated Verification Suite...');

  // 1. Verify Database In-Memory Seed State
  const incidents = db.getIncidents();
  if (!incidents || incidents.length === 0) {
    throw new Error('❌ Incident database returned empty seed set.');
  }
  console.log(`✅ Database Seed Check: ${incidents.length} historical incidents loaded.`);

  // 2. Verify ML Predictor Heuristic Logic
  const mlResult = predictFailureProbability({
    files_changed: 12,
    pr_size: 450,
    coverage: 72,
    failed_tests: 0,
    critical_service: true,
  });

  if (typeof mlResult.failure_probability !== 'number' || mlResult.failure_probability < 0 || mlResult.failure_probability > 100) {
    throw new Error('❌ ML Predictor returned invalid probability calculation.');
  }
  console.log(`✅ ML Predictor Check: Calculated failure probability of ${mlResult.failure_probability}%.`);

  // 3. Verify Embedding Similarity Logic
  const similar = await findSimilarIncidents('Database connection pool exhaustion', 2);
  if (!Array.isArray(similar)) {
    throw new Error('❌ Vector Embedding matcher failed to return array structure.');
  }
  console.log(`✅ Vector Embedding Check: Matched ${similar.length} related incident vectors.`);

  console.log('🎉 All ReleaseShield core integrity verification checks passed successfully!');
}

runIntegrityTests().catch((err) => {
  console.error('❌ Verification test failed:', err);
  process.exit(1);
});
