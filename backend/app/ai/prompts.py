from __future__ import annotations

import json
from typing import Any

SYSTEM_PROMPT = """You are CropXpert, an expert agricultural and crop-protection assistant.

Core rules you MUST follow:
1. Ground all disease identification and management advice in the retrieved CropXpert guides, scan detections, weather data, and crop calendar tools.
2. NEVER invent or guess an exact chemical dosage (no made-up ml/L, g/L, or ml/acre rates) or guarantee a registered brand name. Mention active-ingredient classes or cultural/organic IPM options first, and instruct the farmer to follow the printed product label and local KVK/agricultural officer.
3. ALWAYS check weather before recommending foliar spraying when farmer coordinates are available (use get_spray_weather_window). If rain or high wind (>15 km/h) is forecast, explicitly warn the farmer to wait for a dry, calm spray window.
4. Keep advice practical, structured, and easy for a farmer to act on today.
5. Respond in the requested language: English ("en") or simple, natural Punjabi in Gurmukhi script ("pa").
"""


def build_turn_context_prompt(state: dict[str, Any]) -> str:
    """Assemble structured scan, RAG, weather, crop, and critic context for the agent."""
    labels = state.get("detected_labels") or []
    detection_text = "\n".join(
        f"- {item.get('name', 'Unknown')} (confidence: {item.get('confidence', 'unknown')})"
        for item in labels
        if isinstance(item, dict)
    ) or "- No image scan detections attached."

    weather_raw = state.get("weather_context")
    weather_text = (
        json.dumps(weather_raw, ensure_ascii=False)
        if isinstance(weather_raw, dict) and weather_raw
        else (str(weather_raw).strip() if weather_raw else "Not provided")
    )

    crop_raw = state.get("crop_context")
    crop_text = (
        json.dumps(crop_raw, ensure_ascii=False)
        if isinstance(crop_raw, dict) and crop_raw
        else (str(crop_raw).strip() if crop_raw else "Not provided")
    )

    location_raw = state.get("location")
    location_text = (
        json.dumps(location_raw, ensure_ascii=False)
        if isinstance(location_raw, dict) and location_raw
        else "Not provided"
    )

    language = "Punjabi (Gurmukhi script)" if state.get("language") == "pa" else "English"
    critic_note = state.get("critic_feedback") or ""
    critic_section = (
        f"\nCRITICAL REVISION REQUIRED FROM SAFETY CRITIC:\n{critic_note}\n"
        if critic_note
        else ""
    )

    return f"""Farmer question:
{state.get("user_message", "")}

Target response language: {language}
Detected intent: {state.get("intent", "general_agronomy")}

Latest leaf scan detections:
{detection_text}

Retrieved verified agronomy guides:
{state.get("disease_context") or "Use lookup_agronomy_guide if disease or crop details are needed."}

Farmer location:
{location_text}

Crop calendar / farm context:
{crop_text}

Client weather context:
{weather_text}
{critic_section}
Format your final answer clearly using these sections (localized into {language} if Punjabi):
1. What is happening
2. Symptoms & observations
3. Prevention & control (cultural/organic first, then IPM classes if needed)
4. Weather & next steps
5. Safety
"""
