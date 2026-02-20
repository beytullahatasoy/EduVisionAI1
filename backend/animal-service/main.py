from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pathlib import Path
import httpx
import os

# .env.local ve .env yükle (lokal geliştirirken işimizi görsün)
load_dotenv(Path(__file__).with_name(".env.local"))
load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI(title="EduVisionAI Animal Service", version="1.0.0")

# CORS (gerekirse ileride originleri kısıtlarız)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FREESOUND_KEY = os.getenv("FREESOUND_KEY", "")
http_client = httpx.AsyncClient()

@app.on_event("shutdown")
async def shutdown_event():
    await http_client.aclose()

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/animal-sounds")
async def animal_sounds(q: str = Query(..., min_length=1), limit: int = 6):
    """
    FreeSound araması. Bu servis anahtarı kendi .env.local dosyasından okur.
    """
    if not FREESOUND_KEY:
        raise HTTPException(status_code=500, detail="FREESOUND_KEY missing")

    # TR -> EN basit eşleşme
    tr_map = {
        "kedi": "cat", "köpek": "dog", "kuş": "bird", "kus": "bird",
        "inek": "cow", "aslan": "lion", "tavuk": "chicken", "horoz": "rooster",
        "at": "horse", "kurt": "wolf", "fil": "elephant", "ördek": "duck",
        "tilki": "fox", "tavşan": "rabbit", "balık": "fish",
    }
    query = tr_map.get(q.lower(), q)

    url = "https://freesound.org/apiv2/search/text/"
    params = {
        "query": query,
        "page_size": limit,
        "fields": "id,name,tags,previews,duration,url",
        "sort": "rating_desc",
    }
    headers = {"Authorization": f"Token {FREESOUND_KEY}"}

    try:
        r = await http_client.get(url, params=params, headers=headers, timeout=10.0)
    except httpx.RequestError as e:
        raise HTTPException(status_code=503, detail=f"FreeSound upstream error: {e!r}")

    if r.status_code != 200:
        raise HTTPException(status_code=r.status_code, detail=r.text)

    data = r.json()
    items = []
    for hit in data.get("results", []):
        previews = hit.get("previews") or {}
        preview = previews.get("preview-hq-mp3") or previews.get("preview-lq-mp3") or ""
        if not preview:
            continue
        items.append({
            "id": hit.get("id"),
            "name": (hit.get("name") or "sound").strip(),
            "tags": hit.get("tags") or [],
            "duration": round(hit.get("duration", 0) or 0),
            "previewMp3": preview,
            "source": hit.get("url"),
        })

    return {"items": items}

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("ANIMAL_SERVICE_PORT", "8004"))
    uvicorn.run(app, host="0.0.0.0", port=port)
