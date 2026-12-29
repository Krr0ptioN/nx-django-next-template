import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_session_returns_null_when_signed_out():
    response = APIClient().get("/api/auth/session/")
    assert response.status_code == 200
    assert response.json() == {"user": None}


@pytest.mark.django_db
def test_login_and_logout_roundtrip():
    get_user_model().objects.create_user(
        username="demo",
        email="demo@example.com",
        password="Strong-Password-2026!",
    )
    client = APIClient()

    login_response = client.post(
        "/api/auth/login/",
        {"username": "demo", "password": "Strong-Password-2026!"},
        format="json",
    )
    assert login_response.status_code == 200
    assert login_response.json()["user"]["username"] == "demo"

    session_response = client.get("/api/auth/session/")
    assert session_response.json()["user"]["email"] == "demo@example.com"

    logout_response = client.post("/api/auth/logout/")
    assert logout_response.status_code == 200
    assert logout_response.json() == {"user": None}


@pytest.mark.django_db
def test_register_creates_user_and_rejects_duplicate():
    client = APIClient()
    payload = {
        "username": "newuser",
        "email": "new@example.com",
        "password": "Strong-Password-2026!",
    }

    created = client.post("/api/auth/register/", payload, format="json")
    assert created.status_code == 201
    assert created.json()["user"]["username"] == "newuser"

    duplicate = client.post("/api/auth/register/", payload, format="json")
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "username_taken"
