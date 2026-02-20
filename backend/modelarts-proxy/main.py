from fastapi import FastAPI, HTTPException, UploadFile, File, Request
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
import os
import httpx
import json
import time
from typing import Optional

# IAM ve ModelArts konfigürasyonu
IAM_ENDPOINT = "https://iam.ap-southeast-3.myhuaweicloud.com/v3/auth/tokens"
MODELARTS_ENDPOINT = "https://infer-modelarts-ap-southeast-3.modelarts-infer.com"
MODELARTS_PATH = "/v1/infers/db37ac15-6ae6-4fa1-b894-4fd6282a0c64/predict"

# IAM kimlik bilgileri
IAM_DOMAIN = "tulinbabalikkopmaz"
IAM_USERNAME = "yusuf"
IAM_PASSWORD = "Yuci.ysf1."
IAM_PROJECT = "ap-southeast-3"

# Token cache
_cached_token: Optional[str] = None
_token_expires_at: Optional[float] = None

app = FastAPI(title="ModelArts Proxy Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

http_client = httpx.AsyncClient()

@app.on_event("shutdown")
async def shutdown_event():
    await http_client.aclose()

async def get_iam_token() -> str:
    """
    IAM'dan X-Subject-Token alır ve cache'ler.
    Token süresi dolmuşsa yeniden alır.
    """
    global _cached_token, _token_expires_at
    
    # Cache kontrolü - 5 dakika önceden yenile
    if _cached_token and _token_expires_at and time.time() < (_token_expires_at - 300):
        return _cached_token
    
    # IAM token isteği
    auth_payload = {
        "auth": {
            "identity": {
                "methods": ["password"],
                "password": {
                    "user": {
                        "domain": {"name": IAM_DOMAIN},
                        "name": IAM_USERNAME,
                        "password": IAM_PASSWORD
                    }
                }
            },
            "scope": {
                "project": {"name": IAM_PROJECT}
            }
        }
    }
    
    try:
        response = await http_client.post(
            IAM_ENDPOINT,
            json=auth_payload,
            headers={"Content-Type": "application/json"},
            timeout=30.0
        )
        response.raise_for_status()
        
        # X-Subject-Token'ı header'dan al
        token = response.headers.get("X-Subject-Token")
        if not token:
            raise HTTPException(status_code=500, detail="X-Subject-Token not found in IAM response")
        
        # Token süresini parse et (JSON body'den)
        try:
            token_data = response.json()
            expires_at = token_data.get("token", {}).get("expires_at")
            if expires_at:
                # ISO format: 2025-09-24T20:59:25.731000Z
                from datetime import datetime
                dt = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
                _token_expires_at = dt.timestamp()
        except:
            # Parse edilemezse 1 saat varsay
            _token_expires_at = time.time() + 3600
        
        _cached_token = token
        return token
        
    except httpx.RequestError as e:
        raise HTTPException(status_code=502, detail=f"IAM token request failed: {e}")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=f"IAM authentication failed: {e.response.text}")

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "endpoint": MODELARTS_ENDPOINT,
        "path": MODELARTS_PATH,
        "iam_domain": IAM_DOMAIN,
        "iam_username": IAM_USERNAME,
        "iam_project": IAM_PROJECT,
        "cached_token": bool(_cached_token),
        "token_expires_at": _token_expires_at
    }

@app.post("/infer")
async def proxy_infer(file: UploadFile = File(...)):
    """
    Multipart/form-data ile image dosyası alır ve ModelArts'e gönderir.
    Otomatik olarak IAM token alır ve kullanır.
    """
    # IAM token al
    try:
        token = await get_iam_token()
    except HTTPException as e:
        return {"error": f"Token alma hatası: {e.detail}"}
    
    # Dosya içeriğini oku
    try:
        file_content = await file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Dosya okuma hatası: {e}")
    
    # ModelArts'e multipart/form-data ile gönder
    try:
        files = {"file": (file.filename, file_content, file.content_type or "image/jpeg")}
        
        response = await http_client.post(
            f"{MODELARTS_ENDPOINT}{MODELARTS_PATH}",
            files=files,
            headers={
                "X-Auth-Token": token
            },
            timeout=30.0
        )
        
        # ModelArts yanıtını döndür
        return Response(
            content=response.content,
            status_code=response.status_code,
            media_type=response.headers.get("content-type", "application/json")
        )
        
    except httpx.RequestError as e:
        raise HTTPException(status_code=502, detail=f"ModelArts request failed: {e}")
    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=e.response.status_code, 
            detail=f"ModelArts inference failed: {e.response.text}"
        )

@app.post("/infer-raw")
async def proxy_infer_raw(request: Request):
    """
    Raw body ile inference (eski API uyumluluğu için)
    """
    # IAM token al
    try:
        token = await get_iam_token()
    except HTTPException as e:
        return {"error": f"Token alma hatası: {e.detail}"}
    
    body = await request.body()
    content_type = request.headers.get("content-type", "application/octet-stream")
    
    try:
        response = await http_client.post(
            f"{MODELARTS_ENDPOINT}{MODELARTS_PATH}",
            content=body,
            headers={
                "Content-Type": content_type,
                "X-Auth-Token": token
            },
            timeout=30.0
        )
        
        return Response(
            content=response.content,
            status_code=response.status_code,
            media_type=response.headers.get("content-type", "application/json")
        )
        
    except httpx.RequestError as e:
        raise HTTPException(status_code=502, detail=f"ModelArts request failed: {e}")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("MODELARTS_PROXY_PORT", "8011"))
    uvicorn.run(app, host="0.0.0.0", port=port)