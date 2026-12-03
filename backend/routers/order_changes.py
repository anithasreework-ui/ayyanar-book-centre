from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from sqlalchemy import text
from jose import jwt
import os
from database import get_db

router = APIRouter(prefix="/order-changes", tags=["Order Changes"])

SECRET_KEY = os.getenv("SECRET_KEY", "ayyanar2024secretkey")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)

# ===== Change the rules here =====
EDITABLE_STATUSES = {"pending"}
CANCELLABLE_STATUSES = {"pending", "confirmed"}

EDITABLE_FIELDS = [
    "delivery_address", "phone", "alt_phone",
    "pincode", "email", "country", "country_code",
]


def current_user_id(token: str = Depends(oauth2_scheme)) -> int:
    if not token:
        raise HTTPException(status_code=401, detail="Please login first!")
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        return int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Please login again!")


def order_columns(db: Session) -> set:
    rows = db.execute(text(
        "SELECT column_name FROM information_schema.columns "
        "WHERE table_name = 'orders'"
    )).fetchall()
    return {r[0] for r in rows}


def load_own_order(db: Session, order_id: int, user_id: int):
    row = db.execute(
        text("SELECT id, user_id, status FROM orders WHERE id = :id"),
        {"id": order_id},
    ).fetchone()
    if not row or row[1] != user_id:
        raise HTTPException(status_code=404, detail="Order not found")
    return row


@router.put("/{order_id}/details")
def edit_details(
    order_id: int,
    data: dict,
    db: Session = Depends(get_db),
    user_id: int = Depends(current_user_id),
):
    order = load_own_order(db, order_id, user_id)
    status = (order[2] or "").lower()
    if status not in EDITABLE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="This order is already confirmed, so details cannot be changed now. "
                   "Please call customer care on +91 9486208869.",
        )

    existing = order_columns(db)
    updates = {}
    for f in EDITABLE_FIELDS:
        if f in data and f in existing:
            v = str(data[f] or "").strip()
            if f == "phone" or f == "alt_phone":
                digits = "".join(c for c in v if c.isdigit())
                if v and not (7 <= len(digits) <= 15):
                    raise HTTPException(status_code=400, detail="Enter a valid phone number")
                if f == "phone" and not v:
                    raise HTTPException(status_code=400, detail="Phone number is required")
            if f == "delivery_address":
                if not v:
                    raise HTTPException(status_code=400, detail="Address is required")
                if len(v) > 500:
                    raise HTTPException(status_code=400, detail="Address is too long")
            if f == "pincode" and v and not (3 <= len(v) <= 10):
                raise HTTPException(status_code=400, detail="Enter a valid pincode")
            updates[f] = v

    if not updates:
        raise HTTPException(status_code=400, detail="Nothing to update")

    # Column names come only from the fixed list above, never from the user
    set_sql = ", ".join(f"{col} = :{col}" for col in updates)
    db.execute(
        text(f"UPDATE orders SET {set_sql} WHERE id = :oid"),
        {**updates, "oid": order_id},
    )
    db.commit()
    return {"message": "Order details updated!"}


@router.post("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(current_user_id),
):
    order = load_own_order(db, order_id, user_id)
    status = (order[2] or "").lower()
    if status not in CANCELLABLE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="This order is already packed or shipped, so it cannot be cancelled. "
                   "Please call customer care on +91 9486208869.",
        )

    refund_needed = False
    try:
        pay = db.execute(
            text("SELECT payment_method, status FROM payments WHERE order_id = :id"),
            {"id": order_id},
        ).fetchall()
        refund_needed = any(p[0] == "upi" and p[1] == "success" for p in pay)
    except Exception:
        db.rollback()

    db.execute(
        text("UPDATE orders SET status = 'cancelled' WHERE id = :id"),
        {"id": order_id},
    )
    db.commit()

    return {
        "message": "Order cancelled.",
        "refund_needed": refund_needed,
    }