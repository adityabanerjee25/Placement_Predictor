import asyncio
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from backend.api.index import striver_profile


def test_striver_public_stats():
    class Response:
        def raise_for_status(self):
            pass

        def json(self):
            return {"data": {"totalSolved": 248}}

    class Client:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url):
            assert url == "https://tuf-stats.tashif.codes/striver"
            return Response()

    with patch("backend.api.index.httpx.AsyncClient", return_value=Client()):
        result = asyncio.run(striver_profile("striver"))
    assert result["totalSolved"] == 248


def test_striver_rejects_invalid_username():
    with pytest.raises(HTTPException) as error:
        asyncio.run(striver_profile("../../private"))
    assert error.value.status_code == 400
