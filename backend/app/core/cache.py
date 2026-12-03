import hashlib
import json
from threading import Lock
import time
from typing import Any
from uuid import UUID

from redis import Redis
from redis.exceptions import RedisError

from app.core.config import settings
from app.core.logging import logger

MAX_MEMORY_CACHE_ENTRIES = 512


class ServiceCache:
    """Two-tier service catalog cache: Redis when enabled/reachable, in-memory TTL fallback."""

    def __init__(self) -> None:
        self._lock = Lock()
        self._memory_version = 1
        self._memory_store: dict[str, tuple[float, str]] = {}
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
                logger.warning("Failed to initialize Redis client; using in-memory cache: %s", exc)
                self._client = None

    def _get_version(self) -> int:
        if self._client is not None:
            try:
                ver = self._client.get("fzptl:services:version")
                return int(ver) if ver is not None else 1
            except (RedisError, ValueError):
                pass
        with self._lock:
            return self._memory_version

    def build_list_key(self, params: dict[str, Any]) -> str:
        version = self._get_version()
        serialized = json.dumps(params, sort_keys=True, default=str)
        digest = hashlib.sha256(serialized.encode("utf-8")).hexdigest()[:16]
        return f"fzptl:services:v{version}:{digest}"

    def build_categories_key(self, include_inactive: bool) -> str:
        version = self._get_version()
        return f"fzptl:services:v{version}:categories:{int(include_inactive)}"

    def build_detail_key(self, service_id: UUID, include_inactive: bool) -> str:
        version = self._get_version()
        return f"fzptl:services:v{version}:detail:{service_id}:{int(include_inactive)}"

    def get_value(self, key: str) -> Any | None:
        if self._client is not None:
            try:
                raw = self._client.get(key)
                if raw is not None:
                    return json.loads(raw)
                return None
            except (RedisError, ValueError) as exc:
                logger.debug("Redis get skipped; falling back to memory cache: %s", exc)

        now = time.monotonic()
        with self._lock:
            entry = self._memory_store.get(key)
            if entry is None:
                return None
            expires_at, raw = entry
            if expires_at <= now:
                self._memory_store.pop(key, None)
                return None
            try:
                return json.loads(raw)
            except ValueError:
                self._memory_store.pop(key, None)
                return None

    def get_json(self, key: str) -> dict[str, Any] | None:
        value = self.get_value(key)
        return value if isinstance(value, dict) else None

    def set_value(self, key: str, value: Any, ttl_seconds: int = 60) -> None:
        payload = json.dumps(value, default=str)
        if self._client is not None:
            try:
                self._client.setex(key, ttl_seconds, payload)
                return
            except RedisError as exc:
                logger.debug("Redis set skipped; storing in memory cache: %s", exc)

        now = time.monotonic()
        with self._lock:
            if len(self._memory_store) >= MAX_MEMORY_CACHE_ENTRIES:
                expired_keys = [k for k, (exp, _) in self._memory_store.items() if exp <= now]
                for expired_key in expired_keys:
                    self._memory_store.pop(expired_key, None)
                if len(self._memory_store) >= MAX_MEMORY_CACHE_ENTRIES:
                    oldest_key = next(iter(self._memory_store))
                    self._memory_store.pop(oldest_key, None)
            self._memory_store[key] = (now + ttl_seconds, payload)

    def set_json(self, key: str, value: dict[str, Any], ttl_seconds: int = 60) -> None:
        self.set_value(key, value, ttl_seconds=ttl_seconds)

    def invalidate_services(self) -> None:
        if self._client is not None:
            try:
                self._client.incr("fzptl:services:version")
            except RedisError as exc:
                logger.debug("Redis invalidation skipped: %s", exc)
        with self._lock:
            self._memory_version += 1
            self._memory_store.clear()

    def reset(self) -> None:
        with self._lock:
            self._memory_version = 1
            self._memory_store.clear()


service_cache = ServiceCache()
