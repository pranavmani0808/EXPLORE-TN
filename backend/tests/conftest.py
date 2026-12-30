import jwt
from cryptography.hazmat.primitives.asymmetric import rsa

from backend.app.core import security
from backend.app.core.config import settings

# Tests sign RS256 tokens with a throwaway key instead of fetching Supabase's JWKS.
_TEST_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


class _TestJWKSClient:
    def get_signing_key_from_jwt(self, _token):
        return jwt.PyJWK.from_dict(jwt.algorithms.RSAAlgorithm.to_jwk(_TEST_KEY.public_key(), as_dict=True))


settings.SUPABASE_JWKS_URL = settings.SUPABASE_JWKS_URL or "https://example.supabase.co/auth/v1/.well-known/jwks.json"
security._jwks_client = lambda _url: _TestJWKSClient()


def sign_test_token(payload: dict) -> str:
    return jwt.encode(payload, _TEST_KEY, algorithm="RS256")


# The SSRF guard resolves hostnames. Test machines without DNS (CI sandboxes) would
# reject every public host, so fall back to a public documentation address when a
# name can't be resolved. IP literals and real resolutions are left untouched.
import socket as _socket

_real_getaddrinfo = _socket.getaddrinfo


def _getaddrinfo_with_offline_fallback(host, port, *args, **kwargs):
    try:
        return _real_getaddrinfo(host, port, *args, **kwargs)
    except _socket.gaierror:
        return [(_socket.AF_INET, _socket.SOCK_STREAM, 6, "", ("93.184.215.14", port or 443))]


_socket.getaddrinfo = _getaddrinfo_with_offline_fallback
