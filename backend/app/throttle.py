import time
from collections.abc import Callable


class LoginThrottle:
    """Blocks an email after too many wrong passwords in a short time (stops password guessing).

    Kept in memory: fine for one server process. With several servers, move this to a shared store.
    """

    def __init__(self, max_failures: int = 5, window_seconds: int = 900, clock: Callable[[], float] = time.monotonic):
        self.max_failures = max_failures
        self.window = window_seconds
        self._clock = clock
        self._fails: dict[str, list[float]] = {}

    def _recent(self, key: str) -> list[float]:
        now = self._clock()
        recent = [t for t in self._fails.get(key, []) if now - t < self.window]
        if recent:
            self._fails[key] = recent
        else:
            self._fails.pop(key, None)  # forget old entries so memory does not grow
        return recent

    def blocked_for(self, key: str) -> int:
        """Seconds left until the next attempt is allowed, or 0."""
        recent = self._recent(key)
        if len(recent) < self.max_failures:
            return 0
        return max(1, int(self.window - (self._clock() - recent[0])))

    def record_failure(self, key: str) -> None:
        self._fails.setdefault(key, []).append(self._clock())

    def reset(self, key: str) -> None:
        self._fails.pop(key, None)


login_throttle = LoginThrottle()


class RateLimiter:
    """Sliding-window rate limit: at most `max_calls` per `window_seconds` per key.

    In-memory, single process. Used for forgot-password so a single email/IP cannot flood
    the endpoint or brute-force a token.
    """

    def __init__(self, max_calls: int = 5, window_seconds: int = 3600, clock: Callable[[], float] = time.monotonic):
        self.max_calls = max_calls
        self.window = window_seconds
        self._clock = clock
        self._hits: dict[str, list[float]] = {}

    def _recent(self, key: str) -> list[float]:
        now = self._clock()
        recent = [t for t in self._hits.get(key, []) if now - t < self.window]
        if recent:
            self._hits[key] = recent
        else:
            self._hits.pop(key, None)
        return recent

    def is_allowed(self, key: str) -> bool:
        recent = self._recent(key)
        if len(recent) >= self.max_calls:
            return False
        self._hits.setdefault(key, []).append(self._clock())
        return True

    def reset(self, key: str) -> None:
        self._hits.pop(key, None)


forgot_password_limiter = RateLimiter(max_calls=5, window_seconds=3600)

# Change-password and delete-account are signed-in actions but still worth capping per user,
# so a stolen session cannot be used to hammer them or brute-force the current password here.
account_limiter = RateLimiter(max_calls=10, window_seconds=3600)
