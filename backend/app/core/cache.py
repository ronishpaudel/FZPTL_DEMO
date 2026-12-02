import hashlib
import json
from typing import Any

from redis import Redis
from redis.exceptions import RedisError

from app.core.config import settings
from app.core.logging import logger


class ServiceCache:
    """Optional Redis cache with graceful degradation when disabled or unavailable."""

    def __init__(self) -> None:
        self._client: Redis | None = None
        if settings.REDIS_ENABLED:
            try:
                self._client = Redis.from_url(
                    settings.REDIS_URL,
                    decode_responses=True,
                    socket_connect_timeout=1.0,
                    socket_timeout=1.0,
                )
            except Exception as exc:  # pragma: no cover - defensive fallback
                logger.warning("Failed to initialize Redis client; caching disabled: %s", exc)
                self._client = None

    def _get_version(self) -> int:
        if self._client is None:
            return 1
        try:
            ver = self._client.get("fzptl:services:version")
            return int(ver) if ver is not None else 1
        except (RedisError, ValueError):
            return 1

    def build_list_key(self, params: dict[str, Any]) -> str:
        version = self._get_version()
        serialized = json.dumps(params, sort_keys=True, default=str)
        digest = hashlib.sha256(serialized.encode("utf-8")).hexdigest()[:16]
        return f"fzptl:services:v{version}:{digest}"

    def get_json(self, key: str) -> dict[str, Any] | None:
        if self._client is None:
            return None
        try:
            raw = self._client.get(key)
            if raw is None:
                return None
            return json.loads(raw)
        except (RedisError, ValueError) as exc:
            logger.debug("Redis get skipped due to error: %s", exc)
            return None

    def set_json(self, key: str, value: dict[str, Any], ttl_seconds: int = 60) -> None:
        if self._client is None:
            return
        try:
            self._client.setex(key, ttl_seconds, json.dumps(value, default=str))
        except RedisError as exc:
            logger.debug("Redis set skipped due to error: %s", exc)

    def invalidate_services(self) -> None:
        if self._client is None:
            return
        try:
            self._client.incr("fzptl:services:version")
        except RedisError as exc:
            logger.debug("Redis invalidation skipped due to error: %s", exc)


service_cache = ServiceCache()
