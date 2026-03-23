from django.contrib.auth.forms import UserCreationForm
from .models import User

#чтобы переопределить стандартную формац и добавить поля, которые ввели в add_fieldsets
class MyUserCreationForm(UserCreationForm):
    class Meta(UserCreationForm.Meta):
        model = User
        # Перечислите здесь ВСЕ поля, которые вы ввели в add_fieldsets
        fields = ('username', 'status', 'client', 'service_company', 'is_staff', 'is_active')
