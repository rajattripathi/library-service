import pytest

pytestmark = pytest.mark.asyncio


async def test_create_member(client):
    response = await client.post("/api/v1/members", json={
        "name": "Jane Doe",
        "email": "jane@example.com",
    })
    assert response.status_code == 201
    assert response.json()["email"] == "jane@example.com"


async def test_duplicate_email(client):
    await client.post("/api/v1/members", json={"name": "First", "email": "dup@example.com"})
    response = await client.post("/api/v1/members", json={"name": "Second", "email": "dup@example.com"})
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DUPLICATE_EMAIL"


async def test_member_not_found(client):
    response = await client.get("/api/v1/members/99999")
    assert response.status_code == 404
