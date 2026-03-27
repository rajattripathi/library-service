import logging
import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware

from app.auth import require_api_key
from app.config import settings
from app.exceptions import LibraryException, library_exception_handler, validation_exception_handler
from app.routers import books, health, loans, members

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format='{"time": "%(asctime)s", "level": "%(levelname)s", "message": "%(message)s"}',
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Neighborhood Library Service",
    description="API for managing books, members, and borrowing operations.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request ID middleware
@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    logger.info(
        '{"request_id": "%s", "method": "%s", "path": "%s", "status": %d}',
        request_id, request.method, request.url.path, response.status_code,
    )
    return response


# Exception handlers
app.add_exception_handler(LibraryException, library_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)

# Routers — /health is public (Docker health check); all API routes require an API key
from fastapi import Depends
app.include_router(health.router)
app.include_router(books.router, prefix="/api/v1", dependencies=[Depends(require_api_key)])
app.include_router(members.router, prefix="/api/v1", dependencies=[Depends(require_api_key)])
app.include_router(loans.router, prefix="/api/v1", dependencies=[Depends(require_api_key)])
