from django.contrib import admin
from django.urls import path, include
from backend.views import CustomAuthToken

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('backend.urls')), # Подключаем маршруты приложения
    path('api-token-auth/', CustomAuthToken.as_view()),
]
