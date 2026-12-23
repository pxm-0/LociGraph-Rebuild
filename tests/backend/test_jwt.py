from datetime import UTC, datetime, timedelta

import jwt
import pytest
from jwt import InvalidTokenError

from backend.app.auth.jwt import create_token, decode_token

SECRET = "test-secret"


def test_roundtrip():
    token = create_token("user-123", SECRET, version=3, now=datetime.now(UTC))
    assert decode_token(token, SECRET) == ("user-123", 3)


def test_expired_token_rejected():
    past = datetime(2020, 1, 1, tzinfo=UTC)
    token = create_token("u", SECRET, version=3, now=past, ttl_days=1)
    with pytest.raises(InvalidTokenError):
        decode_token(token, SECRET)


def test_wrong_secret_rejected():
    token = create_token("u", SECRET, version=3, now=datetime.now(UTC))
    with pytest.raises(InvalidTokenError):
        decode_token(token, "other-secret")


def test_token_without_a_version_counts_as_version_zero():
    payload = {"sub": "u", "exp": datetime.now(UTC) + timedelta(days=1)}
    assert decode_token(jwt.encode(payload, SECRET, algorithm="HS256"), SECRET) == ("u", 0)
