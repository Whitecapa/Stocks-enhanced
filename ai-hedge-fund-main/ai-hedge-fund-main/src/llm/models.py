"""
StockPulse AI — LLM Provider Configuration
Simplified to use only FREE providers: Google Gemini (primary) + Ollama (local fallback).
"""
import os
import json
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_ollama import ChatOllama
from enum import Enum
from pydantic import BaseModel
from typing import Tuple, List
from pathlib import Path


class ModelProvider(str, Enum):
    """Enum for supported LLM providers (FREE only)."""
    GOOGLE = "Google"
    OLLAMA = "Ollama"


class LLMModel(BaseModel):
    """Represents an LLM model configuration"""
    display_name: str
    model_name: str
    provider: ModelProvider

    def to_choice_tuple(self) -> Tuple[str, str, str]:
        return (self.display_name, self.model_name, self.provider.value)

    def is_custom(self) -> bool:
        return self.model_name == "-"

    def has_json_mode(self) -> bool:
        if self.is_gemini():
            return False
        if self.is_ollama():
            return "llama3" in self.model_name or "neural-chat" in self.model_name
        return True

    def is_deepseek(self) -> bool:
        return False

    def is_kimi(self) -> bool:
        return False

    def is_gemini(self) -> bool:
        return self.model_name.startswith("gemini")

    def is_ollama(self) -> bool:
        return self.provider == ModelProvider.OLLAMA


# Hardcoded free models (no JSON file needed)
AVAILABLE_MODELS = [
    LLMModel(display_name="Gemini 2.5 Flash (Recommended)", model_name="gemini-2.5-flash-preview-05-20", provider=ModelProvider.GOOGLE),
    LLMModel(display_name="Gemini 2.0 Flash", model_name="gemini-2.0-flash", provider=ModelProvider.GOOGLE),
    LLMModel(display_name="Gemini 1.5 Flash", model_name="gemini-1.5-flash", provider=ModelProvider.GOOGLE),
]

OLLAMA_MODELS = [
    LLMModel(display_name="Llama 3.1 8B (Local)", model_name="llama3.1:8b", provider=ModelProvider.OLLAMA),
    LLMModel(display_name="Llama 3.2 3B (Local)", model_name="llama3.2:3b", provider=ModelProvider.OLLAMA),
]

LLM_ORDER = [model.to_choice_tuple() for model in AVAILABLE_MODELS]
OLLAMA_LLM_ORDER = [model.to_choice_tuple() for model in OLLAMA_MODELS]


def get_model_info(model_name: str, model_provider: str) -> LLMModel | None:
    all_models = AVAILABLE_MODELS + OLLAMA_MODELS
    return next((model for model in all_models if model.model_name == model_name and model.provider == model_provider), None)


def find_model_by_name(model_name: str) -> LLMModel | None:
    all_models = AVAILABLE_MODELS + OLLAMA_MODELS
    return next((model for model in all_models if model.model_name == model_name), None)


def get_models_list():
    return [
        {
            "display_name": model.display_name,
            "model_name": model.model_name,
            "provider": model.provider.value
        }
        for model in AVAILABLE_MODELS
    ]


def get_model(model_name: str, model_provider: ModelProvider, api_keys: dict = None):
    """Get LLM instance. Only supports Gemini (free) and Ollama (local)."""
    if model_provider == ModelProvider.GOOGLE:
        api_key = (api_keys or {}).get("GOOGLE_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not api_key:
            raise ValueError(
                "Google API key not found. Get a FREE key at https://aistudio.google.com/ "
                "and set GOOGLE_API_KEY in your .env file."
            )
        return ChatGoogleGenerativeAI(model=model_name, api_key=api_key)

    elif model_provider == ModelProvider.OLLAMA:
        ollama_host = os.getenv("OLLAMA_HOST", "localhost")
        base_url = os.getenv("OLLAMA_BASE_URL", f"http://{ollama_host}:11434")
        return ChatOllama(model=model_name, base_url=base_url)

    else:
        raise ValueError(
            f"Unsupported provider: {model_provider}. "
            f"StockPulse AI only supports FREE providers: Google (Gemini) and Ollama (local)."
        )
