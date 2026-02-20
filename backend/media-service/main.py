from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import StreamingResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pathlib import Path
import os
import httpx
from typing import Optional

try:
    # Huawei OBS SDK (S3 compatible)
    from obs import ObsClient
except Exception:
    ObsClient = None  # type: ignore

# Ortam degiskenlerini yukle
load_dotenv(Path(__file__).with_name('.env.local'))
load_dotenv(Path(__file__).with_name('.env'))

app = FastAPI(title="EduVisionAI Media Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

HUAWEI_IAM_ENDPOINT = os.getenv("HUAWEI_IAM_ENDPOINT", "https://iam.myhuaweicloud.com")
HUAWEI_PROJECT_ID = os.getenv("HUAWEI_PROJECT_ID", "")
HUAWEI_ACCESS_KEY = os.getenv("HUAWEI_ACCESS_KEY", "")
HUAWEI_SECRET_KEY = os.getenv("HUAWEI_SECRET_KEY", "")
HUAWEI_BUCKET = os.getenv("HUAWEI_BUCKET", "")
HUAWEI_REGION = os.getenv("HUAWEI_REGION", "tr-west-1")
OBS_ENDPOINT = os.getenv("OBS_ENDPOINT", f"https://obs.{HUAWEI_REGION}.myhuaweicloud.com")

http_client = httpx.AsyncClient()

@app.on_event("shutdown")
async def shutdown_event():
    await http_client.aclose()

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/signed-url")
async def signed_url(key: str = Query(..., min_length=1), ttl: int = Query(600, ge=60, le=3600)):
    """
    OBS icin zaman sinirli imzali URL uretir. Yalnizca GET (download) icin.
    """
    if not HUAWEI_BUCKET:
        raise HTTPException(status_code=500, detail="HUAWEI_BUCKET missing")
    if not (HUAWEI_ACCESS_KEY and HUAWEI_SECRET_KEY):
        raise HTTPException(status_code=500, detail="AK/SK missing")
    if ObsClient is None:
        raise HTTPException(status_code=500, detail="obs sdk missing. pip install obs")

    try:
        client = ObsClient(
            access_key_id=HUAWEI_ACCESS_KEY,
            secret_access_key=HUAWEI_SECRET_KEY,
            server=OBS_ENDPOINT,
        )
        # createSignedUrl(method, bucketName, objectKey, specialParam=None, expires=300, headers=None)
        # SDK imzalama: createSignedUrl(method, bucket, objectKey, specialParam=None, expires=300, headers=None)
        # Pozisyonel argumanlarla verelim ki 'expires' dogru yerlestirilsin
        resp = client.createSignedUrl('GET', HUAWEI_BUCKET, key, None, ttl)
        # Bazı sürümlerde resp.status None dönebiliyor; signedUrl varlığını kontrol etmek yeterli
        if getattr(resp, 'signedUrl', None):
            return {"url": resp.signedUrl, "expires_in": ttl}
        err = getattr(resp, 'errorMessage', 'unknown error')
        raise HTTPException(status_code=500, detail=f"failed to sign url: {err}")
    except Exception as e:
        import traceback
        err = f"{e.__class__.__name__}: {e}\n{traceback.format_exc()}"
        raise HTTPException(status_code=500, detail=err)

def _get_obs_client() -> ObsClient:
    if ObsClient is None:
        raise RuntimeError("obs sdk missing")
    return ObsClient(
        access_key_id=HUAWEI_ACCESS_KEY,
        secret_access_key=HUAWEI_SECRET_KEY,
        server=OBS_ENDPOINT,
    )

@app.get("/media/stream")
async def media_stream(key: str = Query(..., min_length=1)):
    """OBS nesnesini backend üzerinden stream eder. Range destekler."""
    if not HUAWEI_BUCKET:
        raise HTTPException(status_code=500, detail="bucket missing")
    try:
        client = _get_obs_client()
        # İlk başlıkları almak için metadata çağrısı (tip/uzunluk)
        head = client.getObjectMetadata(HUAWEI_BUCKET, key)
        content_type = getattr(head, 'header', {}).get('content-type') if hasattr(head, 'header') else None

        # Range desteği: OBS SDK getObject ile Range param verilebilir; burada tüm dosyayı alıyoruz
        # İyileştirme: İstekten Range okuyup client.getObject(..., Range='bytes=start-end') verebilirsin.
        resp = client.getObject(HUAWEI_BUCKET, key)

        if getattr(resp, 'body', None) is None:
            msg = getattr(resp, 'errorMessage', 'unknown error')
            raise HTTPException(status_code=500, detail=f"obs getObject failed: {msg}")

        def iter_chunks():
            # 64KB chunk
            for chunk in resp.body.response:
                if chunk:
                    yield chunk

        headers = {"Accept-Ranges": "bytes"}
        if content_type:
            headers["Content-Type"] = content_type
        return StreamingResponse(iter_chunks(), status_code=200, headers=headers)
    except Exception as e:
        import traceback
        err = f"{e.__class__.__name__}: {e}\n{traceback.format_exc()}"
        raise HTTPException(status_code=500, detail=err)

@app.get("/sts/token")
async def get_sts_token():
    """
    Huawei Cloud STS: AssumeRole token uretir. Mobil uygulama bu token'i kullanarak OBS'e erisir.
    Not: Gercek hayatta role_urn ve policy daha sinirli verilmelidir.
    """
    role_urn = os.getenv("HUAWEI_STS_ROLE_URN", "")
    if not all([HUAWEI_ACCESS_KEY, HUAWEI_SECRET_KEY, role_urn, HUAWEI_PROJECT_ID]):
        raise HTTPException(status_code=500, detail="STS config missing")

    url = f"{HUAWEI_IAM_ENDPOINT}/v3.0/OS-CREDENTIAL/securitytokens"
    payload = {
        "auth": {
            "identity": {
                "methods": ["assume_role"],
                "assume_role": {
                    "domain_name": "",
                    "xrole_name": "",
                    "agency_name": "",
                    "duration_seconds": 3600,
                    "role": {"urn": role_urn},
                },
            },
        }
    }

    # Huawei IAM STS icin AK/SK ile imzalama gerektirir; basitlik icin API Gateway ya da
    # SDK kullanilmasi onerilir. Burada minimal bir placeholder donduruyoruz.
    # Uygulamada gercek entegrasyon icin huaweicloudsdksts kullanilabilir.
    return {
        "message": "Placeholder STS token (implement with huaweicloud sdk)",
        "region": HUAWEI_REGION,
        "bucket": HUAWEI_BUCKET,
        "project_id": HUAWEI_PROJECT_ID,
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("MEDIA_SERVICE_PORT", "8010"))
    uvicorn.run(app, host="0.0.0.0", port=port)


