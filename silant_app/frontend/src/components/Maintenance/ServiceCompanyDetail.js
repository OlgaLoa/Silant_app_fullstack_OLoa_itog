import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axiosInstance';
import MaintenanceForm from '../Maintenance/MaintenanceForm'; // Для редактирования из таблицы
import '../EntityDetail/EntityDetail.css';

const ServiceCompanyDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [maintenances, setMaintenances] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const userStatus = localStorage.getItem('user_status')?.toLowerCase();
  const isManager = userStatus === 'manager' || userStatus === 'is_staff';

  useEffect(() => {
    // 1. Загружаем данные о компании
    api.get(`service-companies/${id}/`)
      .then(res => setInfo(res.data))
      .catch(err => console.error('Ошибка загрузки компании:', err));

    // 2. Загружаем все ТО, выполненные этой компанией
    api.get(`maintenances/?service_company=${id}`)
      .then(res => setMaintenances(res.data))
      .catch(err => console.error('Ошибка загрузки работ:', err));
  }, [id]);

  const handleSave = () => {
    api.get(`maintenances/?service_company=${id}`).then(res => {
      setMaintenances(res.data);
      setEditingId(null);
    });
  };

  if (!info) return <div className="loader">Загрузка...</div>;

  return (
    <div className="detail-container">
      <button className="btn-back" onClick={() => navigate(-1)}>← Назад</button>

      <div className="info-card">
        <h1>Сервисная компания: {info.name}</h1>

        {/* ТАБЛИЦА 1: Данные организации */}
        <table className="detail-table">
          <tbody>
            <tr>
              <td className="detail-label">Название:</td>
              <td className="detail-value"><strong>{info.name}</strong></td>
            </tr>
            <tr>
              <td className="detail-label">Описание и реквизиты:</td>
              <td className="detail-value">{info.description || "Данные не заполнены"}</td>
            </tr>
          </tbody>
        </table>

        {/* ТАБЛИЦА 2: История выполненных работ */}
        <div className="maintenance-history">
          <h3>Работы, выполненные организацией ({maintenances.length})</h3>

          {maintenances.length > 0 ? (
            <table className="maintenances-table">
              <thead>
                <tr>
                  <th>Машина</th>
                  <th>Вид ТО</th>
                  <th>Дата</th>
                  <th>Заказ-наряд</th>
                </tr>
              </thead>
              <tbody>
                {maintenances.map((m) => (
                  <tr
                    key={m.id}
                    className={isManager ? "maintenance-row-clickable" : ""}
                    onClick={() => isManager && setEditingId(m.id)}
                  >
                    <td>{m.machine_id_str}</td>
                    <td>{m.maintenance_type_name}</td>
                    <td>{new Date(m.maintenance_date).toLocaleDateString()}</td>
                    <td>№{m.order_number}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="no-data-msg">Эта компания еще не регистрировала сервисных работ.</p>
          )}
        </div>
      </div>

      {/* Модалка для редактирования */}
      {editingId && (
        <div className="modal-overlay" onClick={() => setEditingId(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            <MaintenanceForm
              key={editingId}
              initialData={maintenances.find(m => m.id === editingId)}
              onSave={handleSave}
              onClose={() => setEditingId(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceCompanyDetail;
