# backend/src/config.py
import os

from dotenv import load_dotenv

load_dotenv()  # loads backend/.env or project-root .env if present

GEMINI_API_KEY: str | None = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
GEMINI_TIMEOUT: int = int(os.getenv("GEMINI_TIMEOUT", "30"))

CROSSREF_MAILTO: str = os.getenv("CROSSREF_MAILTO", "paperx@example.com")
CROSSREF_TIMEOUT: int = int(os.getenv("CROSSREF_TIMEOUT", "8"))
# Minimum confidence to accept a Crossref match (0.0–1.0)
CROSSREF_CONFIDENCE_THRESHOLD: float = 0.70

MAX_UPLOAD_BYTES: int = int(os.getenv("MAX_UPLOAD_BYTES", str(50 * 1024 * 1024)))
