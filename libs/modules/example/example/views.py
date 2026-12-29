from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from wireup import Injected
from wireup.integration.django import inject

from example.serializers import ItemSummarySerializer
from example.services import ExampleService


class ItemListView(APIView):
    """Reference DRF view injecting a domain service via Wireup."""

    permission_classes = [AllowAny]

    @inject
    def get(self, request: Request, service: Injected[ExampleService]) -> Response:
        items = service.list_items()
        return Response({"items": ItemSummarySerializer(items, many=True).data})
