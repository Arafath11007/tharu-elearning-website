from functools import lru_cache
from ipaddress import IPv4Network, IPv6Network, ip_network
from pathlib import Path
from typing import Annotated, Literal, Self
from urllib.parse import urlsplit

from pydantic import EmailStr, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

# Every development default in docker-compose.yml contains this marker, so
# production can refuse it.
DEV_MARKER = "dev-only"

CommaList = Annotated[list[str], NoDecode]


class Settings(BaseSettings):
    """Read from the environment. Secrets have no default here on purpose."""

    model_config = SettingsConfigDict(hide_input_in_errors=True, extra="ignore")

    environment: Literal["development", "production"] = "production"
    database_url: SecretStr
    secret_key: SecretStr
    admin_username: str
    admin_password: SecretStr
    cors_origins: CommaList
    web_url: str | None = None
    revalidate_secret: SecretStr
    trusted_proxies: CommaList = []
    media_dir: Path = Path("media")
    enquiry_rate_limit: int = 10
    admin_url: str = "http://localhost:8000/admin"

    # Enquiry alerts. All blank means alerts are off.
    smtp_host: str | None = None
    smtp_port: int | None = None
    smtp_username: str | None = None
    smtp_password: SecretStr | None = None
    smtp_security: Literal["starttls", "tls", "none"] | None = None
    mail_from: EmailStr | None = None

    @field_validator(
        "smtp_host",
        "smtp_port",
        "smtp_username",
        "smtp_password",
        "smtp_security",
        "mail_from",
        mode="before",
    )
    @classmethod
    def blank_is_unset(cls, value: object) -> object:
        return (value.strip() or None) if isinstance(value, str) else value

    @field_validator("admin_url")
    @classmethod
    def whole_admin_address(cls, value: str) -> str:
        value = value.rstrip("/")
        parts = urlsplit(value)
        if parts.scheme not in ("http", "https") or not parts.hostname or parts.path != "/admin":
            raise ValueError("ADMIN_URL must look like https://api.example.com/admin")
        return value

    @field_validator("cors_origins", "trusted_proxies", mode="before")
    @classmethod
    def split_commas(cls, value: object) -> object:
        if isinstance(value, str):
            return [part.strip() for part in value.split(",") if part.strip()]
        return value

    @field_validator("cors_origins")
    @classmethod
    def explicit_origins(cls, value: list[str]) -> list[str]:
        if "*" in value:
            raise ValueError("CORS_ORIGINS must list each origin, not *")
        return [origin.rstrip("/") for origin in value]

    @field_validator("trusted_proxies")
    @classmethod
    def valid_networks(cls, value: list[str]) -> list[str]:
        for network in value:
            ip_network(network)
        return value

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def has_mail_server(self) -> bool:
        return bool(self.smtp_host and self.mail_from)

    @property
    def proxy_networks(self) -> list[IPv4Network | IPv6Network]:
        return [ip_network(network) for network in self.trusted_proxies]

    @model_validator(mode="after")
    def refuse_development_secrets(self) -> Self:
        if not self.is_production:
            return self
        secrets = {
            "DATABASE_URL": (self.database_url, 1),
            "SECRET_KEY": (self.secret_key, 32),
            "ADMIN_PASSWORD": (self.admin_password, 12),
            "REVALIDATE_SECRET": (self.revalidate_secret, 32),
        }
        for name, (secret, minimum) in secrets.items():
            value = secret.get_secret_value()
            if DEV_MARKER in value:
                raise ValueError(f"{name} still has its development value")
            if len(value) < minimum:
                raise ValueError(f"{name} needs at least {minimum} characters")
        return self

    @model_validator(mode="after")
    def refuse_unsafe_mail(self) -> Self:
        if not self.is_production:
            return self
        if not self.admin_url.startswith("https://"):
            raise ValueError("ADMIN_URL must be the public https address of the admin")
        needed = {
            "SMTP_HOST": self.smtp_host,
            "SMTP_USERNAME": self.smtp_username,
            "SMTP_PASSWORD": self.smtp_password,
            "MAIL_FROM": self.mail_from,
        }
        missing = [name for name, value in needed.items() if value is None]
        started = len(missing) < len(needed) or self.smtp_port or self.smtp_security
        if started and missing:
            raise ValueError(
                f"The mail settings are not complete. Set {', '.join(missing)}, "
                "or leave all of them blank to turn alerts off"
            )
        if self.smtp_security == "none":
            raise ValueError("SMTP_SECURITY=none is only for development. Use starttls or tls")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()  # values come from the environment
