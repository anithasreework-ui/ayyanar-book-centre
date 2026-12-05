from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import get_db
from routers.uploads import require_admin

router = APIRouter(prefix="/product-images", tags=["Product Images"])
MAX_IMAGES = 6


def ensure_product_images_table(db: Session):
    db.execute(text("""
        CREATE TABLE IF NOT EXISTS product_images (
            id SERIAL PRIMARY KEY,
            product_id INTEGER NOT NULL,
            url VARCHAR(1000) NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 0
        )
    """))
    db.commit()


@router.get("/{product_id}")
def get_images(product_id: int, db: Session = Depends(get_db)):
    ensure_product_images_table(db)
    rows = db.execute(
        text("SELECT url FROM product_images WHERE product_id = :pid "
             "ORDER BY sort_order, id"),
        {"pid": product_id},
    ).fetchall()
    urls = [r[0] for r in rows]
    if not urls:  # older products that only have one image_url
        row = db.execute(
            text("SELECT image_url FROM products WHERE id = :pid"),
            {"pid": product_id},
        ).fetchone()
        if row and row[0]:
            urls = [row[0]]
    return {"images": urls}


@router.put("/{product_id}")
def set_images(
    product_id: int,
    data: dict,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    ensure_product_images_table(db)  # Ensure the table exists
    urls = [
        u for u in (data.get("images") or [])
        if isinstance(u, str) and u.startswith("http")
    ][:MAX_IMAGES]

    exists = db.execute(
        text("SELECT 1 FROM products WHERE id = :pid"), {"pid": product_id}
    ).fetchone()
    if not exists:
        raise HTTPException(status_code=404, detail="Product not found")

    db.execute(text("DELETE FROM product_images WHERE product_id = :pid"),
               {"pid": product_id})
    for i, u in enumerate(urls):
        db.execute(
            text("INSERT INTO product_images (product_id, url, sort_order) "
                 "VALUES (:pid, :url, :o)"),
            {"pid": product_id, "url": u, "o": i},
        )
    db.execute(
        text("UPDATE products SET image_url = :first WHERE id = :pid"),
        {"first": urls[0] if urls else None, "pid": product_id},
    )
    db.commit()
    return {"message": "Images saved", "count": len(urls)}