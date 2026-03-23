from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import *

router = DefaultRouter()
router.register(r'machines', MachineViewSet, basename='machine')
router.register(r'clients', ClientViewSet, basename='client')
router.register(r'maintenances', MaintenanceViewSet, basename='maintenance')
router.register(r'complaints', ComplaintViewSet, basename='complaint')
router.register(r'users', UserViewSet, basename='user')
router.register(r'service-companies', ServiceCompanyViewSet, basename='service-company')
router.register(r'maintenance-companies', MaintenanceCompanyViewSet, basename='maintenance-company')
router.register(r'maintenance-types', MaintenanceTypeViewSet, basename='maintenance-type')
router.register(r'failure-nodes', FailureNodeViewSet, basename='failure-node')
router.register(r'recovery-methods', RecoveryMethodViewSet, basename='recovery-method')
router.register(r'machine-models', MachineModelViewSet, basename='machine_model')
router.register(r'engine-models', EngineModelViewSet, basename='engine_model')
router.register(r'transmission-models', TransmissionModelViewSet, basename='transmission_model')
router.register(r'drive-axle-models', DriveAxleModelViewSet, basename='drive_axle_model')
router.register(r'steering-axle-models', SteeringAxleModelViewSet, basename='steering_axle_model')

urlpatterns = [
    path('', include(router.urls)), # Все роуты из роутера подключаются здесь

]
