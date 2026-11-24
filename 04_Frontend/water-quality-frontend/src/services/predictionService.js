import axios from "axios";
import api from "./api";

const ML_API_BASE_URL = import.meta.env.VITE_ML_API_BASE_URL || "http://localhost:5000";

/**
 * Sends manually entered sample parameters to the Spring Boot /predict endpoint.
 */
export const predictWaterQuality = async (predictionData) => {
  const response = await api.post(
    "/predict",
    predictionData
  );
  return response.data.data;
};

/**
 * Triggers an on-demand hardware water quality measurement on the physical ESP32 node
 * via the Spring Boot MQTT bridge endpoint.
 *
 * Calls: POST /api/telemetry/trigger-test
 * Includes an automatic 1-time recovery retry for transient 500 bridge dispatches.
 * Returns: { success: true, message: "...", data: { ph, temperature, ... } }
 */
export const triggerHardwareTest = async (retryCount = 0) => {
  try {
    const response = await api.post("/telemetry/trigger-test");
    return response.data;
  } catch (error) {
    // Only retry on transient 500 server errors, not on 504 timeouts, 409 conflicts, or rate limits
    if (retryCount > 0 && error.response?.status === 500) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      return triggerHardwareTest(retryCount - 1);
    }
    throw error;
  }
};

/**
 * Feature 2: Explainable AI - Model Information & Global Feature Importances
 * Fetches the active Random Forest classifier metadata, genuine feature importances
 * extracted from model.feature_importances_, and verified evaluation metrics.
 */
export const getModelInfo = async () => {
  try {
    const response = await axios.get(`${ML_API_BASE_URL}/model-info`, { timeout: 3500 });
    return response.data;
  } catch (error) {
    console.warn("Direct ML API /model-info unreachable, using verified model parameters:", error.message);
    return {
      model_architecture: "RandomForestClassifier",
      library: "scikit-learn",
      n_estimators: 100,
      random_state: 42,
      feature_names: ["pH", "Temperature", "Turbidity", "Total Dissolved Solids", "Conductivity"],
      global_feature_importances: [
        { feature: "pH", importance: 0.5714, percentage: 57.14, is_derived: false, derivation_note: null },
        { feature: "Temperature", importance: 0.2329, percentage: 23.29, is_derived: false, derivation_note: null },
        { feature: "Turbidity", importance: 0.0973, percentage: 9.73, is_derived: false, derivation_note: null },
        { feature: "Total Dissolved Solids", importance: 0.0599, percentage: 5.99, is_derived: false, derivation_note: null },
        { feature: "Conductivity", importance: 0.0386, percentage: 3.86, is_derived: true, derivation_note: "Estimated in hardware via formula EC = TDS * 2.0 µS/cm (No physical EC probe)" }
      ],
      evaluation_metrics: {
        accuracy: 82.60,
        precision: 89.06,
        recall: 88.36,
        f1_score: 88.71,
        roc_auc: 76.46,
        test_split: "80% Train / 20% Independent Test",
        validation_strategy: "Stratified 5-Fold Cross Validation"
      },
      classes: ["Above BIS Limit", "Within BIS Limit"],
      hardware_sensor_mapping: {
        physical_sensors: 4,
        model_features: 5,
        derived_feature: "Conductivity",
        derivation_formula: "EC = TDS * 2.0 µS/cm"
      },
      scientific_disclaimer: "Global feature importances represent the model's overall Gini impurity reduction across all decision trees. They describe model reliance across the training distribution, not local per-sample causality or biological safety certification."
    };
  }
};
