import pytest

pytestmark = pytest.mark.asyncio


async def test_create_book(client):
    response = await client.post("/api/v1/books", json={
        "title": "Dune",
        "author": "Frank Herbert",
        "total_copies": 2,
    })
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Dune"
    assert data["available_copies"] == 2


async def test_get_book_not_found(client):
    response = await client.get("/api/v1/books/99999")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


async def test_list_books_pagination(client):
    response = await client.get("/api/v1/books?page=1&size=5")
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "pagination" in data


async def test_soft_delete_book(client):
    create = await client.post("/api/v1/books", json={"title": "DeleteMe", "author": "Author"})
    book_id = create.json()["id"]
    delete = await client.delete(f"/api/v1/books/{book_id}")
    assert delete.status_code == 204
    get = await client.get(f"/api/v1/books/{book_id}")
    assert get.status_code == 404
