import logging
from sqlalchemy import text
import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse
from database import engine
import models
from collections import defaultdict
import time
from routers import (
    auth, products, chatbot, recommend,
    admin, orders, wholesale, excel_upload,
    settings, payment, advertisements,
    uploads, product_images, order_changes
)

logger = logging.getLogger("uvicorn.error")
try:
    models.Base.metadata.create_all(bind=engine)
    with engine.begin() as conn:
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS product_images (
                id SERIAL PRIMARY KEY,
                product_id INTEGER NOT NULL,
                url VARCHAR(1000) NOT NULL,
                sort_order INTEGER NOT NULL DEFAULT 0
            )
        """))
except Exception as e:
    logger.error(f"Database not reachable at startup: {e}")

app = FastAPI(title="Ayyanar Book Centre API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

request_counts = defaultdict(list)


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    client_ip = request.client.host
    now = time.time()
    request_counts[client_ip] = [
        t for t in request_counts[client_ip]
        if now - t < 60
    ]
    if len(request_counts[client_ip]) > 100:
        return JSONResponse(
            status_code=429,
            content={"detail": "Too many requests!"}
        )
    request_counts[client_ip].append(now)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    return response


app.include_router(auth.router)
app.include_router(products.router)
app.include_router(chatbot.router)
app.include_router(recommend.router)
app.include_router(admin.router)
app.include_router(orders.router)
app.include_router(wholesale.router)
app.include_router(excel_upload.router)
app.include_router(settings.router)
app.include_router(payment.router)
app.include_router(advertisements.router)
app.include_router(uploads.router)
app.include_router(product_images.router)
app.include_router(order_changes.router)


@app.get("/")
def home():
    return {
        "message": "Ayyanar Book Centre API Running! 🚀"
    }


@app.get("/ping")
def ping():
    return {
        "status": "alive",
        "shop": "Ayyanar Book Centre",
        "location": "Dindigul, Tamil Nadu"
    }


@app.get("/health/db")
def health_db():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"database": "ok"}
    except Exception as e:
        logging.getLogger("uvicorn.error").error(f"DB health check failed: {e}")
        return JSONResponse(status_code=503, content={"database": "down"})


@app.get("/health/storage")
def health_storage():
    configured = bool(uploads.SUPABASE_URL and uploads.SUPABASE_KEY)
    bucket_status = None
    bucket_names = []

    if configured:
        try:
            response = uploads.requests.get(
                f"{uploads.SUPABASE_URL}/storage/v1/bucket",
                headers=uploads.supabase_headers(),
                timeout=15,
            )
            bucket_status = response.status_code
            if response.status_code == 200:
                bucket_names = sorted(
                    bucket.get("name", "")
                    for bucket in response.json()
                    if bucket.get("name")
                )
        except Exception:
            bucket_status = "unreachable"

    return {
        "configured": configured,
        "supabase_url": bool(uploads.SUPABASE_URL),
        "supabase_key": bool(uploads.SUPABASE_KEY),
        "env_names_found": sorted(k for k in os.environ if "SUPA" in k.upper()),
        "bucket_api_status": bucket_status,
        "bucket_names": bucket_names,
    }