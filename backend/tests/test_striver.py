import asyncio
from unittest.mock import AsyncMock, patch

import httpx

import pytest
from fastapi import HTTPException

from backend.api.index import striver_profile


def test_striver_public_stats():
    class Response:
        def raise_for_status(self):
            pass

        text = '<span class="Profile-module__C5DLJW__glanceLabel">Problems solved</span><span class="Profile-module__C5DLJW__glanceValue">210</span>'

        def json(self):
            return {"data": {"totalSolved": 225}}

    class Client:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url):
            return Response()

    with patch("backend.api.index.httpx.AsyncClient", return_value=Client()):
        result = asyncio.run(striver_profile("1td24ai012"))
    assert result["totalSolved"] == 210


def test_striver_rejects_invalid_username():
    with pytest.raises(HTTPException) as error:
        asyncio.run(striver_profile("../../private"))
    assert error.value.status_code == 400


@pytest.mark.parametrize(('html', 'expected'), [
    ('<span>Problems solved</span><span>0</span>', 0),
    ('<span class="Profile-module__x__dsaChartSolved">42</span>', 42),
    ('<span>Problems solved</span>\n<span class="value">1,234</span>', 1234),
    ('<span>Best streak</span><span>210</span>', None),
    ('<span>Problems solved</span><span>unknown</span>', None),
    ('<span>Problems solved</span><span>100001</span>', None),
    ('<span>Problems solved</span><span>-1</span>', None),
])
def test_official_profile_counts_and_invalid_markup(html, expected):
    response = httpx.Response(200, text=html, request=httpx.Request('GET', 'https://takeuforward.org/profile/striver'))
    with patch('backend.api.index.httpx.AsyncClient') as client:
        get = AsyncMock(return_value=response)
        client.return_value.__aenter__.return_value.get = get
        if expected is None:
            with pytest.raises(HTTPException) as error:
                asyncio.run(striver_profile('striver'))
            assert error.value.status_code == 502
        else:
            assert asyncio.run(striver_profile('striver'))['totalSolved'] == expected
        get.assert_awaited_once_with('https://takeuforward.org/profile/striver')


def test_profile_network_failure():
    with patch('backend.api.index.httpx.AsyncClient') as client:
        client.return_value.__aenter__.return_value.get = AsyncMock(side_effect=httpx.ConnectError('unavailable'))
        with pytest.raises(HTTPException) as error:
            asyncio.run(striver_profile('striver'))
        assert error.value.status_code == 502
