from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import Base, SessionLocal, engine
from .routers import ai, auth, documents, publish
from .routers.documents import migrate_default_cvs


@asynccontextmanager
async def lifespan(_: FastAPI):
    if len(settings.secret_key) < 32:
        raise RuntimeError(
            "SECRET_KEY is missing or too short. Copy .env.example to .env and set it with:\n"
            '  python -c "import secrets; print(secrets.token_urlsafe(48))"'
        )
    Base.metadata.create_all(engine)  # creates the tables on first run
    with SessionLocal() as db:  # migration: every existing user gets one saved CV (safe to run twice)
        migrate_default_cvs(db)
    yield


app = FastAPI(title="TailorCV API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=False,  # we use an Authorization header, not cookies
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(ai.router)
app.include_router(publish.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
