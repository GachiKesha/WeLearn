"""
URL configuration for welearn_config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import include, path

from welearn.views import login, peer, ping_peer, signup, test_token

urlpatterns = [
    path('admin/', admin.site.urls),
    path("api-auth/", include("rest_framework.urls", namespace="rest_framework")),
    path('login/', login),
    path('signup/', signup),
    # path('get_user/<int:id>/', get_user),
    path('test_token/', test_token),
    path('peer/', peer),
    path('ping_peer/<str:peer_id>/', ping_peer, name='ping_peer'),
    # path('close_peer/<int:id>/', close_peer),
    # path('delete_peer/<int:id>/', delete_peer),
    # path('peer_info/<int:id>/', peer_info),
]
