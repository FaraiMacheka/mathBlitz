"""Shared pytest fixtures.

Sets minimal env vars before the app module imports so settings validation
passes even when no `.env` is present (e.g., in CI).
"""

import os

os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")
os.environ.setdefault("AUTO_CREATE_TABLES", "false")
os.environ.setdefault("SEED_ON_STARTUP", "false")
