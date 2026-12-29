from django.urls import path

from example.views import ItemListView

urlpatterns = [
    path("items/", ItemListView.as_view(), name="example-items"),
]
