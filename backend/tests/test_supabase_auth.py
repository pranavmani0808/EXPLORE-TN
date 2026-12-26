import time

import pytest

from backend.app.core import security
from backend.app.core.config import settings
from backend.tests.conftest import sign_test_token


def test_jwks_url_from_supabase_url(monkeypatch):
    monkeypatch.setattr(settings, "SUPABASE_JWKS_URL", "")
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://ajxnljrhueiiuwavbrra.supabase.co/")
    assert security._supabase_jwks_url() == "https://ajxnljrhueiiuwavbrra.supabase.co/auth/v1/.well-known/jwks.json"


def test_role_only_from_app_metadata():
    token = sign_test_token(
        {"sub": "00000000-0000-0000-0000-000000000001", "email": "a@b.com", "user_metadata": {"role": "super_admin"}, "exp": int(time.time()) + 60}
    )
    assert security.verify_supabase_jwt(f"Bearer {token}").role == "explorer"
    token = sign_test_token(
        {"sub": "00000000-0000-0000-0000-000000000001", "app_metadata": {"role": "admin"}, "exp": int(time.time()) + 60}
    )
    assert security.verify_supabase_jwt(f"Bearer {token}").role == "admin"


def test_expired_token_rejected():
    token = sign_test_token({"sub": "00000000-0000-0000-0000-000000000001", "exp": int(time.time()) - 10})
    with pytest.raises(security.UnauthorizedException):
        security.verify_supabase_jwt(f"Bearer {token}")
