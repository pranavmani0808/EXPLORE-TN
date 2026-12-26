import asyncio
from unittest.mock import AsyncMock, MagicMock, patch

from backend.app.ai.intent_parser import IntentParser
from backend.app.ai.schemas import IntentType
from backend.app.core.config import settings


def test_intent_parser_falls_back_to_rules_without_nvidia_key():
    old_key = settings.NVIDIA_API_KEY
    settings.NVIDIA_API_KEY = ""
    try:
        intent = asyncio.run(IntentParser.parse_intent("3 day trip from Chennai to Ooty"))
        assert intent.origin == "Chennai"
        assert intent.destination == "Ooty"
        assert intent.days == 3
        assert intent.intent_type == IntentType.ROUTE_PLANNING
    finally:
        settings.NVIDIA_API_KEY = old_key


def test_intent_parser_uses_nvidia_and_falls_back_on_error():
    old_key = settings.NVIDIA_API_KEY
    old_base = settings.NVIDIA_BASE_URL
    settings.NVIDIA_API_KEY = "nvapi-test-key"
    settings.NVIDIA_BASE_URL = "https://integrate.api.nvidia.com"
    try:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "choices": [
                {
                    "message": {
                        "content": '{"intent_type":"ROUTE_PLANNING","origin":"Madurai","destination":"Kodaikanal","days":2,"travelers":2,"interests":["nature"],"budget":"moderate","transport_mode":"driving","max_driving_hours":6.0,"radius_km":50.0,"categories":["hills"],"constraints":[]}'
                    }
                }
            ]
        }

        mock_client = MagicMock()
        mock_client.post = AsyncMock(return_value=mock_response)
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=False)

        with patch("backend.app.ai.intent_parser.httpx.AsyncClient", return_value=mock_client):
            intent = asyncio.run(IntentParser.parse_intent("2 days Madurai to Kodaikanal"))
            assert intent.origin == "Madurai"
            assert intent.destination == "Kodaikanal"
            assert intent.days == 2
            called_url = mock_client.post.call_args.args[0]
            assert called_url == "https://integrate.api.nvidia.com/v1/chat/completions"

        # Rate-limit/error response falls back cleanly to rule-based parser
        error_response = MagicMock()
        error_response.status_code = 429
        mock_client.post = AsyncMock(return_value=error_response)
        with patch("backend.app.ai.intent_parser.httpx.AsyncClient", return_value=mock_client):
            fallback = asyncio.run(IntentParser.parse_intent("4 day trip from Chennai to Ooty"))
            assert fallback.origin == "Chennai"
            assert fallback.destination == "Ooty"
            assert fallback.days == 4
    finally:
        settings.NVIDIA_API_KEY = old_key
        settings.NVIDIA_BASE_URL = old_base
