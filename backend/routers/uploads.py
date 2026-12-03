from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.security import OAuth2PasswordBearer
from jose import jwt
from PIL import Image, ImageOps
import io, os, uuid, requests
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/uploads", tags=["Uploads"])

SECRET_KEY = os.getenv("SECRET_KEY", "ayyanar2024secretkey")
SUPABASE_URL = (
    os.getenv("SUPABASE_URL")
    or os.getenv("VITE_SUPABASE_URL")
    or ""
).rstrip("/")
SUPABASE_KEY = (
    os.getenv("SUPABASE_SERVICE_KEY")
    or os.getenv("SUPABASE_ANON_KEY")
    or os.getenv("SUPABASE_KEY")
    or ""
)
BUCKET = "product-images"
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

    # Ensure the bucket exists and is public
    bucket_check = requests.post(
        f"{SUPABASE_URL}/storage/v1/bucket",
        headers={
            "Authorization": f"Bearer {SUPABASE_KEY}",
            "apikey": SUPABASE_KEY,
            "Content-Type": "application/json",
        },
        json={"name": BUCKET, "public": True},
        timeout=30,
    )
    if bucket_check.status_code not in (200, 201, 400, 409):
        raise HTTPException(status_code=502, detail="Could not access Supabase Storage bucket")

    path = f"{folder}/{uuid.uuid4().hex}.webp"
    r = requests.post(
        f"{SUPABASE_URL}/storage/v1/object/{BUCKET}/{path}",
        headers={
            "Authorization": f"Bearer {SUPABASE_KEY}",
            "apikey": SUPABASE_KEY,
            "Content-Type": "image/webp",
            "Cache-Control": "public, max-age=31536000",
            "x-upsert": "true",
        },
        data=data,
        timeout=30,
    )
    if r.status_code not in (200, 201):
        raise HTTPException(status_code=502, detail="Storage upload failed")

    return {"url": f"{SUPABASE_URL}/storage/v1/object/public/{BUCKET}/{path}"}