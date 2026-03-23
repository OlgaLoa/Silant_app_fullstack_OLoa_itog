from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .forms import MyUserCreationForm
from .models import *


# 1.Чтобы в админке случайно не дали прав на смену логина, или чтобы обычные «сотрудники» не могли менять свои данные
#переопределяем в стандартном Django UserAdmin (прописаны поля first_name и last_name)
@admin.register(User)
class UserAdmin(BaseUserAdmin):
    # 1. Указываем только те поля, которые ЕСТЬ в вашей модели
    list_display = ('username', 'status', 'client', 'service_company', 'is_staff')

    # 2. Убираем фильтры по отсутствующим полям (даты входа, имена и т.д.)
    list_filter = ('status', 'is_staff', 'is_superuser', 'is_active')

    # 3. Настраиваем поля поиска
    search_fields = ('username',)
    ordering = ('username',)

    # 4. Переопределяем наборы полей для формы редактирования (fieldsets)
    # Убираем всё лишнее (first_name, last_name, email, если его нет)
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Персональная информация', {'fields': ('status', 'client', 'service_company')}),
        # добавьте 'email', если создали его
        ('Права доступа', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Важные даты', {'fields': ('last_login',)}),
    )

    # 5. Чтобы выполнить требование ТЗ: запрещаем редактировать username после создания
    def get_readonly_fields(self, request, obj=None):
        if obj:  # если пользователь уже создан
            return ('username',)
        return ()

# 2. Быстрая регистрация остальных моделей (справочников)
@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ('name', 'description')


@admin.register(ServiceCompany)
class ServiceCompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'description')

@admin.register(MaintenanceCompany)
class MaintenanceCompanyAdmin(admin.ModelAdmin):
    # Выводим название организации в общем списке
    list_display = ('name', 'description')

@admin.register(Machine)
class MachineAdmin(admin.ModelAdmin):
    list_display = ('machine_id', 'machine_model', 'client', 'service_company')
    search_fields = ('machine_id',)


@admin.register(Maintenance)
class MaintenanceAdmin(admin.ModelAdmin):
    list_display = ('machine', 'maintenance_type', 'maintenance_date')


@admin.register(Complaint)
class ComplaintAdmin(admin.ModelAdmin):
    list_display = ('machine', 'failure_node', 'recovery_method')

# Список моделей-справочников, которые нужно просто вывести списком
simple_models = [EngineModel,TransmissionModel, DriveAxleModel, SteeringAxleModel, FailureNode,
                 RecoveryMethod, MachineModel, MaintenanceType]

for model in simple_models:
    try:
        admin.site.register(model)
    except admin.sites.AlreadyRegistered:
        pass