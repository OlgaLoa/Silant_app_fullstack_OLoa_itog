from django_filters import rest_framework as filters
from .models import Maintenance, Machine, Complaint

class MachineFilter(filters.FilterSet):
    class Meta:
        model = Machine
        #параметры, кот  передавать в URL
        fields = [
            'machine_model',  # модель техники;
            'engine_model',  # модель двигателя;
            'transmission_model', # модель трансмиссии;
            'drive_axle_model',  #  модель ведущего моста
            'steering_axle_model'  # модель управляемого моста;

        ]
class MaintenanceFilter(filters.FilterSet):
    # Позволяем искать по заводскому номеру машины (связанное поле)
    machine_id = filters.CharFilter(field_name="machine__machine_id", lookup_expr='icontains') #ield_name="machine__machine_id" - пуль к данным внутри базы: те ТО (Maintenances), у которых в связанной машине поле machine_id совпадает с запросом

    class Meta:
        model = Maintenance
        fields = ['maintenance_type', 'machine_id', 'service_company']  # вид ТО;зав.номер машины;сервисная компания


class ComplaintFilter(filters.FilterSet):
    class Meta:
        model = Complaint
        fields = ['failure_node', 'recovery_method', 'service_company'] # Узел отказа  Способ восстановления  Сервисная компания


