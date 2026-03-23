import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux'; // Хуки для Redux
import { setComplaint } from '../../store/complaintSlice';   // Наш экшен
import api from '../../api/axiosInstance';
import '../Machine/MachineList.css';
import ComplaintForm from './ComplaintForm';

const ComplaintList = () => {

 // 1. ПОЛУЧАЕМ данные из Redux Store (вместо useState)
  const complaints = useSelector((state) => state.complaints.list);
  const userStatus = localStorage.getItem('user_status')?.toLowerCase();
  const dispatch = useDispatch();

  // Состояния для справочников для фильтрации
  const [failureNodes, setFailureNodes] = useState([]);
  const [recoveryMethods, setRecoveryMethods] = useState([]);
  const [serviceCompanies, setServiceCompanies] = useState([]);

  // Для реализации фильтрации в проекте «Силант» на React + Redux, нам нужно добавить состояние фильтров и отправлять его на бэкенд при каждом изменении.
  const [filters, setFilters] = useState({
                                            failure_node: '',  // узел отказа (ID из справочника)
                                            recovery_method: '',        //способ восстановления (ID из справочника)
                                            service_company: '',});  // Сервисная компания (ID)

    //для кликабельности строк
  const navigate = useNavigate();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

    // Функция для открытия пустой формы (создание)
   const handleCreate = () => {
        setSelectedRecord(null);
        setIsFormOpen(true);
    };

  const handleEdit = (record) => {
    setSelectedRecord(record);
    setIsFormOpen(true);
  };


    // Внутренняя асинхронная функция для работы с API
    const fetchComplaints = async () => {
         try {
           // Создаем стандартный объект браузера для формирования строки параметров (все, что после ?), сюда будут добавляться параметры вводимые пользователем
            const params = new URLSearchParams(); //инструмент для сборки строки запроса
            // Проверяем: если в стейте фильтров выбрано "узел отказа", добавляем его в запрос
            if (filters.failure_node) params.append('failure_node', filters.failure_node); //params.append('key', 'value') - связывают React (фронтенд) и Django (бэкенд).
            if (filters.recovery_method) params.append('recovery_method', filters.recovery_method);
            if (filters.service_company) params.append('service_company', filters.service_company);
            //финальная склейка
            const response = await api.get(`complaints/?${params.toString()}`);//объект склеивает все добавленные данные через символ &

            dispatch(setComplaint(response.data));
      } catch (error) {
        console.error("Ошибка при загрузке Рекламации:", error);
      }
    };


  // 1. Загрузка справочников при старте
  useEffect(() => {
    const fetchDirectories = async () => {
      try {
        const [responseFailureNodes,responseRecoveryMethods,responseServiceCompanies] = await Promise.all([ //браузер отправляет 3 запроса одновременно и Код «замирает» (await) до тех пор, пока оба запроса не завершатся (или один из них не упадет).
          api.get('failure-nodes/'),
          api.get('recovery-methods/'),
          api.get('service-companies/')
        ]);
        setFailureNodes(responseFailureNodes.data);
        setRecoveryMethods(responseRecoveryMethods.data);
        setServiceCompanies(responseServiceCompanies.data);
      } catch (e) { console.error("Ошибка справочников", e); }
    };
    fetchDirectories();
  }, []); //код внутри выполнится только один раз — сразу после того, как компонент «отрисовался»

  // 2. Основной эффект загрузки данных с фильтрами (динамическую фильтрацию данных: как только пользователь что-то выбирает в интерфейсе, список Рекламаций обновляется автоматически.)
  useEffect(() => {
 // Запускаем созданную функцию
    fetchComplaints();
  }, [filters, dispatch]); // Массив зависимостей: запрос будет улетать заново каждый раз, когда меняются фильтры

// Универсальный обработчик для всех полей ввода (input, select)
  const handleFilterChange = (e) => {
  // Извлекаем имя поля (например, 'machine_id') и его текущее значение из события
        const { name, value } = e.target;
    // Обновляем состояние фильтров: копируем старые данные (...) и заменяем только изменившееся поле
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    return (
      <div className="table-container">
        {/* ШАПКА: Заголовок и кнопка в одной линии */}
        <div className="table-header-actions">
          <h1 style={{ color: '#163E6C', margin: 0 }}>Список рекламаций</h1>
             {/* Кнопка видна ТОЛЬКО менеджеру */}
              {(userStatus === 'manager' || userStatus === 'service' ) && (
                <button className="btn-create-main" onClick={handleCreate}>
                  <span>+</span> Зарегистрировать новую рекламацию
                </button>
              )}
        </div>

        {/* МОДАЛЬНОЕ ОКНО */}
        {isFormOpen && (
          <ComplaintForm
            key={selectedRecord?.id || 'new'}
            initialData={selectedRecord}
            onClose={() => setIsFormOpen(false)}
            onSave={fetchComplaints}
          />
        )}

        {/* ТАБЛИЦА: Лишний div удален, чтобы не удваивать margin-top */}
        <table className="machine-table">
          <thead>
            <tr>
              <th>Дата отказа</th>
              <th>Наработка, м/час</th>
              <th>
                Узел отказа <br />
                <select name="failure_node" value={filters.failure_node} onChange={handleFilterChange} className="header-filter">
                  <option value="">Все</option>
                  {failureNodes.map(node => <option key={node.id} value={node.id}>{node.name}</option>)}
                </select>
              </th>
              <th>Описание отказа</th>
              <th>
                Способ восстановления <br />
                <select name="recovery_method" value={filters.recovery_method} onChange={handleFilterChange} className="header-filter">
                  <option value="">Все</option>
                  {recoveryMethods.map(method => <option key={method.id} value={method.id}>{method.name}</option>)}
                </select>
              </th>
              <th>Запасные части</th>
              <th>Дата восстановления</th>
              <th>Простой</th>
              <th>Машина</th>
              <th>
                Сервисная компания <br />
                <select name="service_company" value={filters.service_company} onChange={handleFilterChange} className="header-filter">
                  <option value="">Все</option>
                  {serviceCompanies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
                </select>
              </th>
               {(userStatus === 'manager' || userStatus === 'service') && <th>Редактировать</th>}
            </tr>
          </thead>

          <tbody>
            {complaints.length > 0 ? (
              complaints.map(complaint => (
                <tr key={complaint.id} className="maintenance-row-clickable">
                  <td>{complaint.failure_date ? new Date(complaint.failure_date).toLocaleDateString() : '—'}</td>
                  <td>{complaint.operating_hours}</td>
                  <td className="reference-link" title="Подробнее об узле" onClick={(e) => { e.stopPropagation(); navigate(`/failure-nodes/${complaint.failure_node}`); }}>
                    {complaint.failure_node_name}
                  </td>
                  <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{complaint.failure_description}</td>
                  <td className="reference-link" title="Подробнее о способе" onClick={(e) => { e.stopPropagation(); navigate(`/recovery-methods/${complaint.recovery_method}`); }}>
                    {complaint.recovery_method_name}
                  </td>
                  <td>{complaint.spare_parts || '—'}</td>
                  <td>{complaint.recovery_date ? new Date(complaint.recovery_date).toLocaleDateString() : 'В работе'}</td>
                  <td>{complaint.downtime} дн.</td>
                  <td>{complaint.machine_id_str}</td>
                  <td className="reference-link" title="О компании" onClick={(e) => { e.stopPropagation(); navigate(`/service-companies/${complaint.service_company}`); }}>
                    {complaint.service_company_name}
                  </td>
                  {/* Кнопка редактирования */}
                 {(userStatus === 'manager' || userStatus === 'service') && (
                    <td style={{ textAlign: 'center' }}>
                      <button className="edit-icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(complaint); }}>
                        ✎
                      </button>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="11" style={{ textAlign: 'center', padding: '50px' }}>Нет данных по рекламациям</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );

};

export default ComplaintList;
