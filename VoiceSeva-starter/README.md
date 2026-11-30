# VoiceSeva

A voice-first civic grievance reporting prototype built for Build for Bharat.

## What it does

- Accepts a civic complaint by typing or browser-based Hindi speech recognition.
- Classifies common civic issues using transparent keyword rules.
- Assigns a simple priority (High / Normal).
- Saves complaints in SQLite and generates a reference ID.
- Lets citizens look up a complaint using that reference ID.

## Run with Docker

Requirements: Docker Desktop with Docker Compose.

```bash
docker compose up --build
```

Open http://localhost:3000

The app and API start without API keys. The SQLite database is stored in a Docker volume.

## Run locally (without Docker)

Backend:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install fastapi uvicorn pydantic
uvicorn backend.main:app --reload --port 8000
```

Frontend (in another terminal):

```bash
cd frontend
npm install
npm run dev
```

For local development, update `API` in `frontend/src/App.jsx` to `http://localhost:8000/api`.

## Important prototype notes

- Speech recognition is provided by the browser and may require an internet connection and microphone permission.
- Classification is rule-based; it is a demonstration, not an official government integration.
- Do not enter sensitive personal information. Use test data for demonstrations.
- No external AI or government API keys are required to start the application.

## Demo flow

1. Open the app.
2. Enter a name, test phone number and locality.
3. Speak or type a civic issue (for example, a pothole or water leak).
4. Submit and note the generated reference ID.
5. Paste the ID into Track your complaint.
