from fastapi import Request
from fastapi.responses import JSONResponse


class LibraryException(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400):
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class NotFoundError(LibraryException):
    def __init__(self, resource: str, resource_id: int):
        super().__init__(
            code="NOT_FOUND",
            message=f"{resource} with id {resource_id} not found.",
            status_code=404,
        )


class BookNotAvailableError(LibraryException):
    def __init__(self):
        super().__init__(
            code="BOOK_NOT_AVAILABLE",
            message="No copies of this book are currently available to borrow.",
            status_code=409,
        )


class AlreadyReturnedError(LibraryException):
    def __init__(self):
        super().__init__(
            code="ALREADY_RETURNED",
            message="This loan has already been returned.",
            status_code=409,
        )


class DuplicateEmailError(LibraryException):
    def __init__(self, email: str):
        super().__init__(
            code="DUPLICATE_EMAIL",
            message=f"A member with email '{email}' already exists.",
            status_code=409,
        )


class DuplicateISBNError(LibraryException):
    def __init__(self, isbn: str):
        super().__init__(
            code="DUPLICATE_ISBN",
            message=f"A book with ISBN '{isbn}' already exists.",
            status_code=409,
        )


class BookHasActiveLoansError(LibraryException):
    def __init__(self):
        super().__init__(
            code="BOOK_HAS_ACTIVE_LOANS",
            message="Cannot delete a book with active loans. Return all copies first.",
            status_code=409,
        )


class MemberHasActiveLoansError(LibraryException):
    def __init__(self):
        super().__init__(
            code="MEMBER_HAS_ACTIVE_LOANS",
            message="Cannot delete a member with active loans.",
            status_code=409,
        )


def _error_response(code: str, message: str, detail: str | None = None) -> dict:
    return {"error": {"code": code, "message": message, "detail": detail}}


async def library_exception_handler(
    request: Request, exc: LibraryException
) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=_error_response(exc.code, exc.message),
    )


async def validation_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    from fastapi.exceptions import RequestValidationError

    if isinstance(exc, RequestValidationError):
        details = "; ".join(
            f"{' -> '.join(str(l) for l in e['loc'])}: {e['msg']}"
            for e in exc.errors()
        )
        return JSONResponse(
            status_code=400,
            content=_error_response("VALIDATION_ERROR", "Invalid request data.", details),
        )
    return JSONResponse(
        status_code=500,
        content=_error_response("INTERNAL_ERROR", "An unexpected error occurred."),
    )
