import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_list_items_returns_starter_payload():
    client = APIClient()
    response = client.get("/api/v1/example/items/")
    assert response.status_code == 200
    assert response.json() == {"items": [{"id": "1", "title": "Starter item"}]}
