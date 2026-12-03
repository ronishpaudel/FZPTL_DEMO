from collections import defaultdict, deque
import math
from threading import Lock
import time

from fastapi import Request
from redis import Redis
from redis.exceptions import RedisError

from app.core.config import settings
from app.core.exceptions import RateLimitExceededError
from app.core.logging import logger


def _extract_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class AuthRateLimiter:
    """Sliding-window rate limiter using Redis when enabled, with in-memory fallback."""

    def __init__(self) -> None:
        self._lock = Lock()
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._redis: Redis | None = None
        if settings.REDIS_ENABLED:
            try:
                self._redis = Redis.from_url(
                    settings.REDIS_URL,
                    decode_responses=True,
                    socket_connect_timeout=1.0,
                    socket_timeout=1.0,
                )
            except Exception as exc:  # pragma: no cover - defensive fallback
                logger.warning("Rate limiter Redis init failed; using in-memory store: %s", exc)
                self._redis = None

    def check(self, request: Request, *, scope: str) -> None:
        max_attempts = settings.AUTH_RATE_LIMIT_MAX_ATTEMPTS
        window_seconds = settings.AUTH_RATE_LIMIT_WINDOW_SECONDS
        client_ip = _extract_client_ip(request)
        key = f"fzptl:ratelimit:{scope}:{client_ip}"

        if self._redis is not None:
            try:
                count = int(self._redis.incr(key))
                if count == 1:
                    self._redis.expire(key, window_seconds)
                if count > max_attempts:
                    ttl = int(self._redis.ttl(key))
                    raise RateLimitExceededError(
                        retry_after=ttl if ttl > 0 else window_seconds,
                        message=f"Too many {scope} attempts. Please try again in a moment.",
                    )
                return
            except RateLimitExceededError:
                raise
            except RedisError as exc:
                logger.debug("Redis rate-limit check skipped; falling back to memory: %s", exc)

        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_attempts:
                retry_after = math.ceil(bucket[0] + window_seconds - now)
                raise RateLimitExceededError(
                    retry_after=retry_after,
                    message=f"Too many {scope} attempts. Please try again in a moment.",
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


auth_rate_limiter = AuthRateLimiter()


def rate_limit_login(request: Request) -> None:
    auth_rate_limiter.check(request, scope="login")


def rate_limit_register(request: Request) -> None:
    auth_rate_limiter.check(request, scope="register")
