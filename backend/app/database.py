from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.config import get_settings

settings = get_settings()


def _normalize_database_url(url: str) -> str:
    if url.startswith("mysql://"):
        url = url.replace("mysql://", "mysql+asyncmy://", 1)
    if url.startswith("mysql+asyncmy://") and "charset=" not in url:
        url = f"{url}{'&' if '?' in url else '?'}charset=utf8mb4"
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+asyncpg://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return url


def _engine_connect_args(url: str) -> dict:
    if "postgresql+asyncpg" in url:
        return {"ssl": "require"}
    return {}


_normalized_url = _normalize_database_url(settings.database_url)
engine = create_async_engine(
    _normalized_url,
    future=True,
    echo=False,
    connect_args=_engine_connect_args(_normalized_url),
)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session
