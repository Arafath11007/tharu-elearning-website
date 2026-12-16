import math
import time
from collections import defaultdict, deque
from ipaddress import IPv6Address, ip_address


class RateLimiter:
    """Sliding window kept in memory, so it needs a single API process."""

    def __init__(self, limit: int, window_seconds: int) -> None:
        self.limit = limit
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._next_sweep = 0.0

    def hit(self, key: str) -> int | None:
        """Record one request. Returns the seconds to wait if it is over the limit."""
        now = time.monotonic()
        self._sweep(now)
        hits = self._hits[key]
        while hits and hits[0] <= now - self.window:
            hits.popleft()
        if len(hits) >= self.limit:
            return max(1, math.ceil(hits[0] + self.window - now))
        hits.append(now)
        return None

    def clear(self, key: str) -> None:
        self._hits.pop(key, None)

    def _sweep(self, now: float) -> None:
        """Forget idle addresses once per window, so memory stays small."""
        if now < self._next_sweep:
            return
        self._next_sweep = now + self.window
        for key in [k for k, hits in self._hits.items() if hits[-1] <= now - self.window]:
            del self._hits[key]


def client_key(host: str | None) -> str:
    """One key per IPv4 address, or per IPv6 /64, which is usually one household."""
    try:
        address = ip_address(host or "")
    except ValueError:
        return host or "unknown"
    if isinstance(address, IPv6Address):
        if address.ipv4_mapped:
            return str(address.ipv4_mapped)
        return str(int(address) >> 64)
    return str(address)
