"""Encrypts the provider API key at rest, with a key derived from SECRET_KEY.

Only the admin encrypts (when the key is saved) and only app.market_fetch decrypts.
If SECRET_KEY changes, old keys can no longer be read: decrypt() returns None and
the owner enters the key again.
"""

import base64
import hashlib

from cryptography.fernet import Fernet, InvalidToken

# Separates this use of SECRET_KEY from its others (the admin session).
PURPOSE = b"edufex market data api key\x00"


def _fernet(secret: str) -> Fernet:
    digest = hashlib.sha256(PURPOSE + secret.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt(plain: str, secret: str) -> str:
    return _fernet(secret).encrypt(plain.encode()).decode()


def decrypt(token: str, secret: str) -> str | None:
    """None when the value was encrypted with another secret or is not a token at all."""
    try:
        return _fernet(secret).decrypt(token.encode()).decode()
    except (InvalidToken, ValueError):
        return None
