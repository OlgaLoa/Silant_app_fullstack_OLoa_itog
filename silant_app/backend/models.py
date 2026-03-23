import uuid
from django.db import models
from django.conf import settings
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.exceptions import ValidationError
from django.db.models.signals import post_save
from django.dispatch import receiver
# from rest_framework.authtoken.models import Token

# Справочник статусов пользователей (прав)
STATUS_CHOICES = (
    ('client', 'Клиент'),
    ('service', 'Сервисная организация'),
    ('manager', 'Менеджер'),
)
# ======================================================================================================================
# 1. СПРАВОЧНИКИ ДЕТАЛЕЙ (ДВИГАТЕЛЬ, ТРАНСМИССИЯ, ВЕДУЩИЙ МОСТ, УПРАВЛЯЕМЫЙ МОСТ, УЗЕЛ ОТКАЗА, СПОСОБ ВОССТАНОВЛЕНИЯ,
#                         ВИД ТО, МОДЕЛЬ ТЕХНИКИ)
# ======================================================================================================================
# 1.1 Модель двигателя (справочник)
class EngineModel(models.Model):
    # Название (например, "ЯМЗ-238", "Cummins QSB6.7")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название модели двигателя"
    )

    # Описание (технические характеристики, мощность, объем)
    description = models.TextField(
        verbose_name="Описание двигателя",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Модель двигателя"
        verbose_name_plural = "Модели двигателей"
        ordering = ['name']

    def __str__(self):
        return self.name

# 1.2. Модель трансмиссии (справочник)
class TransmissionModel(models.Model):
    # Название (например, "ZF 6WG200", "DANA T20000")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название модели трансмиссии"
    )

    # Описание (тип КПП, количество передач, технические параметры)
    description = models.TextField(
        verbose_name="Описание трансмиссии",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Модель трансмиссии"
        verbose_name_plural = "Модели трансмиссий"
        ordering = ['name']

    def __str__(self):
        return self.name

# 1.3. Модель ведущего моста (справочник)
class DriveAxleModel(models.Model):
    # Название (например, "МАЗ-5440", "Kessler D81")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название модели ведущего моста"
    )

    # Описание (передаточное число, грузоподъемность, тип тормозов)
    description = models.TextField(
        verbose_name="Описание ведущего моста",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Модель ведущего моста"
        verbose_name_plural = "Модели ведущих мостов"
        ordering = ['name']

    def __str__(self):
        return self.name
# 1.4. Модель управляемого моста (справочник)
class SteeringAxleModel(models.Model):
    # Название (например, "УМ-12", "Steering Axle Type A")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название модели управляемого моста"
    )

    # Описание (угол поворота, нагрузка, тип шкворней)
    description = models.TextField(
        verbose_name="Описание управляемого моста",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Модель управляемого моста"
        verbose_name_plural = "Модели управляемых мостов"
        ordering = ['name']

    def __str__(self):
        return self.name
# 1.5 Модель Узла отказа (справочник)
class FailureNode(models.Model):
    # Название (например, "Тормозная система", "Электрооборудование")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название узла отказа"
    )

    # Описание (какие конкретно компоненты входят в этот узел)
    description = models.TextField(
        verbose_name="Описание узла",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Узел отказа"
        verbose_name_plural = "Узлы отказа"
        ordering = ['name']

    def __str__(self):
        return self.name

#1.6 Модель способа восстановления (справочник)
class RecoveryMethod(models.Model):
    # Название (например, "Замена запчастей", "Ремонт", "Настройка/Регулировка")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название способа восстановления"
    )

    # Описание (в каких случаях применяется, требования к оборудованию)
    description = models.TextField(
        verbose_name="Описание способа",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Способ восстановления"
        verbose_name_plural = "Способы восстановления"
        ordering = ['name']

    def __str__(self):
        return self.name
# 1.7 Модель техники (справочник)
class MachineModel(models.Model):
    # Название (например, "ПД8", "ВГ-150")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название модели"
    )

    # Описание (характеристики, особенности)
    description = models.TextField(
        verbose_name="Описание",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Модель машины"
        verbose_name_plural = "Модели машин"
        ordering = ['name']

    def __str__(self):
        return self.name

# 1.8 Модель вид ТО (справочник)
class MaintenanceType(models.Model):
    # Название (например, "ТО-1 (250 м/ч)", "Сезонное ТО")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название вида ТО"
    )

    # Описание (перечень регламентных работ, заменяемые фильтры)
    description = models.TextField(
        verbose_name="Описание работ",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Вид ТО"
        verbose_name_plural = "Виды ТО"
        ordering = ['name']

    def __str__(self):
        return self.name
# ======================================================================================================================
# 2. СПРАВОЧНИКИ ОРГАНИЗАЦИЙ (КЛИЕНТЫ, СЕРВИСНЫЕ КОМПАНИИ, ОРГАНИЗАЦИИ ПО ТО)
# ======================================================================================================================
# 2.1. Справочник клиентов
class Client(models.Model):
    # Название организации (например, "ООО СтройТранс", "ПАО Газпром")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название организации клиента"
    )

    # Описание (ИНН, юридический адрес, контактные данные офиса)
    description = models.TextField(
        verbose_name="Описание и реквизиты",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Клиент (организация)"
        verbose_name_plural = "Клиенты (организации)"
        ordering = ['name']

    def __str__(self):
        return self.name

# 2.2 Модель сервисная компания (справочник)
class ServiceCompany(models.Model):
    # Название (например, "ООО СпецТехСервис", "Сервис-Центр Север")
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название сервисной компании"
    )

    # Описание (адреса филиалов, специализация, контактные лица)
    description = models.TextField(
        verbose_name="Описание компании",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Сервисная компания"
        verbose_name_plural = "Сервисные компании"
        ordering = ['name']

    def __str__(self):
        return self.name

#2.3 Модель Организация, проводившая ТО (справочник)
class MaintenanceCompany(models.Model):
    name = models.CharField(
        max_length=255,
        unique=True,
        verbose_name="Название организации",
        default='самостоятельно'
    )
    description = models.TextField(
        verbose_name="Описание организации",
        blank=True,
        null=True
    )

    class Meta:
        verbose_name = "Организация, проводившая ТО"
        verbose_name_plural = "Организации, проводившие ТО"
        ordering = ['name']

    def __str__(self):
        return self.name

# ======================================================================================================================
# 3. СПРАВОЧНИК ПОЛЬЗОВАТЕЛЕЙ, ССЫЛАЮЩИЙСЯ НА Client и ServiceCompany
# ======================================================================================================================
#для кастомных пользователей Django, чтобы корректно работали команды типа createsuperuser.
class UserManager(BaseUserManager):
    def create_user(self, username, status, password=None, **extra_fields):
        if not username:
            raise ValueError('Username  обязателен')
        user = self.model(username=username, status=status, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    #чтобы создать первого администратора через команду python manage.py createsuperuser
    def create_superuser(self, username, status='manager', password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        # Принудительно ставим статус менеджер для суперюзера
        return self.create_user(username, status='manager', password=password, **extra_fields)


# 3.1. Справочник всех пользователей (клиенты и сервисные компании)
class User(AbstractBaseUser, PermissionsMixin): # Без PermissionsMixin Django не сможет проверить user.is_superuser или управлять группами. Это необходимо для работы стандартной админки.
    # Логин и пароль
    username = models.CharField(
        max_length=20,
        unique=True,
        verbose_name="Логин (username)"
    )
    #для allauth
    email = models.EmailField(
        unique=True,
        blank=True,
        null=True,
        verbose_name="Email")

    # Статус (роль)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        verbose_name="Статус (роль)"
    )

    # Связи со справочниками организаций
    service_company = models.ForeignKey(
        'ServiceCompany',
        on_delete=models.CASCADE,
        blank=True,
        null=True,
        verbose_name="Привязка к сервисной компании"
    )
# Сервисная организация (поле service_company): Если это мастер из «ТехСервис», вы ставите статус service и выбираете компанию «ТехСервис».
# Результат: Этот пользователь будет видеть только те машины и рекламации, за которые отвечает компания «ТехСервис».

    client = models.ForeignKey(
        'Client',
        on_delete=models.CASCADE,
        blank=True,
        null=True,
        verbose_name="Привязка к клиенту"
    )
# Клиент (поле client): Если вы регистрируете представителя компании «Газпром», вы ставите ему статус client и в выпадающем списке выбираете организацию «Газпром» (из вашего справочника клиентов).
# Результат: Теперь система знает: «Этот пользователь видит только те машины, где в поле Клиент указан Газпром»
# Менеджер: Это «суперпользователь» или сотрудник завода-изготовителя. Он не привязан ни к конкретному клиенту, ни к конкретному сервису.
# Результат: Он видит все машины, все ТО и все рекламации в системе.

    # Обязательные поля для Django Admin и системы прав
    is_staff = models.BooleanField(default=False, verbose_name="Сотрудник (доступ в админку)")
    is_active = models.BooleanField(default=True, verbose_name="Активен")
    objects = UserManager()# Добавляем менеджер

    # Настройки для Django Auth
    USERNAME_FIELD = 'username'  # Поле, которое будет считаться логином
    REQUIRED_FIELDS = ['status']  # Поля, обязательные при создании через консоль

    class Meta:
        verbose_name = "Пользователь"
        verbose_name_plural = "Пользователи"


    def clean(self):
        super().clean()

        # Если это клиент, он обязан быть привязан к справочнику клиентов
        if self.status == 'client' and not self.client:
            raise ValidationError("Для статуса 'Клиент' необходимо выбрать организацию из справочника клиентов.")

        # Если это сервис, он обязан быть привязан к сервисной компании
        if self.status == 'service' and not self.service_company:
            raise ValidationError(
                "Для статуса 'Сервисная организация' необходимо выбрать компанию из справочника сервисов.")

        # Если это менеджер, зануляем привязки (на всякий случай)
        if self.status == 'manager':
            self.client = None
            self.service_company = None
#Когда вы будете делать фронтенд (веб-сайт), эта логика позволит вам писать простые запросы:
# Для клиента: Machine.objects.filter(client=request.user.client)
# Для сервиса: Machine.objects.filter(service_company=request.user.service_company)
# Для менеджера: Machine.objects.all()
    def __str__(self):
        return f"{self.username} [{self.get_status_display()}]"

#чтобы токен создавался автоматически сразу после регистрации пользователя (или создания его через админку)
# @receiver(post_save, sender=settings.AUTH_USER_MODEL)
# def create_auth_token(sender, instance=None, created=False, **kwargs):
#     if created:
#         Token.objects.create(user=instance)

# ======================================================================================================================
# 4. ОСНОВНЫЕ СУЩНОСТИ (МАШИНА, ТЕХНИЧЕСКОЕ ОБСЛУЖИВАНИЕ, РЕКЛАМАЦИЯ)
# ======================================================================================================================
# 4.1 Ключевая сущность — «машина»
class Machine(models.Model):
    # Зав. № машины (уникальный)
    machine_id = models.CharField(
        max_length=20,
        unique=True,
        verbose_name="Зав. № машины",
        null=False,
    )

    # Модель техники (справочник)
    machine_model = models.ForeignKey(
        MachineModel,
        on_delete=models.CASCADE,
        verbose_name="Модель машины"
    )

    # Двигатель (справочник)
    engine_model = models.ForeignKey(
        EngineModel,
        on_delete=models.CASCADE,
        verbose_name="Модель двигателя"
    )
    engine_number = models.CharField(max_length=100, verbose_name="Зав. № двигателя") #(свободный ввод)

    # Трансмиссия (справочник)
    transmission_model = models.ForeignKey(
        TransmissionModel,
        on_delete=models.CASCADE,
        verbose_name="Модель трансмиссии"
    )
    transmission_number = models.CharField(max_length=100, verbose_name="Зав. № трансмиссии")#(свободный ввод)

    # Ведущий мост (справочник)
    drive_axle_model = models.ForeignKey(
        DriveAxleModel,
        on_delete=models.CASCADE,
        verbose_name="Модель ведущего моста"
    )
    drive_axle_number = models.CharField(max_length=100, verbose_name="Зав. № ведущего моста") #(свободный ввод)

    # Управляемый мост (справочник)
    steering_axle_model = models.ForeignKey(
        SteeringAxleModel,
        on_delete=models.CASCADE,
        verbose_name="Модель управляемого моста"
    )
    steering_axle_number = models.CharField(max_length=100, verbose_name="Зав. № управляемого моста") #(свободный ввод)

    # Поставка
    supply_contract = models.CharField(max_length=255, verbose_name="Договор поставки №, дата")  #(свободный ввод)
    shipping_date = models.DateField(verbose_name="Дата отгрузки с завода")  #(календарь)

    # Эксплуатация
    consignee = models.CharField(max_length=255, verbose_name="Грузополучатель (конечный потребитель)") #(свободный ввод)
    delivery_address = models.TextField(verbose_name="Адрес поставки (эксплуатации)") #(свободный ввод)
    equipment_options = models.TextField(verbose_name="Комплектация (доп. опции)", blank=True) #(свободный ввод)

    # Клиент (справочник пользователей с соответствующими правами)
    client = models.ForeignKey(
        Client,
        on_delete=models.CASCADE,
        related_name='machines_as_client', #чтобы получить все машины, принадлежащие КАК КЛИЕНТУ-ПОКУПАТЕЛЮ (user.machines_as_client — машины, которыми он владеет)
        verbose_name="Клиент"
    )

    # Сервисная компания с соответствующими правами)
    service_company = models.ForeignKey(
        ServiceCompany,
        on_delete=models.CASCADE,
        related_name='machines_as_service', #чтобы получить все машины, обслуживающиеся КАК СЕРВИСНОЙ-КОМПАНИЕЙ (user.machines_as_service — машины, которые он чинит)
        verbose_name="Сервисная компания"
    )

    # для админ панели читабельный вид
    class Meta:
        verbose_name = "Машина"
        verbose_name_plural = "Машины"
        ordering = ['machine_id']

    def __str__(self):
        return f"(Зав. №{self.machine_id})"


# 4.2 Сущность «ТО»
class Maintenance(models.Model):
    # Вид ТО (справочник)
    maintenance_type = models.ForeignKey(
        MaintenanceType,
        on_delete=models.SET_NULL,
        null=True,
        verbose_name="Вид ТО"
    )

    # Дата проведения ТО
    maintenance_date = models.DateField(verbose_name="Дата проведения ТО")

    # Наработка, м/час
    operating_hours = models.PositiveIntegerField(verbose_name="Наработка, м/час")

    # Заказ-наряд
    order_number = models.CharField(max_length=100,  unique=True, verbose_name="№ заказ-наряда")
    order_date = models.DateField(verbose_name="Дата заказ-наряда")

    # Организация, проводившая ТО (справочник)
    maintenance_company = models.ForeignKey(
        MaintenanceCompany,
        on_delete=models.SET_NULL,
        null=True,
        verbose_name="Организация, проводившая ТО"
    )

    # Машина (привязка к базе данных машин)
    machine = models.ForeignKey(
        'Machine',
        on_delete=models.CASCADE,
        related_name='maintenances',
        verbose_name="Машина"
    )

    # Сервисная компания (справочник пользователей)
    service_company = models.ForeignKey(
        ServiceCompany,
        on_delete=models.CASCADE,
        related_name='performed_maintenances',
        verbose_name="Сервисная компания"
    )

    class Meta:
        verbose_name = "Техническое обслуживание"
        verbose_name_plural = "Технические обслуживания"
        ordering = ['-maintenance_date'] # Последние ТО будут сверху

    def __str__(self):
        return f"ТО {self.machine.machine_id} - {self.maintenance_date}"

# 4.3 Сущность «Рекламации»
class Complaint(models.Model):
    complaint_id = models.CharField(
        max_length=20,
        unique=True,
        verbose_name="номер рекламации",
        null=False,
    )

    # Дата отказа
    failure_date = models.DateField(verbose_name="Дата отказа")

    # Наработка, м/час
    operating_hours = models.PositiveIntegerField(verbose_name="Наработка, м/час")

    # Узел отказа (справочник)
    failure_node = models.ForeignKey(
        FailureNode,
        on_delete=models.CASCADE,
        verbose_name="Узел отказа"
    )

    # Описание отказа
    failure_description = models.TextField(verbose_name="Описание отказа")

    # Способ восстановления (справочник)
    recovery_method = models.ForeignKey(
        RecoveryMethod,
        on_delete=models.CASCADE,
        verbose_name="Способ восстановления"
    )

    # Используемые запасные части
    spare_parts = models.TextField(verbose_name="Используемые запасные части", blank=True)

    # Дата восстановления
    recovery_date = models.DateField(verbose_name="Дата восстановления")

    # Машина (ссылка на модель Machine)
    machine = models.ForeignKey(
        'Machine',
        on_delete=models.CASCADE,
        related_name='complaints',
        verbose_name="Машина"
    )

    # Сервисная компания (пользователь)
    service_company = models.ForeignKey(
        ServiceCompany,
        on_delete=models.CASCADE,
        related_name='handled_complaints',
        verbose_name="Сервисная компания"
    )

# ======================================================================================================================
# 5.Расчетное поле: Время простоя техники (в днях) (Дата восстановления-Дата отказа)
# ======================================================================================================================
    @property
    def downtime(self):
        if self.recovery_date and self.failure_date:
            delta = self.recovery_date - self.failure_date
            return delta.days
        return 0

    class Meta:
        verbose_name = "Рекламация"
        verbose_name_plural = "Рекламации"
        ordering = ['-failure_date']

    def __str__(self):
        return f"Рекламация {self.machine.machine_id} от {self.failure_date}"

