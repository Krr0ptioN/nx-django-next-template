import logging

from django.core.exceptions import PermissionDenied, ValidationError
from django.http import Http404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def api_exception_handler(exc: Exception, context: dict) -> Response:
    """Return stable error codes and safe generic messages without leaking internals."""
    response = exception_handler(exc, context)
    if response is not None:
        return response

    if isinstance(exc, Http404):
        return Response(
            {"code": "not_found", "detail": "Resource not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    if isinstance(exc, PermissionDenied):
        return Response(
            {"code": "forbidden", "detail": "You do not have permission to perform this action."},
            status=status.HTTP_403_FORBIDDEN,
        )
    if isinstance(exc, ValidationError):
        return Response(
            {"code": "validation_error", "detail": "The request could not be validated."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    logger.exception("Unhandled API exception", exc_info=exc)
    return Response(
        {"code": "internal_error", "detail": "An unexpected error occurred."},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
