"""ACTORHUB in a FastAPI app: a session route, a signed webhook route, and a page.

    uvicorn main:app --reload --port 3000
"""
import os
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse

from actorhub import (
    ActorHubError,
    AsyncActorHub,
    WebhookEvents,
    WebhookVerificationError,
    construct_webhook_event_v2,
)

# Server secrets, from the environment. Never send them to the browser.
API_KEY = os.environ.get("ACTORHUB_API_KEY", "")
WEBHOOK_SECRET = os.environ.get("ACTORHUB_WEBHOOK_SECRET", "")

app = FastAPI()
# Leave base_url unset: the SDK already points at https://api.actorhub.ai.
actorhub = AsyncActorHub(api_key=API_KEY)
STATIC = Path(__file__).parent / "static"

# Use your database in production: an event can arrive more than once, always with the same id.
seen: set = set()


def current_user() -> Optional[dict]:
    """The signed-in user. A stand-in: replace it with your own auth.
    Never take the id, name or role from the browser."""
    return {"id": "demo-user-1", "name": "Demo User", "email": "demo@example.com"}


@app.get("/")
async def page() -> FileResponse:
    return FileResponse(STATIC / "index.html")


@app.get("/api/actorhub/session")
async def session() -> JSONResponse:
    user = current_user()
    if user is None:
        raise HTTPException(401, "Sign in first.")
    try:
        s = await actorhub.embed.create_session(
            role="client",
            # ref is your own stable id for the person. Send an email you verified: talent_signup uses it.
            end_user={"ref": str(user["id"]), "name": user["name"], "email": user["email"]},
            # Buying, then the talent's side: join as talent, and their dashboard.
            screens=["marketplace", "talent", "checkout", "licenses", "talent_signup", "talent_home"],
            locale="en",
            ttl_minutes=60,
        )
    except ActorHubError as e:
        print("ACTORHUB create_session failed:", e)
        raise HTTPException(502, "Could not open the screens.")
    # The url carries a short-lived token in its fragment: never store, cache or log it.
    return JSONResponse(
        {"url": s.url, "expires_at": s.expires_at, "test_mode": s.test_mode},
        headers={"Cache-Control": "no-store"},
    )


@app.post("/hooks/actorhub")
async def actorhub_webhook(request: Request) -> Response:
    if not WEBHOOK_SECRET:
        return Response("ACTORHUB_WEBHOOK_SECRET is not set", status_code=503)
    # The signature covers the exact bytes received: read them before any JSON parsing.
    raw = await request.body()
    try:
        event = construct_webhook_event_v2(raw, request.headers, WEBHOOK_SECRET)
    except WebhookVerificationError:
        return Response("Bad signature", status_code=401)

    if event["id"] in seen:
        return Response(status_code=200)
    seen.add(event["id"])

    data = event.get("data") or {}
    if event["type"] == WebhookEvents.PAYMENT_COMPLETED:
        # The source of truth: give this user access to this license in your product.
        print("grant access", data.get("end_user_ref"), data.get("license_id"), "test" if event.get("test") else "")
    elif event["type"] == WebhookEvents.LICENSE_CREATED:
        # Confirmation only. Access comes from payment.completed.
        print("license confirmed", event.get("license_id"))
    # Answer 200 to every type you do not handle: sdk.released reaches every subscription.
    return Response(status_code=200)
