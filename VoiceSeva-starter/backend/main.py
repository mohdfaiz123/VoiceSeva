from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pathlib import Path
from datetime import datetime, timezone
import sqlite3
import uuid
import re
import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("DB_PATH", str(ROOT / "voiceseva.db")))

app = FastAPI(title="VoiceSeva API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ComplaintIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=10, max_length=15)
    location: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=10, max_length=2000)

class StatusIn(BaseModel):
    reference: str

def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with connect() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS complaints (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                reference TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                location TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                priority TEXT NOT NULL,
                summary TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

init_db()

CATEGORY_KEYWORDS = {
    "Roads and potholes": ["road", "pothole", "खड्डा", "सड़क", "सadak", "गड्ढा"],
    "Water supply": ["water", "पानी", "पाइप", "pipeline", "leak", "नल"],
    "Electricity": ["electricity", " बिजली", "बिजली", "power cut", "street light", "लाइट"],
    "Waste management": ["garbage", "waste", "कचरा", "सफाई", "नाली", "drain"],
    "Public safety": ["safety", "danger", "accident", "खतरा", "दुर्घटना"],
}

URGENT_TERMS = [
    "urgent", "emergency", "danger", "accident", "खतरा", "आपातकाल",
    "बहुत जरूरी", "जल्दी", "fire", "आग", "electric shock"
]

def classify(text: str):
    normalized = text.lower()
    category = "General civic issue"
    best_score = 0
    for label, words in CATEGORY_KEYWORDS.items():
        score = sum(1 for word in words if word.lower() in normalized)
        if score > best_score:
            category, best_score = label, score
    priority = "High" if any(term in normalized for term in URGENT_TERMS) else "Normal"
    return category, priority

def make_summary(text: str):
    clean = re.sub(r"\s+", " ", text).strip()
    if len(clean) <= 180:
        return clean
    return clean[:177].rsplit(" ", 1)[0] + "..."

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "VoiceSeva"}

@app.post("/api/complaints")
def create_complaint(payload: ComplaintIn):
    category, priority = classify(payload.description)
    reference = "VS-" + uuid.uuid4().hex[:8].upper()
    created_at = datetime.now(timezone.utc).isoformat()
    summary = make_summary(payload.description)
    with connect() as conn:
        conn.execute("""
            INSERT INTO complaints
            (reference, name, phone, location, description, category,
             priority, summary, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            reference, payload.name, payload.phone, payload.location,
            payload.description, category, priority, summary,
            "Submitted", created_at
        ))
    return {
        "reference": reference,
        "category": category,
        "priority": priority,
        "summary": summary,
        "status": "Submitted",
        "created_at": created_at
    }

@app.post("/api/status")
def get_status(payload: StatusIn):
    reference = payload.reference.strip().upper()
    with connect() as conn:
        row = conn.execute(
            "SELECT reference, category, priority, summary, status, created_at "
            "FROM complaints WHERE reference = ?", (reference,)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="No complaint found for this reference.")
    return dict(row)

@app.get("/api/complaints")
def list_complaints():
    with connect() as conn:
        rows = conn.execute(
            "SELECT reference, name, location, category, priority, summary, status, created_at "
            "FROM complaints ORDER BY id DESC LIMIT 50"
        ).fetchall()
    return [dict(row) for row in rows]


# Serve the built React application from the same container in production.
FRONTEND_DIST = ROOT.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    @app.get("/")
    def frontend_home():
        return FileResponse(FRONTEND_DIST / "index.html")

    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
