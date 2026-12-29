from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("auth_api.urls")),
    path("api/health/", include("health.urls")),
    path("api/v1/example/", include("example.urls")),
]
