from functools import lru_cache
from ipaddress import IPv4Network, IPv6Network, ip_network
from pathlib import Path
from typing import Annotated, Literal, Self

from pydantic import SecretStr, field_validator, model_validator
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


@lru_cache
def get_settings() -> Settings:
    return Settings()  # values come from the environment
