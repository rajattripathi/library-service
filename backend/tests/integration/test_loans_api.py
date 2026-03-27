import pytest

pytestmark = pytest.mark.asyncio


async def _create_book(client, title="Test Book", copies=1):
    r = await client.post("/api/v1/books", json={"title": title, "author": "Author", "total_copies": copies})
    return r.json()["id"]


async def _create_member(client, email="member@example.com"):
    r = await client.post("/api/v1/members", json={"name": "Test Member", "email": email})
    return r.json()["id"]


async def test_borrow_and_return(client):
    book_id = await _create_book(client, "Borrow Book", copies=1)
    member_id = await _create_member(client, "borrower@example.com")

    borrow = await client.post("/api/v1/loans", json={"book_id": book_id, "member_id": member_id})
    assert borrow.status_code == 201
    assert borrow.json()["status"] == "active"
    loan_id = borrow.json()["id"]

    ret = await client.post(f"/api/v1/loans/{loan_id}/return")
    assert ret.status_code == 200
    assert ret.json()["status"] == "returned"


async def test_book_not_available(client):
    book_id = await _create_book(client, "Single Copy", copies=1)
    member_id = await _create_member(client, "m1@example.com")
    member2_id = await _create_member(client, "m2@example.com")

    await client.post("/api/v1/loans", json={"book_id": book_id, "member_id": member_id})
    second = await client.post("/api/v1/loans", json={"book_id": book_id, "member_id": member2_id})
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "BOOK_NOT_AVAILABLE"


async def test_already_returned(client):
    book_id = await _create_book(client, "Return Twice", copies=1)
    member_id = await _create_member(client, "ret@example.com")

    borrow = await client.post("/api/v1/loans", json={"book_id": book_id, "member_id": member_id})
    loan_id = borrow.json()["id"]
    await client.post(f"/api/v1/loans/{loan_id}/return")
    second_return = await client.post(f"/api/v1/loans/{loan_id}/return")
    assert second_return.status_code == 409
    assert second_return.json()["error"]["code"] == "ALREADY_RETURNED"
