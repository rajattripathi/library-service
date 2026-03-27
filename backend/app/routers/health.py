import time
from datetime import datetime, timezone

from fastapi import APIRouter
from sqlalchemy import text

from app.database import async_session_factory

router = APIRouter(tags=["System"])

_start_time = time.time()


@router.get("/health")
async def health_check():
    db_status = "connected"
    try:
        async with async_session_factory() as session:
            await session.execute(text("SELECT 1"))
    except Exception:
        db_status = "unavailable"

    uptime = int(time.time() - _start_time)

    if db_status != "connected":
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "database": db_status, "uptime_seconds": uptime},
        )

    return {"status": "ok", "database": db_status, "uptime_seconds": uptime}
