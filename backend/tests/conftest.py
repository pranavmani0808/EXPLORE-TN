import jwt
from cryptography.hazmat.primitives.asymmetric import rsa

from backend.app.core import security
from backend.app.core.config import settings

# Tests sign Clerk-style RS256 tokens with a throwaway key instead of fetching Clerk's JWKS.
_TEST_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


class _TestJWKSClient:
    def get_signing_key_from_jwt(self, _token):
        return jwt.PyJWK.from_dict(jwt.algorithms.RSAAlgorithm.to_jwk(_TEST_KEY.public_key(), as_dict=True))


settings.CLERK_JWKS_URL = settings.CLERK_JWKS_URL or "https://clerk.test/.well-known/jwks.json"
security._jwks_client = lambda _url: _TestJWKSClient()


def sign_test_token(payload: dict) -> str:
    return jwt.encode(payload, _TEST_KEY, algorithm="RS256")
