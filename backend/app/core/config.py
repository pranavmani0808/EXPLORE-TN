import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "ExplorerTN Backend Core"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Database Settings
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/explorer_tn"
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Security & JWT: user sign-in is Clerk; tokens are verified against Clerk's JWKS.
    # Set CLERK_PUBLISHABLE_KEY (same value as VITE_CLERK_PUBLISHABLE_KEY) or CLERK_JWKS_URL.
    CLERK_PUBLISHABLE_KEY: str = ""
    CLERK_JWKS_URL: str = ""
    
    # AI API Configuration
    AI_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""
    NVIDIA_API_KEY: str = ""
    NVIDIA_MODEL: str = "thinkingmachines/inkling-2-mini"
    NVIDIA_BASE_URL: str = "https://integrate.api.nvidia.com"

    # OpenSERP Server-Side Web-Grounding Configuration
    OPENSERP_API_KEY: str = ""
    OPENSERP_BASE_URL: str = "https://api.openserp.com/v1/search"

    # WEB_CRAWL-main Service Integration
    WEB_CRAWL_API_BASE_URL: str = "http://localhost:8080/api"

    # OpenWeather / Live Weather Advisory Configuration
    WEATHER_API_KEY: str = ""
    WEATHER_BASE_URL: str = "https://api.openweathermap.org/data/2.5"

    # TTDC Official Tourism & E-Governance API Configuration
    TTDC_API_KEY: str = ""
    TTDC_BASE_URL: str = "https://api.ttdc.tn.gov.in/v1"

    # Mapbox / Geocoding & Places Autocomplete API Configuration
    MAPBOX_API_KEY: str = ""  # set in the backend environment, never in code
    GEOCODING_BASE_URL: str = "https://api.mapbox.com/geocoding/v5/mapbox.places"

    # Routing Engine Configuration
    ROUTING_PROVIDER: str = "osrm"
    ROUTING_BASE_URL: str = "http://router.project-osrm.org"

    # CORS Origins
    CORS_ORIGINS: List[str] = [
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:8000",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8000",
        "https://explore-tn-ochre.vercel.app",
        "https://explore-tn-trails-main.vercel.app",
        "https://explore-tn-trails-main-dnrgi59oo-chatterbox1.vercel.app",
        "https://explore-tn-trails-main-phctvk9o7-chatterbox1.vercel.app",
        "https://explore-tn-backend.onrender.com",
        "https://explore-tn.onrender.com",
    ]
    
    # Rate Limiting & Timeouts
    DEFAULT_RATE_LIMIT_PER_MIN: int = 120
    AI_PLANNER_RATE_LIMIT_PER_HOUR: int = 15
    REQUEST_TIMEOUT_SECONDS: int = 10

    # Environment & Logging
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", os.getenv("VERCEL_ENV", "development"))

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore",
    )

settings = Settings()
