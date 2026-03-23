# запретить самостоятельную регистрацию в django-allauth, сохранив возможность создания пользователей через админку
from allauth.account.adapter import DefaultAccountAdapter

class NoSignupAdapter(DefaultAccountAdapter):
    def is_open_for_signup(self, request):
        """
        Метод возвращает False, тем самым закрывая
        публичную регистрацию на сайте.
        """
        return False