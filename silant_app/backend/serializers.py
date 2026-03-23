# Прежде чем передавать данные, нам нужно научиться их сериализовать,
# то есть превращать в последовательность байтов.
from .models import *
from rest_framework import serializers


class EngineModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = EngineModel
        fields = ('id', 'name', 'description')

class TransmissionModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = TransmissionModel
        fields = ('id', 'name', 'description')

class DriveAxleModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = DriveAxleModel
        fields = ('id', 'name', 'description')

class SteeringAxleModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = SteeringAxleModel
        fields = ('id', 'name', 'description')

class FailureNodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = FailureNode
        fields = ('id', 'name', 'description')

class RecoveryMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecoveryMethod
        fields = ('id', 'name', 'description')

class MachineModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = MachineModel
        fields = ('id', 'name', 'description')

class MaintenanceTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = MaintenanceType
        fields = ('id', 'name', 'description')

class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ('id', 'name', 'description')

class ServiceCompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCompany
        fields = ('id', 'name', 'description')

class MaintenanceCompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = MaintenanceCompany
        fields = ('id', 'name', 'description')

# Авторизация должна проводиться по логину/паролю,
# которые назначаются администратором системы. Пользователь не может самостоятельно поменять логин и/или пароль.
class UserSerializer(serializers.ModelSerializer):
    # Поля только для чтения (отображают названия вместо ID)
    client_name = serializers.CharField(source='client.name', read_only=True)
    service_company_name = serializers.CharField(source='service_company.name', read_only=True)

    # Пароль можно только отправить (POST), но нельзя увидеть (GET)
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        # ОБЯЗАТЕЛЬНО добавляем все объявленные поля сюда:
        fields = [
            'id', 'username', 'password', 'status',
            'client', 'client_name',
            'service_company', 'service_company_name'
        ]
        # Убираем 'token', если удалили его из модели User
        read_only_fields = ['username', 'status']

    def create(self, validated_data):
        # Метод create_user сам захеширует пароль и сохранит пользователя
        return User.objects.create_user(**validated_data)

    def validate(self, data):
        # Логика валидации статусов
        status = data.get('status')
        if status == 'client' and not data.get('client'):
            raise serializers.ValidationError({"client": "Необходим клиент."})
        if status == 'service' and not data.get('service_company'):
            raise serializers.ValidationError({"service_company": "Необходим сервис."})
        return data

class MachineSerializer(serializers.ModelSerializer):
    # Эти поля будут выводить __str__ связанных моделей (только для чтения)
    machine_model_name = serializers.StringRelatedField(source='machine_model', read_only=True)
    engine_model_name = serializers.StringRelatedField(source='engine_model', read_only=True)
    transmission_model_name = serializers.StringRelatedField(source='transmission_model', read_only=True)
    drive_axle_model_name = serializers.StringRelatedField(source='drive_axle_model', read_only=True)
    steering_axle_model_name = serializers.StringRelatedField(source='steering_axle_model', read_only=True)
    client_name = serializers.StringRelatedField(source='client', read_only=True)
    service_company_name = serializers.StringRelatedField(source='service_company', read_only=True)

    class Meta:
        model = Machine
        # Список всех полей: и оригинальных (для записи), и дополнительных (для вывода)
        fields = [
            'id', 'machine_id',
            'machine_model', 'machine_model_name',
            'engine_model', 'engine_model_name', 'engine_number',
            'transmission_model', 'transmission_model_name', 'transmission_number',
            'drive_axle_model', 'drive_axle_model_name', 'drive_axle_number',
            'steering_axle_model', 'steering_axle_model_name', 'steering_axle_number',
            'supply_contract', 'shipping_date', 'consignee',
            'delivery_address', 'equipment_options',
            'client', 'client_name',
            'service_company', 'service_company_name'
        ]


class MaintenanceSerializer(serializers.ModelSerializer):
    # Текстовые представления для фронтенда
    maintenance_type_name = serializers.StringRelatedField(source='maintenance_type', read_only=True)
    maintenance_company_name = serializers.StringRelatedField(source='maintenance_company', read_only=True)
    machine_id_str = serializers.ReadOnlyField(source='machine.machine_id')
    service_company_name = serializers.StringRelatedField(source='service_company', read_only=True)

    # Подтягиваем описание напрямую из связанных моделей (справочников) (для кликабельности строк в таблице)
    type_description = serializers.ReadOnlyField(source='maintenance_type.description')
    service_description = serializers.ReadOnlyField(source='service_company.description')

    # ID для формирования ссылки
    # 3. Явные ID для формирования ссылок (navigate)
    # Это гарантирует, что под ключом maintenance_type_id будет число 5, а не объект
    maintenance_type_id = serializers.ReadOnlyField(source='maintenance_type.id')
    maintenance_company_id = serializers.ReadOnlyField(source='maintenance_company.id')
    service_company_id = serializers.ReadOnlyField(source='service_company.id')

    class Meta:
        model = Maintenance
        fields = '__all__'  # Включает и ID для записи, и названия для чтения


class ComplaintSerializer(serializers.ModelSerializer):
    failure_node_name = serializers.StringRelatedField(source='failure_node', read_only=True)
    recovery_method_name = serializers.StringRelatedField(source='recovery_method', read_only=True)
    machine_id_str = serializers.ReadOnlyField(source='machine.machine_id')
    service_company_name = serializers.StringRelatedField(source='service_company', read_only=True)

    # Вычисляемое поле: сколько машина была в ремонте
    downtime = serializers.SerializerMethodField()

    class Meta:
        model = Complaint
        fields = [
            'id', 'failure_date', 'operating_hours', 'failure_node', 'failure_node_name',
            'failure_description', 'recovery_method', 'recovery_method_name',
            'spare_parts', 'recovery_date', 'machine', 'machine_id_str',
            'service_company', 'service_company_name', 'downtime'
        ]

    def get_downtime(self, obj):
        # Возвращает разницу в днях между восстановлением и отказом
        if obj.recovery_date and obj.failure_date:
            delta = obj.recovery_date - obj.failure_date
            return delta.days
        return 0

    # Валидация: дата восстановления не может быть раньше даты отказа
    def validate(self, data):
        if data['recovery_date'] < data['failure_date']:
            raise serializers.ValidationError({
                "recovery_date": "Дата восстановления не может быть раньше даты отказа."
            })
        return data
# сериализатор для справочка для фильтра
class ServiceCompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCompany
        fields = ['id', 'name']

# сериализатор для справочника для фильтра
class FailureNodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = FailureNode
        fields = ['id', 'name']

# сериализатор для справочника для фильтра
class RecoveryMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecoveryMethod
        fields = ['id', 'name']



class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ['id', 'name'] # Эти поля точно есть в вашей модели