import pandas as pd
import pickle
from sklearn.tree import DecisionTreeClassifier
from sklearn.preprocessing import LabelEncoder

# ---------------- CONFIG ----------------
dataset_path = "shampoo_ingredients_with_Category_and_Safety_Level.csv"

# model save paths
model_category_path = "decision_tree_model_category.pkl"
model_safety_path = "decision_tree_model_safety.pkl"
model_porosity_path = "decision_tree_model_porosity.pkl"

ingredient_encoder_path = "ingredient_encoder.pkl"
category_encoder_path = "category_encoder.pkl"
safety_encoder_path = "safety_encoder.pkl"
porosity_encoder_path = "porosity_encoder.pkl"

# ---------------- LOAD DATASET ----------------
print("📂 Loading dataset...")
df = pd.read_csv(dataset_path)

# Normalize text
df["ingredient"] = df["ingredient"].str.lower().str.strip()
df["Category"] = df["Category"].str.lower().str.strip()
df["Safety_Level"] = df["Safety_Level"].str.lower().str.strip()

# check porosity column
if "Porosity_Suitability" not in df.columns:
    raise ValueError("❌ Dataset must contain a 'Porosity_Suitability' column")

df["Porosity_Suitability"] = df["Porosity_Suitability"].str.lower().str.strip()

# ---------------- ENCODE INGREDIENTS ----------------
print("🔄 Encoding ingredients...")
ingredient_encoder = LabelEncoder()
df["ingredient_encoded"] = ingredient_encoder.fit_transform(df["ingredient"])

# ---------------- ENCODE TARGETS ----------------
print("🔄 Encoding categories, safety levels, and porosity...")
category_encoder = LabelEncoder()
df["category_encoded"] = category_encoder.fit_transform(df["Category"])

safety_encoder = LabelEncoder()
df["safety_encoded"] = safety_encoder.fit_transform(df["Safety_Level"])

porosity_encoder = LabelEncoder()
df["porosity_encoded"] = porosity_encoder.fit_transform(df["Porosity_Suitability"])

# ---------------- TRAIN MODELS ----------------
print("🤖 Training Decision Tree for Category...")
model_category = DecisionTreeClassifier(criterion="entropy", random_state=42)
model_category.fit(df[["ingredient_encoded"]], df["category_encoded"])

print("🤖 Training Decision Tree for Safety_Level...")
model_safety = DecisionTreeClassifier(criterion="entropy", random_state=42)
model_safety.fit(df[["ingredient_encoded"]], df["safety_encoded"])

print("🤖 Training Decision Tree for Porosity_Suitability...")
model_porosity = DecisionTreeClassifier(criterion="entropy", random_state=42)
model_porosity.fit(df[["ingredient_encoded"]], df["porosity_encoded"])

# ---------------- SAVE MODELS & ENCODERS ----------------
print("💾 Saving models and encoders...")
with open(model_category_path, "wb") as f:
    pickle.dump(model_category, f)

with open(model_safety_path, "wb") as f:
    pickle.dump(model_safety, f)

with open(model_porosity_path, "wb") as f:
    pickle.dump(model_porosity, f)

with open(ingredient_encoder_path, "wb") as f:
    pickle.dump(ingredient_encoder, f)

with open(category_encoder_path, "wb") as f:
    pickle.dump(category_encoder, f)

with open(safety_encoder_path, "wb") as f:
    pickle.dump(safety_encoder, f)

with open(porosity_encoder_path, "wb") as f:
    pickle.dump(porosity_encoder, f)

print("✅ Training complete! Models saved:")
print(f" - {model_category_path} (Category classifier)")
print(f" - {model_safety_path} (Safety_Level classifier)")
print(f" - {model_porosity_path} (Porosity_Suitability classifier)")
