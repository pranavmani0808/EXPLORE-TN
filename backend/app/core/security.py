import base64
import os
from functools import lru_cache
from typing import Optional, List, Set
from pydantic import BaseModel
import jwt
from fastapi import Depends, Header
from backend.app.core.config import settings
from backend.app.core.exceptions import APIException, PermissionDeniedException, SelfApprovalForbiddenException

class UserContext(BaseModel):
    id: str
    name: str
    email: str
    role: str # 'super_admin' | 'place_manager' | 'route_manager' | 'community_manager' | 'explorer'

# GRANULAR ROLE PERMISSION MATRIX DEFINITION
ALL_PERMISSIONS = {
    "destinations.view", "destinations.create", "destinations.update", "destinations.delete",
    "attractions.view", "attractions.create", "attractions.update", "attractions.delete",
    "hotels.view", "hotels.create", "hotels.update", "hotels.delete",
    "restaurants.view", "restaurants.create", "restaurants.update", "restaurants.delete",
    "events.view", "events.create", "events.update", "events.delete",
    "guides.view", "guides.create", "guides.update", "guides.delete",
    "crawler.view", "crawler.run", "crawler.review", "crawler.approve",
    "users.view", "users.create", "users.update", "users.delete", "users.change_role",
    "analytics.view",
    "cms.view", "cms.update",
    "settings.view", "settings.update",
    "audit.view",
    "telemetry.view", "users.role_change", "places.create", "places.update", "places.verify", "places.delete", "routes.create"
}

ROLE_PERMISSIONS: dict[str, Set[str]] = {
    "super_admin": ALL_PERMISSIONS,
    "admin": {
        "destinations.view", "destinations.create", "destinations.update", "destinations.delete",
        "attractions.view", "attractions.create", "attractions.update", "attractions.delete",
        "hotels.view", "hotels.create", "hotels.update", "hotels.delete",
        "restaurants.view", "restaurants.create", "restaurants.update", "restaurants.delete",
        "events.view", "events.create", "events.update", "events.delete",
        "guides.view", "guides.create", "guides.update", "guides.delete",
        "crawler.view", "crawler.run", "crawler.review", "crawler.approve",
        "analytics.view", "cms.view", "cms.update", "audit.view", "telemetry.view",
        "places.create", "places.update", "places.verify"
    },
    "editor": {
        "destinations.view", "destinations.create", "destinations.update",
        "attractions.view", "attractions.create", "attractions.update",
        "hotels.view", "hotels.create", "hotels.update",
        "restaurants.view", "restaurants.create", "restaurants.update",
        "events.view", "events.create", "events.update",
        "guides.view", "guides.create", "guides.update",
        "cms.view", "cms.update", "places.create", "places.update"
    },
    "moderator": {
        "destinations.view", "attractions.view", "events.view",
        "crawler.view", "crawler.review", "cms.view", "reviews.moderate"
    },
    "place_manager": {
        "places.create", "places.update", "places.submit", "places.verify", "media.upload", "telemetry.view",
        "destinations.view", "destinations.create", "destinations.update"
    },
    "route_manager": {
        "routes.create", "routes.update", "routes.submit", "routes.verify", "media.upload", "telemetry.view"
    },
    "community_manager": {
        "reviews.moderate", "reports.manage", "media.upload", "telemetry.view"
    },
    "explorer": {
        "visits.log", "reviews.create", "photos.upload", "reports.create", "destinations.view"
    }
}

class UnauthorizedException(APIException):
    def __init__(self, message: str = "Invalid, tampered, or expired JWT authentication token."):
        super().__init__(
            status_code=401,
            code="UNAUTHORIZED",
            message=message,
            details={"type": "AuthenticationError"}
        )

def _supabase_jwks_url() -> str:
    if settings.SUPABASE_JWKS_URL:
        return settings.SUPABASE_JWKS_URL
    base = (
        settings.SUPABASE_URL
        or os.environ.get("SUPABASE_URL")
        or os.environ.get("VITE_SUPABASE_URL")
        or ""
    ).rstrip("/")
    if not base:
        return ""
    return f"{base}/auth/v1/.well-known/jwks.json"


@lru_cache(maxsize=1)
def _jwks_client(url: str) -> jwt.PyJWKClient:
    return jwt.PyJWKClient(url)


def verify_supabase_jwt(authorization: Optional[str] = Header(None)) -> UserContext:
    if not authorization or not authorization.startswith("Bearer "):
        raise UnauthorizedException("Authentication required. Missing or malformed Bearer authorization token.")

    jwks_url = _supabase_jwks_url()
    if not jwks_url:
        raise UnauthorizedException("Server configuration error: SUPABASE_URL or SUPABASE_JWKS_URL is not configured.")

    token = authorization.split(" ", 1)[1].strip()
    try:
        signing_key = _jwks_client(jwks_url).get_signing_key_from_jwt(token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256", "EdDSA"],
            options={"verify_aud": False},
        )
    except jwt.PyJWTError as err:
        raise UnauthorizedException(f"Invalid or expired JWT token: {str(err)}")

    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedException("Invalid JWT token: missing user ID claim.")
    email = payload.get("email") or ""
    # Only server-controlled claims grant privileges: app_metadata.role comes from
    # Supabase Auth's service-role metadata, which users cannot edit.
    app_meta = payload.get("app_metadata") if isinstance(payload.get("app_metadata"), dict) else {}
    assigned_role = app_meta.get("role") or payload.get("app_role") or "explorer"
    if assigned_role not in ROLE_PERMISSIONS:
        assigned_role = "explorer"

    user_meta = payload.get("user_metadata") if isinstance(payload.get("user_metadata"), dict) else {}
    display_name = (
        user_meta.get("full_name")
        or user_meta.get("name")
        or payload.get("name")
        or (email.split("@")[0].title() if email else "Explorer")
    )

    return UserContext(
        id=str(user_id),
        name=str(display_name),
        email=str(email),
        role=str(assigned_role),
    )


def get_optional_user(authorization: Optional[str] = Header(None)) -> Optional[UserContext]:
    """Helper for public endpoints that can optionally personalize if Bearer token is provided."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        return verify_supabase_jwt(authorization)
    except Exception:
        return None

def check_permission(required_permission: str):
    def permission_checker(current_user: UserContext = Depends(verify_supabase_jwt)) -> UserContext:
        user_perms = ROLE_PERMISSIONS.get(current_user.role, set())
        if required_permission not in user_perms:
            raise PermissionDeniedException(
                f"Role '{current_user.role.upper()}' lacks required permission '{required_permission}'."
            )
        return current_user
    return permission_checker

def verify_self_approval_restriction(current_user: UserContext, created_by_id: str):
    """Enforces that Place/Route Managers cannot self-verify their own submissions."""
    if current_user.role == "super_admin":
        return True
    
    if current_user.id.lower() == created_by_id.lower():
        raise SelfApprovalForbiddenException()
    
    return True
