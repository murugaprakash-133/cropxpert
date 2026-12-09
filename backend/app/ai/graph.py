from __future__ import annotations

import json
import re
from typing import Any, Literal

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.tools import BaseTool
from langchain_groq import ChatGroq
from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.graph import END, START, StateGraph
from langgraph.prebuilt import ToolNode
from psycopg_pool import AsyncConnectionPool

from app.ai.persistence import save_advice_run
from app.ai.prompts import SYSTEM_PROMPT, build_turn_context_prompt
from app.ai.retriever import AgronomyRetriever
from app.ai.state import AgronomyState
from app.core.config import Settings

_DOSAGE_RE = re.compile(
    r"\b\d+(?:\.\d+)?\s*(?:ml|l|litre|liter|g|gm|kg|oz|tbsp)\s*(?:/|per)\s*(?:l|litre|liter|acre|ha|hectare|gallon)\b",
    re.IGNORECASE,
)
_CHEMICAL_TERMS = (
    "pesticide",
    "insecticide",
    "fungicide",
    "herbicide",
    "miticide",
    "acaricide",
    "chemical",
    "spray",
    "mancozeb",
    "copper",
    "chlorothalonil",
    "azoxystrobin",
    "propiconazole",
    "captan",
)


def _classify_intent(message: str) -> str:
    lower = message.lower()
    if any(w in lower for w in ("price", "mandi", "market", "sell", "rate", "quintal")):
        return "market_info"
    if any(w in lower for w in ("disease", "fungus", "blight", "rust", "mildew", "spot", "rot", "mite", "virus")):
        return "disease_diagnosis"
    if any(w in lower for w in ("spray", "pesticide", "fungicide", "treatment", "control", "remedy")):
        return "spray_treatment"
    if any(w in lower for w in ("weather", "rain", "temperature", "humidity", "wind", "forecast")):
        return "weather_advisory"
    if any(w in lower for w in ("fertilizer", "urea", "npk", "manure", "soil", "sowing", "stage")):
        return "fertilizer_nutrition"
    return "general_agronomy"


def _extract_text(content: Any) -> str:
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = [
            part.get("text", "") if isinstance(part, dict) else str(part)
            for part in content
        ]
        return "\n".join(p for p in parts if p).strip()
    return str(content or "").strip()


class AgronomyAssistant:
    """Stateful LangGraph agronomy workflow with tool calling, RAG, and safety critic."""

    def __init__(
        self,
        *,
        settings: Settings,
        retriever: AgronomyRetriever,
        tools: list[BaseTool],
        checkpointer: BaseCheckpointSaver[Any],
        pg_pool: AsyncConnectionPool | None = None,
        llm: BaseChatModel | None = None,
    ) -> None:
        self._settings = settings
        self._retriever = retriever
        self._tools = tools
        self._checkpointer = checkpointer
        self._pg_pool = pg_pool
        self._custom_llm = llm
        self._graph = self._build_graph()

    def _get_llm(self) -> BaseChatModel:
        if self._custom_llm is not None:
            return self._custom_llm
        api_key = self._settings.groq_api_key.strip()
        if not api_key:
            raise RuntimeError("Missing GROQ_API_KEY; configure it in backend/.env")
        return ChatGroq(
            api_key=api_key,
            model=self._settings.groq_model,
            temperature=self._settings.llm_temperature,
        )

    def _build_graph(self):
        tool_node = ToolNode(self._tools)

        def hydrate_context(state: AgronomyState) -> dict[str, Any]:
            message = str(state.get("user_message", "")).strip()
            if not message:
                raise ValueError("Message cannot be empty")
            if len(message) > 2000:
                raise ValueError("Message must be 2000 characters or fewer")

            labels = state.get("detected_labels") or []
            label_names = [
                str(item.get("name", "")).strip()
                for item in labels
                if isinstance(item, dict) and item.get("name")
            ]
            exact_docs = self._retriever.lookup_exact_labels(label_names)
            if not exact_docs:
                crop_hint = ""
                crop_ctx = state.get("crop_context")
                if isinstance(crop_ctx, dict) and crop_ctx.get("crops"):
                    first_crop = crop_ctx["crops"][0]
                    crop_hint = (
                        first_crop.get("name", "")
                        if isinstance(first_crop, dict)
                        else str(first_crop)
                    )
                exact_docs = self._retriever.search(query=message, crop=crop_hint, top_k=2)

            disease_context, citations = self._retriever.format_docs(exact_docs)
            return {
                "user_message": message,
                "intent": _classify_intent(message),
                "disease_context": disease_context,
                "citations": citations,
                "tools_used": [],
                "spray_risk_detected": False,
                "critic_feedback": "",
                "retry_count": 0,
                "needs_clarification": False,
                "messages": [HumanMessage(content=message)],
            }

        def route_after_hydrate(
            state: AgronomyState,
        ) -> Literal["ask_clarification", "agronomy_agent"]:
            # If the latest scan had empty/low-confidence detections and we haven't asked yet,
            # ask targeted clarifying questions before prescribing treatment.
            if (
                state.get("low_confidence_scan")
                and not state.get("clarification_asked")
                and state.get("intent") in {"disease_diagnosis", "spray_treatment", "general_agronomy"}
            ):
                return "ask_clarification"
            return "agronomy_agent"

        def ask_clarification(state: AgronomyState) -> dict[str, Any]:
            labels = state.get("detected_labels") or []
            top_label = labels[0]["name"] if labels else "no clear disease"
            top_conf = state.get("max_confidence") or 0.0

            if state.get("language") == "pa":
                question = (
                    f"ਤਸਵੀਰ ਦੀ ਜਾਂਚ ਵਿੱਚ ਪੱਕਾ ਨਤੀਜਾ ਨਹੀਂ ਮਿਲਿਆ (ਸਭ ਤੋਂ ਨਜ਼ਦੀਕੀ ਅੰਦਾਜ਼ਾ: {top_label}, "
                    f"ਭਰੋਸਾ {top_conf:.0%})। ਸਹੀ ਸਲਾਹ ਦੇਣ ਲਈ ਕਿਰਪਾ ਕਰਕੇ ਇਹ ਦੱਸੋ:\n"
                    "1. ਇਹ ਕਿਹੜੀ ਫਸਲ ਹੈ ਅਤੇ ਬੂਟਾ ਕਿੰਨੇ ਦਿਨਾਂ ਦਾ ਹੈ?\n"
                    "2. ਕੀ ਪੱਤਿਆਂ ਦੇ ਹੇਠਲੇ ਪਾਸੇ ਸਫੇਦ ਰੂੰ ਵਰਗੀ ਪਰਤ, ਕਾਲੇ ਗੋਲ ਘੇਰੇ, ਜਾਂ ਜਾਲੇ ਦਿਖਦੇ ਹਨ?\n"
                    "3. ਕੀ ਪਿਛਲੇ 2-3 ਦਿਨਾਂ ਵਿੱਚ ਮੀਂਹ ਪਿਆ ਹੈ ਜਾਂ ਉੱਪਰੋਂ ਪਾਣੀ ਦਿੱਤਾ ਗਿਆ ਹੈ?"
                )
            else:
                question = (
                    f"The leaf scan confidence is too low to be certain (closest match: {top_label}, "
                    f"confidence {top_conf:.0%}). Before I recommend a treatment, please confirm:\n"
                    "1. Which crop is this, and roughly how many days since sowing/transplanting?\n"
                    "2. Do you see concentric rings, white mold on leaf undersides, yellow halos, or fine webbing?\n"
                    "3. Has there been rain or overhead watering in the last 2–3 days? "
                    "(A clearer close-up photo of a single leaf in daylight also helps.)"
                )

            return {
                "clarification_asked": True,
                "needs_clarification": True,
                "draft_response": question,
                "final_response": question,
                "safety_notice": "",
                "messages": [AIMessage(content=question)],
            }

        async def agronomy_agent(state: AgronomyState) -> dict[str, Any]:
            llm = self._get_llm()
            llm_with_tools = llm.bind_tools(self._tools) if hasattr(llm, "bind_tools") else llm

            prior_messages = list(state.get("messages") or [])
            turn_prompt = build_turn_context_prompt(state)

            # Replace the most recent HumanMessage in-place with the enriched context prompt so
            # tool-calling sequences ([HumanMessage, AIMessage(tool_calls), ToolMessage]) stay valid.
            convo = list(prior_messages)
            last_human_idx = next(
                (i for i in range(len(convo) - 1, -1, -1) if isinstance(convo[i], HumanMessage)),
                None,
            )
            if last_human_idx is not None:
                convo[last_human_idx] = HumanMessage(content=turn_prompt)
            else:
                convo.append(HumanMessage(content=turn_prompt))

            ai_msg = await llm_with_tools.ainvoke([SystemMessage(content=SYSTEM_PROMPT), *convo])
            if not isinstance(ai_msg, AIMessage):
                ai_msg = AIMessage(content=_extract_text(getattr(ai_msg, "content", ai_msg)))

            # Collect tools used and tool-derived signals from recent ToolMessages in this turn.
            tools_used = list(state.get("tools_used") or [])
            citations = list(state.get("citations") or [])
            spray_risk = bool(state.get("spray_risk_detected", False))

            for msg in reversed(prior_messages):
                if isinstance(msg, HumanMessage):
                    break
                if isinstance(msg, ToolMessage):
                    if msg.name and msg.name not in tools_used:
                        tools_used.append(msg.name)
                    try:
                        parsed = json.loads(str(msg.content))
                        if isinstance(parsed, dict):
                            if parsed.get("spray_safe") is False:
                                spray_risk = True
                            for cite in parsed.get("citations", []) or []:
                                if cite not in citations:
                                    citations.append(cite)
                    except (ValueError, TypeError):
                        pass

            text = _extract_text(ai_msg.content)
            updates: dict[str, Any] = {
                "messages": [ai_msg],
                "tools_used": tools_used,
                "citations": citations,
                "spray_risk_detected": spray_risk,
            }
            if not getattr(ai_msg, "tool_calls", None):
                if not text:
                    raise RuntimeError("Groq returned an empty response")
                updates["draft_response"] = text
            return updates

        def route_after_agent(
            state: AgronomyState,
        ) -> Literal["tools", "safety_critic"]:
            messages = state.get("messages") or []
            last = messages[-1] if messages else None
            tool_calls = getattr(last, "tool_calls", None) if last else None
            # Cap tool rounds per turn to avoid runaway loops.
            recent_tool_msgs = 0
            for msg in reversed(messages):
                if isinstance(msg, HumanMessage):
                    break
                if isinstance(msg, ToolMessage):
                    recent_tool_msgs += 1
            if tool_calls and recent_tool_msgs < 6:
                return "tools"
            return "safety_critic"

        def safety_critic(state: AgronomyState) -> dict[str, Any]:
            draft = state.get("draft_response", "")
            user_msg = state.get("user_message", "")
            combined_lower = f"{user_msg}\n{draft}".lower()
            retry_count = int(state.get("retry_count", 0))
            issues: list[str] = []

            # 1. Catch invented numeric dosages not grounded in retrieved context.
            dosage_matches = _DOSAGE_RE.findall(draft)
            grounding_text = (state.get("disease_context") or "").lower()
            ungrounded_dosages = [d for d in dosage_matches if d.lower() not in grounding_text]
            if ungrounded_dosages:
                issues.append(
                    f"Remove ungrounded numeric chemical dosage(s) ({', '.join(ungrounded_dosages)}). "
                    "Mention active-ingredient classes or cultural controls only, and direct the farmer to the product label."
                )

            # 2. Catch spray recommendations that ignore detected rain/wind weather risk.
            if state.get("spray_risk_detected"):
                mentions_wait = any(
                    w in draft.lower()
                    for w in ("rain", "wind", "dry window", "avoid spraying", "wait", "ਮੀਂਹ", "ਹਵਾ")
                )
                if not mentions_wait:
                    issues.append(
                        "Weather tool detected rain or high wind risk. Explicitly warn the farmer not to spray until a dry, calm window."
                    )

            has_chemical_advice = any(term in combined_lower for term in _CHEMICAL_TERMS)
            if has_chemical_advice:
                if state.get("language") == "pa":
                    notice = (
                        "ਸੁਰੱਖਿਆ ਸੂਚਨਾ: ਹਮੇਸ਼ਾ ਉਤਪਾਦ ਦੇ ਲੇਬਲ ਦੀ ਪਾਲਣਾ ਕਰੋ, ਦਸਤਾਨੇ ਅਤੇ ਮਾਸਕ ਪਾਓ, "
                        "ਵਾਢੀ ਤੋਂ ਪਹਿਲਾਂ ਦੀ ਉਡੀਕ ਮਿਆਦ (PHI) ਦਾ ਧਿਆਨ ਰੱਖੋ, ਅਤੇ ਸਥਾਨਕ ਖੇਤੀ ਮਾਹਿਰ (KVK) ਤੋਂ ਪੁਸ਼ਟੀ ਕਰੋ।"
                    )
                else:
                    notice = (
                        "Always follow the printed product label, wear protective equipment (gloves/mask), "
                        "observe the pre-harvest interval (PHI), and verify local agricultural approval."
                    )
            else:
                notice = ""

            if issues and retry_count < 2:
                return {
                    "critic_feedback": " ".join(issues),
                    "retry_count": retry_count + 1,
                    "safety_notice": notice,
                }

            return {
                "critic_feedback": "",
                "safety_notice": notice,
            }

        def route_after_critic(
            state: AgronomyState,
        ) -> Literal["agronomy_agent", "format_response"]:
            if state.get("critic_feedback"):
                return "agronomy_agent"
            return "format_response"

        async def format_response(state: AgronomyState) -> dict[str, Any]:
            draft = state.get("draft_response", "").strip()
            notice = state.get("safety_notice", "").strip()
            citations = state.get("citations") or []

            parts = [draft]
            if notice:
                label = "**ਸੁਰੱਖਿਆ ਸੂਚਨਾ:**" if state.get("language") == "pa" else "**Safety notice:**"
                parts.append(f"{label} {notice}")
            if citations:
                src_label = "**ਸਰੋਤ:**" if state.get("language") == "pa" else "**Sources:**"
                parts.append(f"{src_label} {', '.join(citations)}")

            final = "\n\n".join(parts)
            if self._pg_pool is not None:
                await save_advice_run(
                    {**state, "final_response": final},
                    pg_pool=self._pg_pool,
                )
            return {"final_response": final}

        workflow = StateGraph(AgronomyState)
        workflow.add_node("hydrate_context", hydrate_context)
        workflow.add_node("ask_clarification", ask_clarification)
        workflow.add_node("agronomy_agent", agronomy_agent)
        workflow.add_node("tools", tool_node)
        workflow.add_node("safety_critic", safety_critic)
        workflow.add_node("format_response", format_response)

        workflow.add_edge(START, "hydrate_context")
        workflow.add_conditional_edges("hydrate_context", route_after_hydrate)
        workflow.add_edge("ask_clarification", END)
        workflow.add_conditional_edges("agronomy_agent", route_after_agent)
        workflow.add_edge("tools", "agronomy_agent")
        workflow.add_conditional_edges("safety_critic", route_after_critic)
        workflow.add_edge("format_response", END)

        return workflow.compile(checkpointer=self._checkpointer)

    async def arun(
        self,
        *,
        message: str,
        session_id: str,
        scan_id: str | None = None,
        detected_labels: list[dict[str, Any]] | None = None,
        max_confidence: float | None = None,
        low_confidence_scan: bool = False,
        weather_context: Any = "",
        crop_context: Any = "",
        location: dict[str, Any] | None = None,
        language: str = "en",
    ) -> AgronomyState:
        """Execute one turn of the checkpointed LangGraph agronomy workflow."""
        payload: AgronomyState = {
            "session_id": session_id,
            "user_message": message,
            "weather_context": weather_context,
            "crop_context": crop_context,
            "language": language,
        }
        if scan_id is not None:
            payload["scan_id"] = scan_id
        if detected_labels is not None:
            payload["detected_labels"] = detected_labels
        if max_confidence is not None:
            payload["max_confidence"] = max_confidence
            payload["low_confidence_scan"] = low_confidence_scan
        if location is not None:
            payload["location"] = location

        return await self._graph.ainvoke(
            payload,
            config={"configurable": {"thread_id": session_id}},
        )
