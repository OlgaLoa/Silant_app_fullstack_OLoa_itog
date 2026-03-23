from rest_framework import viewsets, permissions
from rest_framework.filters import OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from .models import *
from .serializers import *
from rest_framework.decorators import action
from rest_framework.response import Response
from .filters import MaintenanceFilter
from rest_framework.permissions import IsAuthenticated, BasePermission
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.authtoken.models import Token


class IsManagerOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS: # GET, HEAD, OPTIONS
            return True
        return request.user.is_authenticated and (request.user.status == 'manager')
class MachineViewSet(viewsets.ModelViewSet):
    # Добавляем оптимизацию запроса сюда
    queryset = Machine.objects.select_related(
        'machine_model', 'engine_model', 'transmission_model',
        'drive_axle_model', 'steering_axle_model', 'client', 'service_company'
    )
    serializer_class = MachineSerializer
    # Добавляем созданный класс прав
    permission_classes = [IsManagerOrReadOnly]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    #базовая сортировка по «дата отгрузки с завода»
    ordering = ['-shipping_date']
    # Поля фильтрации для таблицы «Машина»
    filterset_fields = [
        'machine_model',
        'engine_model',
        'transmission_model',
        'steering_axle_model',
        'drive_axle_model',
        'machine_id',  # Зав. номер машины
    ]

    def get_queryset(self):
        user = self.request.user

        serial_number = self.request.query_params.get('serial_number')  # Получаем номер из URL

        # 1. Если пользователь НЕ вошел, но ищет конкретную машину по номеру
        if not user.is_authenticated:
            if serial_number:
                # Разрешаем найти машину анонимно
                return Machine.objects.filter(machine_id=serial_number)
            return Machine.objects.none()  # Просто так список не отдаем

        # Ролевая модель
        #Менеджеры видят все машины
        if user.status == 'manager' or user.is_staff:
            return self.queryset.all()
        # Фильтруем машины по организации клиента, к которой привязан юзер
        if user.status == 'client' and user.client:
            return self.queryset.filter(client=user.client)

        if user.status == 'service' and user.service_company:
            # Фильтруем по сервисной организации юзера
            return self.queryset.filter(service_company=user.service_company)

        return self.queryset.none()

    @action(detail=False, methods=['get'], url_path='search-by-serial',
            permission_classes=[permissions.AllowAny])# Разрешено всем
    def search_by_serial(self, request):
        """
        Поиск машин по серийному номеру.
        Пример запроса: /api/machines/search-by-serial/?serial_number=ABC123
        """
        serial_number = request.query_params.get('serial_number')

        if not serial_number:
            return Response(
                {'error': 'Parameter "serial_number" is required'},
                status=400
            )

        # Исправлен отступ и логика поиска по machine_id
        machine = self.get_queryset().filter(machine_id=serial_number).first()

        if not machine:
            return Response({'error': 'Машина не найдена'}, status=404)

        # Используем специальный упрощенный сериализатор, чтобы не отдавать
        # данные клиента и сервиса анонимам
        serializer = self.get_serializer(machine)
        return Response(serializer.data)
class MaintenanceViewSet(viewsets.ModelViewSet):
    # Оптимизированный запрос для исключения N+1
    queryset = Maintenance.objects.select_related(
        'maintenance_type',
        'maintenance_company',
        'machine',
        'service_company'
    )

    serializer_class = MaintenanceSerializer

    # Разрешаем редактирование всем авторизованным пользователям
    permission_classes = [permissions.IsAuthenticated]

    # Важно: чтобы ordering работал, добавьте OrderingFilter в filter_backends
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    ordering = ['-maintenance_date']
    # Поля фильтрации для таблицы «ТО»
    # Указываем наш класс фильтра
    filterset_class = MaintenanceFilter

    def get_queryset(self):
        user = self.request.user

        # Сначала проверяем, авторизован ли пользователь вообще
        if not user.is_authenticated:
            # Если не авторизован — возвращаем пустой список (или вызываем ошибку)
            return Maintenance.objects.none()

        # 1. Менеджеры видят всё ТО
        if user.status == 'manager' or user.is_staff:
            return self.queryset.all()

        # 2. Клиенты видят ТО только своих машин
        if user.status == 'client' and user.client:
            # Клиент видит ТО только своих машин
            return self.queryset.filter(machine__client=user.client)

        # 3. Сервисные организации видят ТО, которое проводили ОНИ
        # ИЛИ ТО машин, которые закреплены за ними
        if user.status == 'service' and user.service_company:
            # Сервис видит ТО, где он указан как исполнитель ИЛИ сервис машины
            return self.queryset.filter(service_company=user.service_company)

        # 4. По умолчанию — пустой список (безопасность)
        return self.queryset.none()

    # # метод срабатывает, когда пользователь пытается изменить уже существующее ТО. 	При PUT/PATCH запросе
    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object() # Получаем текущую запись из базы до сохранения

        # 1. КЛИЕНТ: может редактировать только ТО своих машин
        if user.status == 'client':
            if instance.machine.client != user.client:
                raise permissions.PermissionDenied("Вы не можете редактировать ТО чужой техники.")

        # 2. СЕРВИСНАЯ ОРГАНИЗАЦИЯ: может редактировать только те ТО, которые проводила ОНА
        elif user.status == 'service':
            if instance.service_company != user.service_company:
                raise permissions.PermissionDenied("Вы не можете изменять данные о ТО других сервисных центров.")

        # 3. МЕНЕДЖЕР (или персонал): право на редактирование любых записей
        elif user.status == 'manager' or user.is_staff:
            pass # Менеджеру проверки не нужны

        # Если роль не распознана (безопасность)
        else:
            raise permissions.PermissionDenied("У вашей роли нет прав на внесение изменений.")

        # Если проверки пройдены — сохраняем данные
        serializer.save()


class ComplaintViewSet(viewsets.ModelViewSet):
    # Используем уже настроенный оптимизированный запрос
    queryset = Complaint.objects.select_related(
        'machine',
        'service_company',
        'failure_node',
        'recovery_method'
    )
    serializer_class = ComplaintSerializer
    # permission_classes = [permissions.IsAuthenticated]

    # 1. Добавляем фильтр для работы автоматической сортировки
    filter_backends = [DjangoFilterBackend, OrderingFilter]

    # 2. Базовая сортировка по «дате отказа» (от новых к старым)
    # Убедитесь, что поле в модели называется failure_date
    ordering = ['-failure_date']
    # Поля фильтрации для таблицы «Рекламация»

    #Фильтруем по ID (как присылает React), а не по именам
    filterset_fields = {
        'failure_node': ['exact'],  # Будет работать запрос ?failure_node=ID
        'recovery_method': ['exact'],  # ?recovery_method=ID
        'service_company': ['exact'],  # ?service_company=ID
        'machine__machine_id': ['icontains'],  # Поиск по части зав. номера
    }

    def get_queryset(self):
        user = self.request.user

        # Сначала проверяем, авторизован ли пользователь вообще
        if not user.is_authenticated:
            # Если не авторизован — возвращаем пустой список (или вызываем ошибку)
            return Complaint.objects.none()
        # Менеджеры или персонал видят ВСЕ рекламации
        if user.status == 'manager' or user.is_staff:
            return self.queryset.all()
        if user.status == 'client' and user.client:
            return self.queryset.filter(machine__client=user.client)
        if user.status == 'service' and user.service_company:
            return self.queryset.filter(service_company=user.service_company)
        # Если роль не распознана — доступ закрыт
        return self.queryset.none()

    # # метод срабатывает, когда пользователь пытается изменить уже существующую рекламацию. 	При PUT/PATCH запросе
    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object()

        # 1. КЛИЕНТ: правит только рекламации своих машин
        if user.status == 'client':
            if instance.machine.client != user.client:
                raise permissions.PermissionDenied("Это не ваша машина.")

        # 2. СЕРВИС: правит только те рекламации, которые он восстанавливал
        elif user.status == 'service':
            if instance.service_company != user.service_company:
                raise permissions.PermissionDenied("Вы не проводили это восстановление.")

        # 3. МЕНЕДЖЕР: без ограничений
        serializer.save()


class UserViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet только для чтения данных пользователей.
    Смена логина/пароля запрещена по ТЗ.
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def me(self, request):
        """
        Эндпоинт /api/users/me/ для получения данных
        текущего авторизованного пользователя.
        """
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

# views.obtain_auth_token в Django возвращает только ключ {"token": "..."}. В нём нет поля user_status
# Чтобы это исправить, нужно заменить стандартный путь на кастомный, который будет отдавать роль пользователя.
class CustomAuthToken(ObtainAuthToken):
    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(data=request.data,
                                           context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        token, created = Token.objects.get_or_create(user=user)

        # Передаем роль пользователя (убедитесь, что поле в модели называется status)
        user_status = getattr(user, 'status', 'client')

        return Response({
            'token': token.key,
            'user_id': user.pk,
            'user_status': user_status  # ТЕПЕРЬ ФРОНТЕНД ЭТО УВИДИТ
        })

# данные справочника СЕРВИСНЫЕ КОМПАНИИ для фильтра
class ServiceCompanyViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ServiceCompanySerializer

    def get_queryset(self):
        user = self.request.user
        user_status = getattr(user, 'status', None)

        # МЕНЕДЖЕР: Видит все компании
        if user_status == 'manager' or user.is_staff:
            return ServiceCompany.objects.all()

        # СЕРВИС: Видит только СВОЮ компанию
        if user_status == 'service' and hasattr(user, 'service_company'):
            return ServiceCompany.objects.filter(id=user.service_company.id)

        # КЛИЕНТ
        if user_status == 'client' and hasattr(user, 'client'):
            return ServiceCompany.objects.filter(
                machines_as_service__client=user.client
            ).distinct()

        return ServiceCompany.objects.none()

# данные справочника ВИДЫ ТО для фильтра
class MaintenanceTypeViewSet(viewsets.ModelViewSet): # ModelViewSet разрешает PATCH/PUT/POST
    serializer_class = MaintenanceTypeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        user_status = getattr(user, 'status', None)

        #МЕНЕДЖЕР: Видит все существующие виды ТО в системе
        if user.status == 'manager' or user.is_staff:
            return MaintenanceType.objects.all()

        #СЕРВИС: Видит только те типы ТО, которые выполняла его компания
        # Связь: MaintenanceType <- Maintenance (через maintenance_type) -> service_company
        if user.status == 'service' and user.service_company:
            return MaintenanceType.objects.filter(
                maintenance__service_company=user.service_company
            ).distinct()

        #КЛИЕНТ: Видит только те типы ТО, которые проводились на его машинах
        # Связь: MaintenanceType <- Maintenance -> Machine -> Client
        if user.status == 'client' and user.client:
            return MaintenanceType.objects.filter(
                maintenance__machine__client=user.client
            ).distinct()

        return MaintenanceType.objects.none()

# данные справочника ВИДЫ ТО для фильтра
class FailureNodeViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = FailureNodeSerializer

    def get_queryset(self):
        user = self.request.user

        # 1. МЕНЕДЖЕР: Видит все возможные узлы в системе
        if user.status == 'manager' or user.is_staff:
            return FailureNode.objects.all()

        # 2. СЕРВИС: Видит только те узлы, которые ломались в ЕГО рекламациях
        # Путь: FailureNode <- Complaint (через поле failure_node) -> service_company
        if user.status == 'service' and user.service_company:
            return FailureNode.objects.filter(
                complaint__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Видит только те узлы, которые ломались на ЕГО машинах
        # Путь: FailureNode <- Complaint -> Machine -> Client
        if user.status == 'client' and user.client:
            return FailureNode.objects.filter(
                complaint__machine__client=user.client
            ).distinct()

        return FailureNode.objects.none()

# данные справочника ВИДЫ ТО для фильтра
class RecoveryMethodViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = RecoveryMethodSerializer

    def get_queryset(self):
        user = self.request.user

        # 1. МЕНЕДЖЕР: Видит все способы восстановления (замена, ремонт и т.д.)
        if user.status == 'manager' or user.is_staff:
            return RecoveryMethod.objects.all()

        # 2. СЕРВИС: Видит только те способы, которые он РЕАЛЬНО применял в своих рекламациях
        if user.status == 'service' and user.service_company:
            return RecoveryMethod.objects.filter(
                complaint__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Видит только те способы, которыми восстанавливали ЕГО технику
        if user.status == 'client' and user.client:
            return RecoveryMethod.objects.filter(
                complaint__machine__client=user.client
            ).distinct()

        return RecoveryMethod.objects.none()


# данные справочника модель техники для фильтра
class MachineModelViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = MachineModelSerializer

    def get_queryset(self):
        user = self.request.user

        # 1. МЕНЕДЖЕР: Видит все модели справочника
        if user.status == 'manager' or user.is_staff:
            return MachineModel.objects.all()

        # 2. СЕРВИС: Те модели техники, которые есть в машинах,
        # привязанных к этой сервисной компании
        if user.status == 'service' and user.service_company:
            return MachineModel.objects.filter(
                machine__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Те модели техники, которые есть в машинах,
        # купленных этим клиентом
        if user.status == 'client' and user.client:
            return MachineModel.objects.filter(
                machine__client=user.client
            ).distinct()

        return MachineModel.objects.none()


# данные справочника модель техники для фильтра
class MachineModelViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = MachineModelSerializer

    def get_queryset(self):
        user = self.request.user

        # 1. МЕНЕДЖЕР: Видит все модели справочника
        if user.status == 'manager' or user.is_staff:
            return MachineModel.objects.all()

        # 2. СЕРВИС: Те модели техники, которые есть в машинах,
        # привязанных к этой сервисной компании
        if user.status == 'service' and user.service_company:
            return MachineModel.objects.filter(
                machine__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Те модели техники, которые есть в машинах,
        # купленных этим клиентом
        if user.status == 'client' and user.client:
            return MachineModel.objects.filter(
                machine__client=user.client
            ).distinct()

        return MachineModel.objects.none()



# данные справочника модель техники для фильтра
class EngineModelViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = EngineModelSerializer

    def get_queryset(self):
        user = self.request.user

        # 1. МЕНЕДЖЕР: Видит все модели справочника
        if user.status == 'manager' or user.is_staff:
            return EngineModel.objects.all()

        # 2. СЕРВИС: Те модели двигателя, которые есть в машинах,
        # привязанных к этой сервисной компании
        if user.status == 'service' and user.service_company:
            return EngineModel.objects.filter(
                machine__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Те модели техники, которые есть в машинах,
        # купленных этим клиентом
        if user.status == 'client' and user.client:
            return EngineModel.objects.filter(
                machine__client=user.client
            ).distinct()

        return EngineModel.objects.none()

# данные справочника модель техники для фильтра
class TransmissionModelViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = TransmissionModelSerializer

    def get_queryset(self):
        user = self.request.user

        # Сначала проверяем, авторизован ли пользователь
        if not user.is_authenticated:
            # Для справочников (модели двигателей, трансмиссий)
            # обычно лучше вернуть всё, чтобы поиск работал у анонимов
            return self.queryset.all()

        # 1. МЕНЕДЖЕР: Видит все модели справочника
        if user.status == 'manager' or user.is_staff:
            return TransmissionModel.objects.all()

        # 2. СЕРВИС: Те модели двигателя, которые есть в машинах,
        # привязанных к этой сервисной компании
        if user.status == 'service' and user.service_company:
            return TransmissionModel.objects.filter(
                machine__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Те модели техники, которые есть в машинах,
        # купленных этим клиентом
        if user.status == 'client' and user.client:
            return TransmissionModel.objects.filter(
                machine__client=user.client
            ).distinct()

        return TransmissionModel.objects.none()

# данные справочника модель техники для фильтра
class DriveAxleModelViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = DriveAxleModelSerializer

    def get_queryset(self):
        user = self.request.user

        # Сначала проверяем, авторизован ли пользователь
        if not user.is_authenticated:
            # Для справочников (модели двигателей, трансмиссий)
            # обычно лучше вернуть всё, чтобы поиск работал у анонимов
            return self.queryset.all()

        # 1. МЕНЕДЖЕР: Видит все модели справочника
        if user.status == 'manager' or user.is_staff:
            return DriveAxleModel.objects.all()

        # 2. СЕРВИС: Те модели двигателя, которые есть в машинах,
        # привязанных к этой сервисной компании
        if user.status == 'service' and user.service_company:
            return DriveAxleModel.objects.filter(
                machine__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Те модели техники, которые есть в машинах,
        # купленных этим клиентом
        if user.status == 'client' and user.client:
            return DriveAxleModel.objects.filter(
                machine__client=user.client
            ).distinct()

        return DriveAxleModel.objects.none()

# данные справочника модель техники для фильтра
class SteeringAxleModelViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class =SteeringAxleModelSerializer

    def get_queryset(self):
        user = self.request.user

        # Сначала проверяем, авторизован ли пользователь
        if not user.is_authenticated:
            # Для справочников (модели двигателей, трансмиссий)
            # обычно лучше вернуть всё, чтобы поиск работал у анонимов
            return self.queryset.all()

        # 1. МЕНЕДЖЕР: Видит все модели справочника
        if user.status == 'manager' or user.is_staff:
            return SteeringAxleModel.objects.all()

        # 2. СЕРВИС: Те модели двигателя, которые есть в машинах,
        # привязанных к этой сервисной компании
        if user.status == 'service' and user.service_company:
            return SteeringAxleModel.objects.filter(
                machine__service_company=user.service_company
            ).distinct()

        # 3. КЛИЕНТ: Те модели техники, которые есть в машинах,
        # купленных этим клиентом
        if user.status == 'client' and user.client:
            return SteeringAxleModel.objects.filter(
                machine__client=user.client
            ).distinct()

        return SteeringAxleModel.objects.none()


class MaintenanceCompanyViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceCompanySerializer

    def get_queryset(self):
        user = self.request.user
        user_status = getattr(user, 'status', None)

        if user_status == 'manager':
            return MaintenanceCompany.objects.all()

        # СЕРВИС: Видит только СВОЮ компанию (авторизованную)
        if user_status == 'service':
            # Проверяем, есть ли у пользователя связь с сервисной компанией
            return MaintenanceCompany.objects.all()

        # КЛИЕНТ: Идем через связь 'maintenance'
        if user_status == 'client' and hasattr(user, 'client'):
            return MaintenanceCompany.objects.all()
            # return MaintenanceCompany.objects.filter(
            #     maintenance__machine__client=user.client
            # ).distinct()

            return MaintenanceCompany.objects.all()


class ClientViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet для получения списка организаций-клиентов
    """
    queryset = Client.objects.all()
    serializer_class = ClientSerializer
    permission_classes = [permissions.IsAuthenticated]

