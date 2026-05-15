import json
import logging
import sys
from datetime import datetime, timezone

POLICY_VERSION = "2026-05-15"


class JsonFormatter(logging.Formatter):
    """Minimal structured JSON formatter for audit + ops logs."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, object] = {
            "ts": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
        }
        if record.exc_info:
            payload["exc"] = self.formatException(record.exc_info)
        extras = getattr(record, "audit", None)
        if isinstance(extras, dict):
            payload.update(extras)
        return json.dumps(payload, default=str, ensure_ascii=False)


def configure_logging() -> None:
    handler = logging.StreamHandler(stream=sys.stdout)
    handler.setFormatter(JsonFormatter())
    root = logging.getLogger()
    root.handlers[:] = [handler]
    root.setLevel(logging.INFO)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)


def audit(logger: logging.Logger, event: str, **fields: object) -> None:
    """Emit a single structured audit log line.

    Usage: audit(log, "auth.login.success", user_id=..., mobile=...)
    """
    logger.info(event, extra={"audit": {"event": event, **fields}})
