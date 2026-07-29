from openai import OpenAI
import os
from dotenv import load_dotenv
import random

# ---------------- LOAD ENV ---------------- #

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

if not OPENROUTER_API_KEY:
    raise ValueError("❌ Missing OPENROUTER_API_KEY")

# ---------------- OPENROUTER CLIENT ---------------- #

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=OPENROUTER_API_KEY,
)

# ---------------- CLASS INFO ---------------- #

class_info_dict = {
    # Healthy Leaves
    "Apple leaf": "This represents a healthy apple leaf. Apple trees produce edible fruits.",
    "Tomato leaf": "Healthy tomato leaf. Tomatoes are widely grown vegetable crops.",
    "Corn leaf": "Healthy corn leaf. Corn is an important cereal crop.",

    # Diseased Leaves
    "Apple Scab Leaf": "Fungal disease causing dark scab-like lesions.",
    "Tomato Early blight leaf": "Fungal disease causing dark circular spots.",
    "Tomato leaf late blight": "Serious disease caused by Phytophthora infestans.",
    "Corn rust leaf": "Fungal disease producing rust colored spots."
}

# ---------------- CHATBOT FUNCTION ---------------- #

def chatbot(info, message):

    # Disease keywords
    disease_keywords = [
        "disease", "fungus", "fungal", "blight", "rust", "mildew",
        "spot", "rot", "virus", "bacterial", "infestation"
    ]

    # Care keywords
    care_keywords = [
        "pesticide", "fertilizer", "spray", "treatment",
        "growth", "yield", "organic", "manure"
    ]

    # Plant related keywords
    plant_keywords = disease_keywords + care_keywords + [
        "leaf", "plant", "crop", "soil", "root",
        "tomato", "potato", "corn", "apple", "grape"
    ]

    # ---------- Friendly fallback ---------- #
    if not any(word in message.lower() for word in plant_keywords):
        return random.choice([
            "👋 Hello farmer! Ask me about crop diseases or plant care.",
            "🌱 I am here to help with plant health and farming solutions.",
            "🚜 Tell me about your crop problem and I will guide you."
        ])

    # ---------- Prompt Creation ---------- #

    if any(word in message.lower() for word in disease_keywords):

        prompt = f"""
        You are an agriculture expert helping farmers.

        Disease Information:
        {info}

        Farmer Question:
        {message}

        Answer in simple farmer friendly language.

        Format:
        1. What is happening
        2. Symptoms
        3. Prevention & Control
        4. Next Steps
        """

    else:

        prompt = f"""
        You are an agriculture expert helping farmers.

        Information:
        {info}

        Farmer Question:
        {message}

        Format:
        1. Purpose
        2. Examples
        3. How to Use
        4. Precautions
        5. Next Steps
        """

    # ---------- GPT 4o MINI CALL ---------- #

    try:
        response = client.chat.completions.create(
            model="openai/gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a helpful agriculture assistant."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7
        )

        return response.choices[0].message.content.strip()

    except Exception as e:
        return f"❌ Error generating response: {str(e)}"
