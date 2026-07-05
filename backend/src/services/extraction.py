# backend/src/services/extraction.py
import io
import re
from dataclasses import dataclass

from pdfminer.high_level import extract_text
from pdfminer.pdfdocument import PDFDocument
from pdfminer.pdfpage import (
    PDFPage,  # noqa: F401  (imported to trigger encryption check)
)
from pdfminer.pdfparser import PDFParser

_DOI_RE = re.compile(r"10\.\d{4,9}/[^\s\"<>]+")


@dataclass
class ExtractedData:
    text: str
    pdf_title: str | None
    pdf_author: str | None
    pdf_doi: str | None


def extract_pdf(raw_bytes: bytes) -> ExtractedData:
    """Extract text and metadata from a PDF byte string.

    Raises ValueError("not_pdf") if the bytes are not a valid PDF.
    Raises ValueError("encrypted_pdf") if the PDF is password-protected.
    """
    if raw_bytes[:5] != b"%PDF-":
        raise ValueError("not_pdf")

    buf = io.BytesIO(raw_bytes)

    pdf_title: str | None = None
    pdf_author: str | None = None
    pdf_doi: str | None = None

    # --- Read embedded Info dict ---
    try:
        parser = PDFParser(buf)
        doc = PDFDocument(parser)
        if doc.info:
            info = doc.info[0]
            pdf_title = _decode(info.get("Title"))
            pdf_author = _decode(info.get("Author"))
            doi_raw = _decode(info.get("doi")) or _decode(info.get("DOI"))
            if doi_raw:
                m = _DOI_RE.search(doi_raw)
                if m:
                    pdf_doi = m.group(0)
    except Exception as exc:
        _raise_if_encrypted(exc)
        # Other parse errors are non-fatal; continue with empty metadata

    # --- Extract body text (first 15 pages) ---
    buf.seek(0)
    try:
        text = extract_text(buf, maxpages=15) or ""
    except Exception as exc:
        _raise_if_encrypted(exc)
        text = ""

    text = text.strip()[:5000]

    # Scan body text for DOI if not found in Info dict
    if not pdf_doi:
        m = _DOI_RE.search(text)
        if m:
            pdf_doi = m.group(0)

    return ExtractedData(
        text=text,
        pdf_title=pdf_title,
        pdf_author=pdf_author,
        pdf_doi=pdf_doi,
    )


def _raise_if_encrypted(exc: Exception) -> None:
    msg = str(exc).lower()
    if (
        "password" in msg
        or "encrypt" in msg
        or "pdfpassword" in type(exc).__name__.lower()
    ):
        raise ValueError("encrypted_pdf") from exc


def _decode(value: object) -> str | None:
    if value is None:
        return None
    if isinstance(value, bytes):
        for enc in ("utf-8", "latin-1"):
            try:
                decoded = value.decode(enc).strip()
                return decoded or None
            except Exception:
                continue
        return None
    result = str(value).strip()
    return result or None
