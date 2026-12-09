import base64
import time

import pytest

from backend.app.core import security
from backend.app.core.config import settings
from backend.tests.conftest import sign_test_token


def test_jwks_url_from_publishable_key(monkeypatch):
    fapi = "happy-cat-12.clerk.accounts.dev"
    key = "pk_test_" + base64.b64encode(f"{fapi}$".encode()).decode().rstrip("=")
    monkeypatch.setattr(settings, "CLERK_JWKS_URL", "")
    monkeypatch.setattr(settings, "CLERK_PUBLISHABLE_KEY", key)
    assert security._clerk_jwks_url() == f"https://{fapi}/.well-known/jwks.json"


def test_role_only_from_server_claim():
    token = sign_test_token({"sub": "user_abc", "email": "a@b.com", "user_metadata": {"role": "super_admin"}, "exp": int(time.time()) + 60})
    assert security.decode_clerk_jwt(f"Bearer {token}").role == "explorer"
    token = sign_test_token({"sub": "user_abc", "app_role": "admin", "exp": int(time.time()) + 60})
    assert security.decode_clerk_jwt(f"Bearer {token}").role == "admin"


def test_expired_token_rejected():
    token = sign_test_token({"sub": "user_abc", "exp": int(time.time()) - 10})
    with pytest.raises(security.UnauthorizedException):
        security.decode_clerk_jwt(f"Bearer {token}")
