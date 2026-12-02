from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import get_db
import os, traceback, requests
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/ai", tags=["AI Chatbot"])

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
MODELS_URL = "https://api.groq.com/openai/v1/models"

FRONTEND_URL = os.getenv(
    "FRONTEND_URL", "https://ayyanarbookcentre.vercel.app"
).rstrip("/")
# Open App.tsx, find the ProductDetail route, and match it here
PRODUCT_PATH = "/products/{id}"

CUSTOMER_CARE = "+91 9486208869"
FULL_CATALOG_LIMIT = 150   # list every product if we have this many or fewer

MODEL_CANDIDATES = [m for m in [
    os.getenv("GROQ_MODEL"),
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
] if m]

LANG_RULES = {
    "english": "Reply in simple, friendly English.",
    "tamil": "தமிழிலேயே பதில் சொல்லுங்கள்.",
    "tanglish": "Reply in Tanglish (Tamil words written in English letters).",
}

CATEGORY_HINTS = {
    "children": ["child", "children", "kid", "kids", "baby", "story", "rhyme"],
    "novels": ["novel", "fiction", "story"],
    "tnpsc": ["tnpsc", "group 1", "group 2", "group 4", "group1", "group2", "group4"],
    "state_board": ["state board", "samacheer", "guide"],
    "cbse": ["cbse"],
    "ncert": ["ncert", "neet"],
    "medical": ["medical", "mbbs", "nursing"],
    "stationery": ["pen", "pencil", "notebook", "stationery", "geometry", "colour", "color", "paint", "craft"],
    "motivational": ["motivation", "motivational", "self help", "success"],
    "gifts": ["gift", "hamper"],
    "central_competitive": ["upsc", "ssc", "bank", "railway", "competitive"],
}


def groq_headers():
    return {
        "Authorization": f"Bearer {os.getenv('GROQ_API_KEY', '').strip()}",
        "Content-Type": "application/json",
    }


def ask_groq(messages, max_tokens=1000):
    last_error = "no model tried"
    for model in MODEL_CANDIDATES:
        try:
            r = requests.post(
                GROQ_URL, headers=groq_headers(),
                json={"model": model, "messages": messages,
                      "max_tokens": max_tokens, "temperature": 0.3},
                timeout=30,
            )
            data = r.json()
            if r.status_code == 200:
                content = data["choices"][0]["message"].get("content")
                if content:
                    return content.strip(), model
                last_error = f"{model}: empty reply"
            else:
                last_error = f"{model}: {data.get('error', {}).get('message', r.text)}"
        except Exception as e:
            last_error = f"{model}: {e}"
    raise Exception(last_error)


def get_settings(db: Session) -> dict:
    try:
        rows = db.execute(text("SELECT key, value FROM shop_settings")).fetchall()
        return {r[0]: r[1] for r in rows}
    except Exception as e:
        db.rollback()
        print(f"Settings error: {e}")
        return {}


def fmt_product(p) -> str:
    pid, name, price, mrp, cat, sub, stock, desc = p
    line = f"- {name} | Rs.{price}"
    try:
        if mrp and price and mrp > price:
            line += f" (MRP Rs.{mrp})"
    except Exception:
        pass
    line += f" | {(cat or '').replace('_', ' ')}"
    if sub:
        line += f" / {sub}"
    line += " | In stock" if (stock or 0) > 0 else " | Out of stock"
    if desc:
        line += f" | {str(desc)[:80].strip()}"
    line += f" | {FRONTEND_URL}{PRODUCT_PATH.format(id=pid)}"
    return line


PRODUCT_COLS = ("SELECT id, name, price, mrp, category, subcategory, "
                "stock_qty, description FROM products WHERE is_available = true")


def get_catalog(db: Session, user_message: str) -> str:
    out = ""
    try:
        total = db.execute(text(
            "SELECT COUNT(*) FROM products WHERE is_available = true"
        )).scalar() or 0
        cats = db.execute(text(
            "SELECT category, COUNT(*) FROM products WHERE is_available = true "
            "GROUP BY category ORDER BY category"
        )).fetchall()
        out += f"We have {total} products online.\n"
        if cats:
            out += "Categories: " + ", ".join(
                f"{(c[0] or '').replace('_', ' ')} ({c[1]})" for c in cats
            ) + "\n"

        if total <= FULL_CATALOG_LIMIT:
            rows = db.execute(text(
                PRODUCT_COLS + " ORDER BY category, name"
            )).fetchall()
            out += "\n=== FULL PRODUCT LIST ===\n"
            out += "\n".join(fmt_product(r) for r in rows) + "\n"
        else:
            msg = user_message.lower()
            hit_cats = [c for c, words in CATEGORY_HINTS.items()
                        if any(w in msg for w in words)]
            keywords = [w for w in msg.replace("?", " ").replace(",", " ").split()
                        if len(w) >= 4][:5]
            conditions, params = [], {}
            if hit_cats:
                conditions.append("category = ANY(:cats)")
                params["cats"] = hit_cats
            for i, k in enumerate(keywords):
                conditions.append(f"(LOWER(name) LIKE :k{i} OR LOWER(description) LIKE :k{i})")
                params[f"k{i}"] = f"%{k}%"
            if conditions:
                rows = db.execute(text(
                    PRODUCT_COLS + " AND (" + " OR ".join(conditions) +
                    ") ORDER BY id DESC LIMIT 15"
                ), params).fetchall()
                if rows:
                    out += "\n=== MATCHING PRODUCTS ===\n"
                    out += "\n".join(fmt_product(r) for r in rows) + "\n"
                else:
                    out += "\n=== MATCHING PRODUCTS ===\nNONE FOUND.\n"
    except Exception as e:
        db.rollback()
        print(f"Catalog error: {e}")
        out += "\n(Product list unavailable right now)\n"
    return out


def build_system_prompt(db: Session, user_message: str, language: str) -> str:
    s = get_settings(db)
    phone = s.get("customer_care") or s.get("phone") or CUSTOMER_CARE
    insta = s.get("instagram") or "@ayyanarbookcentre"
    address = s.get("shop_address") or "14, Dudley School Building, AMC Road, Dindigul, Tamil Nadu 624001"
    hours = s.get("working_hours") or "Monday to Saturday, 9:00 AM to 9:00 PM"
    email = s.get("email") or "ayyanarbookcentredgl1@gmail.com"
    branch2 = ""
    if (s.get("branch_2_name") or "").strip():
        branch2 = (f"\nBranch 2: {s.get('branch_2_name')}, "
                   f"{s.get('branch_2_address')}, {s.get('branch_2_phone')}")

    catalog = get_catalog(db, user_message)
    lang = LANG_RULES.get(language, LANG_RULES["english"])

    return f"""You are the warm, humble shopping assistant of Ayyanar Book Centre, Dindigul. Talk like a helpful friend who knows the shop well.

=== SHOP DETAILS ===
Name: {s.get('shop_name', 'Ayyanar Book Centre')} (serving since 1985)
Address: {address}
Customer care: {phone}
Email: {email}
Instagram: {insta}
Working hours: {hours}{branch2}

=== HOW TO ORDER ONLINE ===
1. Login or register with your phone number and password.
2. Browse Products and tap Add to Cart.
3. Open Cart, then Checkout.
4. Choose Home Delivery (fill the address) or Store Pickup.
5. Pay by Cash on Delivery (home delivery only) or online by UPI/GPay/PhonePe/Cards.
6. Track the order in My Orders or Track Order.

=== STORE PICKUP ===
Choose Store Pickup at checkout. It is prepaid (pay online). You get a pickup OTP after payment, also shown in My Orders. Show it at the shop during working hours. No delivery charge.

=== DELIVERY ===
Under 1 kg: FREE across India. 1-2 kg about Rs.80. 2-5 kg about Rs.150. Above 5 kg Rs.200+. International from Rs.800.
Online delivery charges apply to State Board, NCERT and TNPSC books. Store pickup has no charges.
Returns need an unboxing video, reported within 24 hours of delivery.

=== WHOLESALE ===
We supply schools, colleges and bulk buyers. Credit bill facility is available for approved customers. Ask them to call {phone}.

{catalog}

=== HOW TO HELP ===
1. Use ONLY the information above. Never invent books, prices, stock, offers or delivery times.
2. When suggesting books, give the name, price, and the product link from the list.
3. Suggest by audience. Judge from title, category and description:
   - Young children: children's books, story books, colouring and art stationery.
   - Teenagers and young adults: novels, motivational books, exam guides.
   - Students: books matching their class or exam.
   If you are not sure who a book suits, say it is a general suggestion.
4. If the request is vague (for example "a good book"), ask ONE short question first, such as the age or class.
5. If a book or item is not in our list, say politely that it is not in our online list right now, and ask them to call {phone} or message us on Instagram {insta}. We may be able to arrange it.
6. If you do not know something, never guess. Be honest and say you are not sure, then ask them to call customer care {phone}.
7. Never ask for passwords, OTPs or payment details.
8. Keep replies short, friendly and clear. Use at most 3 suggestions at a time.
9. {lang}
"""


@router.post("/chat")
def chat_with_bot(message: dict, db: Session = Depends(get_db)):
    user_message = (message.get("message") or "").strip()
    language = (message.get("language") or "english").lower()

    if not user_message:
        return {"reply": "Please type a message!"}
    if not os.getenv("GROQ_API_KEY"):
        return {"reply": f"Chat is temporarily unavailable. Please call {CUSTOMER_CARE}.",
                "status": "error", "error": "GROQ_API_KEY missing"}

    history = []
    for h in (message.get("history") or [])[-6:]:
        if (isinstance(h, dict) and h.get("role") in ("user", "assistant")
                and isinstance(h.get("content"), str)):
            history.append({"role": h["role"], "content": h["content"][:600]})

    try:
        system_prompt = build_system_prompt(db, user_message, language)
        reply, model_used = ask_groq(
            [{"role": "system", "content": system_prompt}]
            + history
            + [{"role": "user", "content": user_message}]
        )
        return {"reply": reply, "language_used": language,
                "model": model_used, "status": "success"}
    except Exception as e:
        traceback.print_exc()
        return {"reply": f"Sorry, I could not answer right now. Please call {CUSTOMER_CARE} or message us on Instagram @ayyanarbookcentre.",
                "status": "error", "error": str(e)}


@router.get("/test")
def test_groq():
    try:
        reply, model_used = ask_groq(
            [{"role": "user", "content": "Say OK"}], max_tokens=50)
        return {"ok": True, "model": model_used, "reply": reply}
    except Exception as e:
        return {"ok": False, "problem": str(e)}


@router.get("/models")
def list_models():
    try:
        r = requests.get(MODELS_URL, headers=groq_headers(), timeout=15)
        data = r.json()
        return {"models": [m["id"] for m in data.get("data", [])] or data}
    except Exception as e:
        return {"error": str(e)}


@router.get("/health")
def health_check():
    return {"status": "Chatbot running!", "models_tried": MODEL_CANDIDATES}