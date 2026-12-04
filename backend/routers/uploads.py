from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.security import OAuth2PasswordBearer
from jose import jwt
from PIL import Image, ImageOps
import io, os, uuid, requests
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/uploads", tags=["Uploads"])

SECRET_KEY = os.getenv("SECRET_KEY", "ayyanar2024secretkey")
SUPABASE_URL = (os.getenv("SUPABASE_URL") or "").strip().rstrip("/")
if SUPABASE_URL.endswith("/rest/v1"):
    SUPABASE_URL = SUPABASE_URL[:-len("/rest/v1")]
SUPABASE_KEY = (
    os.getenv("SUPABASE_SERVICE_KEY") or os.getenv("SUPABASE_SECRET_KEY") or ""
).strip()
BUCKET = os.getenv("STORAGE_BUCKET", "product-images").strip()
MAX_MB = 10
ALLOWED_FOLDERS = {"products", "ads", "categories", "bills"}

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


def require_admin(token: str = Depends(oauth2_scheme)):
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated!")
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token!")
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only!")
    return payload


def supabase_headers(content_type: str = None):
    headers = {
        "apikey": SUPABASE_KEY,
    }
    if SUPABASE_KEY.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {SUPABASE_KEY}"
    if content_type:
        headers["Content-Type"] = content_type
    return headers


@router.post("/image")
def upload_image(
    file: UploadFile = File(...),
    folder: str = "products",
    admin=Depends(require_admin),
):
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(
            status_code=500,
            detail="Storage not configured: set SUPABASE_URL and SUPABASE_SERVICE_KEY on Render"
        )
    if folder not in ALLOWED_FOLDERS:
        raise HTTPException(status_code=400, detail="Invalid folder")

    raw = file.file.read()
    if len(raw) > MAX_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail=f"Image too large (max {MAX_MB} MB)")

    try:
        img = Image.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
            bg = Image.new("RGB", img.size, "white")
            bg.paste(img, mask=img.split()[3])
            img = bg
        else:
            img = img.convert("RGB")
        img.thumbnail((1200, 1200))
        out = io.BytesIO()
        img.save(out, format="WEBP", quality=82)
        data = out.getvalue()
    except Exception:
        raise HTTPException(status_code=400, detail="This file is not a valid image")

    path = f"{folder}/{uuid.uuid4().hex}.webp"
    r = requests.post(
        f"{SUPABASE_URL}/storage/v1/object/{BUCKET}/{path}",
        headers={
            **supabase_headers("image/webp"),
            "Cache-Control": "public, max-age=31536000",
            "x-upsert": "true",
        },
        data=data,
        timeout=30,
    )

    if r.status_code in (401, 403):
        raise HTTPException(
            status_code=502,
            detail="Supabase storage key is unauthorized or lacks Storage permissions",
        )
    if r.status_code == 404:
        raise HTTPException(
            status_code=502,
            detail="Supabase project or bucket 'product-images' was not found. Check SUPABASE_URL and bucket name",
        )
    if r.status_code not in (200, 201):
        raise HTTPException(
            status_code=502,
            detail=f"Supabase upload failed (HTTP {r.status_code})",
        )

    return {"url": f"{SUPABASE_URL}/storage/v1/object/public/{BUCKET}/{path}"}


@router.get("/status")
def storage_status():
    info = {
        "configured": bool(SUPABASE_URL and SUPABASE_KEY),
        "url_host": SUPABASE_URL.replace("https://", "") if SUPABASE_URL else None,
        "bucket_expected": BUCKET,
        "env_names_found": sorted(k for k in os.environ if "SUPA" in k.upper()),
    }
    if not (SUPABASE_URL and SUPABASE_KEY):
        return info
    try:
        r = requests.get(
            f"{SUPABASE_URL}/storage/v1/bucket",
            headers={
                "apikey": SUPABASE_KEY,
                "Authorization": f"Bearer {SUPABASE_KEY}",
            },
            timeout=15,
        )
        info["storage_http_status"] = r.status_code
        if r.status_code == 200:
            names = [b.get("name") or b.get("id") for b in r.json()]
            info["bucket_names"] = names
            info["bucket_found"] = BUCKET in names
        else:
            info["storage_message"] = r.text[:200]
    except Exception as e:
        info["storage_error"] = str(e)[:200]
    return info