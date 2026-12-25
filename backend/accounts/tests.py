from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class LogoutTokenRevocationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='logout-user', password='safe-password-123')
        refresh = RefreshToken.for_user(self.user)
        self.refresh = str(refresh)
        self.access = str(refresh.access_token)

    def test_logout_blacklists_only_submitted_refresh_token(self):
        other_refresh = str(RefreshToken.for_user(self.user))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access}')

        response = self.client.post(reverse('auth-logout'), {'refresh': self.refresh}, format='json')

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(
            self.client.post(reverse('auth-token-refresh'), {'refresh': self.refresh}, format='json').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            self.client.post(reverse('auth-token-refresh'), {'refresh': other_refresh}, format='json').status_code,
            status.HTTP_200_OK,
        )

    def test_logout_is_available_after_access_token_expiry(self):
        self.client.credentials()

        response = self.client.post(reverse('auth-logout'), {'refresh': self.refresh}, format='json')

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_logout_requires_a_refresh_token(self):
        response = self.client.post(reverse('auth-logout'), {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
