# Future specifications

PlacementPulse currently supports manual placement estimates, rule-based recommendations, demo student and admin dashboards, and CSV batch inference. These proposals extend that foundation. Each item is future work, not a claim about current behavior.

## Priority 1: Make the estimate trustworthy

### 1. Reproducible model evaluation

- **Feature:** Publish a versioned report for each deployed model with dataset provenance, feature schema, training date, split method, accuracy, precision, recall, F1, confusion matrix, probability calibration, and results on a separate outcome-labelled dataset.
- **Acceptance:** The app identifies the model version used for each result. Internal and external metrics are shown separately; no model is promoted without a reviewed report.
- **Depends on:** Approved, de-duplicated real-world data with verified outcomes. Synthetic records remain clearly labelled and separate.

### 2. Honest prediction and explanation

- **Feature:** Show the estimated probability, model version, data limitations, and the profile signals behind each recommendation. Add an explicit unavailable state when inference fails instead of presenting a fallback as a model result.
- **Acceptance:** A student can tell which suggestions came from their entered values and can see when a valid model estimate is unavailable. Explanations do not claim that changing one feature will cause placement.
- **Depends on:** Versioned model artifacts and documented readiness thresholds.

### 3. Fairness and drift checks

- **Feature:** Evaluate error rates and calibration across sufficiently large cohorts, such as branch and college tier, and track changes as new outcomes arrive.
- **Acceptance:** Reports include group sizes and suppress small groups; a material performance drop blocks model promotion pending review.
- **Depends on:** Consent-based outcome collection and the evaluation workflow above.

## Priority 2: Complete the student workflow

### 4. Resume-assisted profile entry

- **Feature:** Accept supported PDF and image resumes, extract candidate fields, and place them in an editable review form before prediction.
- **Acceptance:** Users see uncertain or missing fields, confirm every extracted value, and can discard the upload. Unsupported or unreadable files produce a useful error. Raw files are deleted after processing unless the user explicitly consents to storage.
- **Depends on:** File size/type limits, secure parsing, and a field mapping to the existing prediction schema.

### 5. Saved profiles and progress

- **Feature:** Let students save a profile, update it, and compare dated readiness snapshots and recommendations over time.
- **Acceptance:** A student can view and delete their own history. Each snapshot records the model version, so scores from different versions are not silently treated as directly comparable.
- **Depends on:** Real authentication, persistent storage, retention rules, and account deletion.

### 6. Action plans

- **Feature:** Turn existing recommendations into a short, editable practice plan with tasks for skills, aptitude, projects, and interview preparation.
- **Acceptance:** Tasks link to the profile signal that prompted them; completion is user-reported and does not automatically change the model estimate.
- **Depends on:** Saved profiles. External resource links can be added later after editorial review.

## Priority 3: Support placement coordinators

### 7. Secure cohort import and reporting

- **Feature:** Let authorized coordinators import a CSV, preview schema and validation errors, then view aggregate cohort trends and export a summary.
- **Acceptance:** Imports reject missing required columns and leakage-prone fields; reports separate observed placement outcomes from predicted readiness and suppress small cohorts.
- **Depends on:** Role-based access, tenant isolation, and an import audit trail. The existing batch prediction endpoint must be protected before real student data is accepted.

### 8. Independent outcome evaluation

- **Feature:** Accept verified placement outcomes for a past cohort and evaluate the model version that originally scored it.
- **Acceptance:** The evaluator reports missing labels, duplicate records, coverage, and metrics without adding those records to training automatically.
- **Depends on:** Consent, provenance, and separation between evaluation and retraining datasets.

## Release foundations

- Replace hard-coded demo credentials and tokens with real authentication, role checks, and secure sessions before storing personal data.
- Store only necessary student fields; define consent, access, retention, export, and deletion behavior before production use.
- Add API contract, model-loading, import-validation, and key student-flow checks to CI. Test failure and empty-data states as well as successful predictions.
- Keep the product educational: no automatic student ranking, rejection, or placement guarantee.

**Suggested order:** evaluation and model versioning → inference transparency → authentication and storage → resume review and saved progress → protected cohort imports → longitudinal evaluation and drift monitoring.
