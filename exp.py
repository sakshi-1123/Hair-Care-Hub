import streamlit as st
import pandas as pd
import numpy as np
import cv2
import pickle
import re
import streamlit.components.v1 as components
from PIL import Image
from rapidfuzz import process
from textwrap import dedent
from rapidfuzz import process as rf_process, fuzz as rf_fuzz
import io
import pytesseract

# ---------------- CONFIG ----------------
# Auto-read porosity from query string (before title rendering)
query_params = st.query_params
user_porosity_list = query_params.get("porosity")

# Check if the 'porosity' parameter is present
if user_porosity_list is None or not user_porosity_list[0]:
    # --- Server Running / Waiting Message ---
    # This is what the user sees when running 'streamlit run style1.py' directly.
    st.set_page_config(page_title="Streamlit Server Running", page_icon="⚙️", layout="centered")
    st.markdown("""
        <div style='text-align: center; padding: 50px; background-color: #f0f2f6; border-radius: 10px;'>
            <h1>Server Connected Successfully!</h1>
            <p style='font-size: 1.2em;'>This page is currently running the Streamlit server for the HairCare Hub application.</p>
            <p style='margin-top: 30px;'> Waiting for connection signal...</p>
        </div>
        <style>
            .stApp {
                background: linear-gradient(135deg, #ffdee9 0%, #b5fffc 100%);
            }
        </style>
    """, unsafe_allow_html=True)
    st.stop()
    
# If the code continues, it means 'porosity' parameter was passed from haircare.html
user_porosity = user_porosity_list[0].lower()

# set a threshold we use later when checking unsafe_pct
if user_porosity == "high":
    unsafe_threshold = 25
elif user_porosity == "low":
    unsafe_threshold = 37
else:
    unsafe_threshold = 40

# Dynamic page title based on porosity
page_title = f"Shampoo Ingredient Scanner"
st.set_page_config(page_title=page_title, page_icon="🧪", layout="wide")

st.title(page_title)

# Path to Tesseract OCR
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# ---------------- LOAD DATASET ----------------
DATASET_PATH = "shampoo_ingredients_with_Category_and_Safety_Level.csv"
dataset = pd.read_csv(DATASET_PATH)
ingredient_list = dataset["ingredient"].str.lower().tolist()  # lowercase for matching

# ---------------- LOAD MODELS & ENCODERS ----------------
with open("decision_tree_model_category.pkl", "rb") as f:
    model_category = pickle.load(f)
with open("decision_tree_model_safety.pkl", "rb") as f:
    model_safety = pickle.load(f)
with open("ingredient_encoder.pkl", "rb") as f:
    ingredient_encoder = pickle.load(f)
with open("category_encoder.pkl", "rb") as f:
    category_encoder = pickle.load(f)
with open("safety_encoder.pkl", "rb") as f:
    safety_encoder = pickle.load(f)

# ---------------- POROSITY PRODUCT LINKS ----------------
product_links = {
    "low": {
        "Amazon": "https://www.amazon.in/s?k=shampoo+for+low+porosity+hair",
        "Flipkart": "https://www.flipkart.com/search?q=shampoo+for+low+porosity+hair",
        "Nykaa": "https://www.nykaa.com/search/result/?q=shampoo+for+low+porosity+hair",
        "Myntra": "https://www.myntra.com/shampoo-for-low-porosity?rawQuery=shampoo%20for%20low%20porosity",
        "Purple": "https://www.purplle.com/search?q=shampoo%2520for%2520low%2520porosity",
    },
    "normal": {
        "Amazon": "https://www.amazon.in/s?k=shampoo+for+normal+porosity+hair",
        "Flipkart": "https://www.flipkart.com/search?q=shampoo+for+normal+porosity+hair",
        "Nykaa": "https://www.nykaa.com/search/result/?q=shampoo+for+normal+porosity+hair",
        "Myntra": "https://www.myntra.com/shampoo-for-normal-porosity?rawQuery=shampoo%20for%20normal%20porosity",
        "Purple": "https://www.purplle.com/search?q=shampoo%2520for%2520normal%2520porosity",
    },
    "high": {
        "Amazon": "https://www.amazon.in/s?k=shampoo+for+high+porosity+hair",
        "Flipkart": "https://www.flipkart.com/search?q=shampoo+for+high+porosity+hair",
        "Nykaa": "https://www.nykaa.com/search/result/?q=shampoo+for+high+porosity+hair",
        "Myntra": "https://www.myntra.com/shampoo-for-high-porosity?rawQuery=shampoo%20for%20high%20porosity",
        "Purple": "https://www.purplle.com/search?q=shampoo%2520for%2520high%2520porosity",
    }
}


# ---------------- IMAGE PREPROCESSING ----------------
def preprocess_image(pil_image):
    image_cv = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)

    # Resize (big boost for OCR)
    scale_percent = 350
    width = int(image_cv.shape[1] * scale_percent / 100)
    height = int(image_cv.shape[0] * scale_percent / 100)
    image_cv = cv2.resize(image_cv, (width, height), interpolation=cv2.INTER_CUBIC)

    gray = cv2.cvtColor(image_cv, cv2.COLOR_BGR2GRAY)

    # Denoise but preserve text edges
    gray = cv2.bilateralFilter(gray, 11, 90, 90)

    # --- TEXT / FONT ENHANCER (strong) ---
    kernel_sharp = np.array([
        [-1, -1, -1],
        [-1,  9, -1],
        [-1, -1, -1]
    ])
    gray = cv2.filter2D(gray, -1, kernel_sharp)

    # Extra unsharp mask (makes blurry font readable)
    gauss = cv2.GaussianBlur(gray, (9, 9), 10.0)
    gray = cv2.addWeighted(gray, 1.5, gauss, -0.5, 0)

    # Contrast boost
    gray = cv2.convertScaleAbs(gray, alpha=1.6, beta=10)

    # CLAHE (enhances faded text)
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    gray = clahe.apply(gray)

    # Threshold (combined)
    _, otsu = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    adapt = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                  cv2.THRESH_BINARY, 31, 9)

    processed = cv2.bitwise_or(otsu, adapt)

    # Morphology
    kernel = np.ones((2, 2), np.uint8)
    processed = cv2.morphologyEx(processed, cv2.MORPH_OPEN, kernel)

    return processed
# ---------------- OCR EXTRACTION ----------------
def extract_ocr_text(image):
    custom_config = r'--oem 3 --psm 6 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-,./()'
    text = pytesseract.image_to_string(image, config=custom_config)
    return text

# ---------------- CLEAN OCR TEXT ----------------
def clean_ocr_text(text):
    text = text.replace("\n", ",")
    text = re.sub(r"[^A-Za-z0-9, ]+", " ", text)
    text = re.sub(r"([a-z])([A-Z])", r"\1 \2", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

# ---------------- EXTRACT CLEAN INGREDIENTS ----------------
def extract_ingredients_from_text(ocr_text, threshold=85):
    chunks = re.split(r"[,\n;]", ocr_text)
    matched = []

    for chunk in chunks:
        word = chunk.strip()
        if not word:
            continue
        result = process.extractOne(word.lower(), ingredient_list, score_cutoff=threshold)
        if result:
            matched.append(result[0])

    matched = sorted(set(matched))
    return matched

# ---------------- GET INGREDIENT INFO ----------------
def get_ingredient_info(ing):
    row = dataset[dataset["ingredient"].str.lower() == ing]
    if not row.empty:
        category = row["Category"].values[0]
        safety = row["Safety_Level"].values[0]
        porosity = row["Porosity_Suitability"].values[0] if "Porosity_Suitability" in dataset.columns else "Unknown"
    else:
        try:
            encoded_ing = ingredient_encoder.transform([ing])[0]
            cat_pred = model_category.predict([[encoded_ing]])[0]
            safety_pred = model_safety.predict([[encoded_ing]])[0]
            category = category_encoder.inverse_transform([cat_pred])[0]
            safety = safety_encoder.inverse_transform([safety_pred])[0]
            porosity = "Unknown"
        except:
            category, safety, porosity = "Unknown", "Unknown", "Unknown"
    return category, safety, porosity

# ---------------- STREAMLIT UI ----------------
st.subheader("📷 Capture shampoo label")
 
# CAMERA + UPLOAD INPUT (unified processing)
col1, col2, col3 = st.columns([1, 2, 1])
with col2:
    captured_file = st.camera_input("Take a picture", key="camera_main")

uploaded_file = st.file_uploader("Upload an image", type=["png", "jpg", "jpeg", "gif"])

def process_image_file(file_obj, source_label="upload"):
    """
    Unified processing for camera_input or uploaded file.
    file_obj: UploadedFile-like or bytes
    source_label: 'camera' or 'upload'
    """
    # mark result not ready while processing (hides Daily Care)
    st.session_state["result_ready"] = False

    # --- open image via PIL ---
    try:
        if isinstance(file_obj, (bytes, bytearray)):
            image = Image.open(io.BytesIO(file_obj)).convert("RGB")
        else:
            # Streamlit's camera_input and file_uploader return an UploadedFile-like object
            image = Image.open(file_obj).convert("RGB")
    except Exception as e:
        st.error(f"Unable to open image ({source_label}): {e}")
        return

    # show preview
    st.image(image, caption=f"{source_label.capitalize()} image", width=400)

    # ---------------- OCR pipeline ----------------
    preprocessed = preprocess_image(image)
    ocr_text_raw = extract_ocr_text(preprocessed)
    # Debug: uncomment during tuning
    # st.write("OCR raw:", ocr_text_raw)
    ocr_text = clean_ocr_text(ocr_text_raw)
    text_lc = (ocr_text or "").lower()

    # ---------------- fuzzy header detection ----------------
    panel_keywords = ["ingredients", "ingredient", "composition", "contains", "key ingredients", "composition:"]
    lower_text = text_lc.replace(":", " ").replace("-", " ")

    found_keyword = False
    for kw in panel_keywords:
        score = rf_fuzz.partial_ratio(kw, lower_text)
        if score >= 60:
            found_keyword = True
            break

    if not found_keyword:
        # warn but continue — try extracting ingredients anyway
        st.warning("⚠️ Ingredient panel not confidently detected. Continuing to try extracting ingredients anyway.")
        # st.write("OCR preview:", ocr_text_raw)  # helpful during debugging

    # ---------------- extract ingredients ----------------
    found_ingredients = extract_ingredients_from_text(ocr_text)

    # require ≥2 ingredients to continue
    if not found_ingredients or len(found_ingredients) < 2:
        st.warning("⚠️ Could not reliably detect enough ingredients. Try a clearer photo of the full ingredients panel.")
        return

    # ---------------- scoring & reporting ----------------
    porosity_types = set()
    safe_count = unsafe_count = classified_count = 0

    from datetime import datetime
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    # prefer session_state porosity, then query param
    user_porosity_display = st.session_state.get('user_porosity', None)
    if not user_porosity_display:
        try:
            qparams = st.query_params
            up = qparams.get("porosity", None)
            if isinstance(up, (list, tuple)):
                up = up[0] if up else None
            user_porosity_display = str(up).lower() if up else None
        except Exception:
            user_porosity_display = None

    if user_porosity_display not in {"low", "normal", "high"}:
        user_porosity_display = None

    if user_porosity_display:
        st.session_state['user_porosity'] = user_porosity_display

    # log matched ingredients
    with open("matched_ingredients.txt", "a", encoding="utf-8") as f:
        f.write(f"\n--- Scan at {now} | Source: {source_label} | User Porosity: {st.session_state.get('user_porosity', 'unknown')} ---\n")
        for ing in found_ingredients:
            f.write(f"{ing}\n")
        f.write("\n")

    for ing in found_ingredients:
        category, safety, porosity = get_ingredient_info(ing)

        if safety and str(safety).lower() == "safe":
            safe_count += 1
            classified_count += 1
        elif safety and str(safety).lower() in ("avoid", "unsafe", "harmful"):
            unsafe_count += 1
            classified_count += 1

        if pd.notna(porosity) and str(porosity).strip() not in ["Unknown", ""]:
            for p in str(porosity).split(","):
                porosity_types.add(p.strip().lower())

    if classified_count > 0:
        safe_pct = round((safe_count / classified_count) * 100, 2)
        unsafe_pct = round((unsafe_count / classified_count) * 100, 2)
    else:
        safe_pct, unsafe_pct = 0, 0

    st.subheader("Ingredient Safety Score")
    st.success(f"Safe: {safe_pct}%")
    st.error(f"Unsafe: {unsafe_pct}%")

    # determine threshold (prefer explicit session_state porosity, else detected porosity types)
    por_for_threshold = st.session_state.get('user_porosity') or (next(iter(porosity_types), None) if porosity_types else None)

    if por_for_threshold == "high":
        unsafe_threshold = 20
    elif por_for_threshold == "low":
        unsafe_threshold = 45
    else:
        unsafe_threshold = 40

    if unsafe_pct > unsafe_threshold:
        st.error(f"This product is **not suitable** for **{por_for_threshold or 'your'} porosity** hair based on its high unsafe ingredient score.")
        st.subheader("Alternative Product Recommendations")
        with st.expander("Click here to view websites for product options"):
            por = st.session_state.get("user_porosity")
            if por and por in product_links:
                st.write("Choose a website:")
                for site, link in product_links[por].items():
                    st.markdown(f"- [{site}]({link})", unsafe_allow_html=True)
            else:
                st.info("No porosity-specific links found.")
    else:
        st.success(f"✔ This product appears suitable for **{por_for_threshold or 'all'} porosity** hair.")
        if len(porosity_types) == 1:
            detected_porosity = list(porosity_types)[0]
            if detected_porosity == st.session_state.get('user_porosity'):
                st.success(f"This product appears suitable for **{detected_porosity} porosity** hair.")
            else:
                st.info(f"Ingredient-level suitability suggests **{detected_porosity} porosity**.")

    # done — show Daily Care
    st.session_state["result_ready"] = True

# Call processing for camera or uploaded file
if captured_file is not None:
    process_image_file(captured_file, source_label="camera")
elif uploaded_file is not None:
    process_image_file(uploaded_file, source_label="upload")

# --------------------------------------------------------
# Show Daily Care only after result is ready
if st.session_state.get("result_ready", False):
    st.markdown("### Daily Care Routine")

    # Use session_state porosity or query param fallback
    detected = st.session_state.get('user_porosity', 'normal')
    detected = (str(detected).lower() if detected is not None else 'normal')
    if detected not in {"low", "normal", "high"}:
        detected = "normal"
        st.session_state['user_porosity'] = detected

    options = ["low", "normal", "high"]
    default_index = options.index(detected) if detected in options else 1
    st.radio(
        label="Detected porosity — adjust if needed",
        options=options,
        index=default_index,
        key='daily_porosity',
        help="If you want the Daily Care planner to open the matching routine, confirm or change this value."
    )

    porosity = st.session_state.get('daily_porosity', 'normal')
    if porosity not in {"low", "normal", "high"}:
        porosity = "normal"

    # HTML button as before
    HAIRCARE_URL = "http://127.0.0.1:5500/final.html"
    html_button = dedent(f"""
    <div>
      <a id="dailyCareLink" href="{HAIRCARE_URL}?porosity={porosity}#planner" onclick="openOrMessage(); return false;"
         style="display:inline-block;padding:10px 16px;border-radius:10px;
                background:#6c4bf4;color:#fff;text-decoration:none;font-weight:600;cursor:pointer;">
        Daily Care
      </a>
    </div>
    <script>/* same openOrMessage script as before */</script>
    """)
    st.markdown(html_button, unsafe_allow_html=True)
else:
    # If you prefer a placeholder instead of nothing, you can show a subtle hint:
    # st.info("Upload a product label to view Daily Care routine.")
    pass


    # mark processing complete so Daily Care shows for both suitable and unsuitable
    st.session_state["result_ready"] = True
# ---------------- ATTRACTIVE BACKGROUND STYLING ----------------
st.markdown("""
    <style>
        /* Background gradient */
        .stApp {
            background: linear-gradient(135deg, #ffdee9 0%, #b5fffc 100%);
            color: #1a1a1a;
        }

        /* Style titles */
        h1, h2, h3, h4 {
            color: #0e3c68;
            font-family: 'Poppins', sans-serif;
        }

        /* Subheaders with soft shadow */
        .stMarkdown h2 {
            text-shadow: 1px 1px 2px rgba(0,0,0,0.1);
        }

        /* Buttons and widgets 
        div.stButton>button, div[data-testid="stRadio"] label {
            background: #0072ff;
            color: white;
            border-radius: 10px;
            padding: 8px 16px;
            border: none;
            font-weight: bold;
            transition: 0.3s;
        }

        div.stButton>button:hover {
            background: #00c6ff;
            transform: scale(1.05);
        }  */

        /* Card-like boxes */
        section[data-testid="stSidebar"], .stAlert { 
            border-radius: 15px;
            box-shadow: 0px 4px 10px rgba(0,0,0,0.1);
        } 

        /* Success/Error/Info color pop */
        .stSuccess { background-color: #e6ffed !important; }
        .stError { background-color: #ffe6e6 !important; }
        .stInfo { background-color: #e6f3ff !important; }
    </style>
""", unsafe_allow_html=True)

