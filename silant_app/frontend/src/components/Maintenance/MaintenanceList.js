import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux'; // Хуки для Redux
import { setMaintenance } from '../../store/maintenanceSlice';   // Наш экшен
import api from '../../api/axiosInstance';
import '../Machine/MachineList.css';
import MaintenanceForm from './MaintenanceForm';

const MaintenanceList = () => {
 // ПОЛУЧАЕМ данные из Redux Store (вместо useState)
  const maintenances = useSelector((state) => state.maintenances.list);
  const dispatch = useDispatch();

  // Состояния для справочников для фильтрации
  const [maintenanceTypes, setMaintenanceTypes] = useState([]);
  const [serviceCompanies, setServiceCompanies] = useState([]);

  // Для реализации фильтрации в проекте «Силант» на React + Redux, нам нужно добавить состояние фильтров и отправлять его на бэкенд при каждом изменении.
  const [filters, setFilters] = useState({
                                            maintenance_type: '',  // Вид ТО (ID из справочника)
                                            machine_id: '',        // Зав. номер (Строка)
                                            service_company: '',});  // Сервисная компания (ID)
  //для кликабельности строк
  const navigate = useNavigate();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedMaintenance, setSelectedMaintenance] = useState(null);

    // Функция для открытия пустой формы (создание)
   const handleCreate = () => {
        setSelectedMaintenance(null);
        setIsFormOpen(true);
    };

    // Функция для открытия формы с данными (редактирование)
    // 1. Функция при клике на строку
    const handleEdit = (maintenance) => {
        setSelectedMaintenance(maintenance); // Сохраняем объект всей строки
        setIsFormOpen(true); // Показываем форму
    };

     // 1. Сначала объявляем функцию запроса данных (на уровне компонента)
    //чтобы onSave={fetchMaintenances} сработал, функция fetchMaintenances должна быть объявлена вне useEffect
    const fetchMaintenances = async () => {
          try {
           // Создаем стандартный объект браузера для формирования строки параметров (все, что после ?), сюда будут добавляться параметры вводимые пользователем
            const params = new URLSearchParams(); //инструмент для сборки строки запроса
            // Проверяем: если в стейте фильтров выбрано "Тип ТО", добавляем его в запрос
            if (filters.maintenance_type) params.append('maintenance_type', filters.maintenance_type); //params.append('key', 'value') - связывают React (фронтенд) и Django (бэкенд).
            //'maintenance_type' - имя параметра, которое ожидает сервер Django:?maintenance_type=...Django по этому имени понимает, по какому столбцу в базе данных нужно фильтровать.
            // filters.maintenance_type (Значение из переменной) - текущее состояние (state) в React.Это то, что выбрал пользователь прямо сейчас в выпадающем списке (Select) или ввел в поле поиска.
            // Если введен "Заводской номер машины", добавляем его (имя ключа совпадает с фильтром в Django)// Используем machine_id (согласно настройке в Django filters.py)
            if (filters.machine_id) params.append('machine_id', filters.machine_id);
             // Если выбрана "Сервисная компания", добавляем её ID в параметры
            if (filters.service_company) params.append('service_company', filters.service_company);
            //финальная склейка
            const response = await api.get(`maintenances/?${params.toString()}`);//объект склеивает все добавленные данные через символ &. Если пользователь выбрал тип ТО №2 и ввел номер машины "123", объект создаст строку: maintenance_type=2&machine_id=123

            dispatch(setMaintenance(response.data));
          } catch (error) {
            console.error("Ошибка при загрузке ТО:", error);
          }
     } // ЗДЕСЬ функция заканчивается

  // 2. Загрузка справочников при старте
  useEffect(() => {
    const fetchDirectories = async () => {
      try {
        const [responseMaintenanceTypes,responseServiceCompanies] = await Promise.all([ //браузер отправляет оба запроса одновременно и Код «замирает» (await) до тех пор, пока оба запроса не завершатся (или один из них не упадет).
          api.get('maintenance-types/'),
          api.get('service-companies/')
        ]);
        setMaintenanceTypes(responseMaintenanceTypes.data);
        setServiceCompanies(responseServiceCompanies.data);
      } catch (e) { console.error("Ошибка справочников", e); }
    };
    fetchDirectories();
  }, []); //код внутри выполнится только один раз — сразу после того, как компонент «отрисовался»

   // 3. Основной эффект загрузки данных с фильтрами (динамическую фильтрацию данных: как только пользователь что-то выбирает в интерфейсе, список ТО (Maintenances) обновляется автоматически.)
  useEffect(() => {
  // Внутренняя асинхронная функция для работы с API
    // Запускаем созданную функцию
        fetchMaintenances();
      }, [filters, dispatch]); // Массив зависимостей: запрос будет улетать заново каждый раз, когда меняются фильтры


// 4. Обработчик полей ввода Универсальный обработчик для всех полей ввода (input, select)
  const handleFilterChange = (e) => {
  // Извлекаем имя поля (например, 'machine_id') и его текущее значение из события
        const { name, value } = e.target;
    // Обновляем состояние фильтров: копируем старые данные (...) и заменяем только изменившееся поле
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    return (
      <div className="table-container">
        <div className="table-header-actions">
          <h1 style={{ color: '#163E6C', margin: 0 }}>Список ТО</h1>
          <button className="btn-create-main" onClick={handleCreate}>
            <span style={{ fontSize: '1.2rem' }}>+</span> Зарегистрировать новое ТО
          </button>
        </div>

        {isFormOpen && (
          <MaintenanceForm
            key={selectedMaintenance?.id || 'new'}
            initialData={selectedMaintenance}
            onSave={fetchMaintenances}
            onClose={() => setIsFormOpen(false)}
          />
        )}

        <table className="machine-table">
          <thead>
            <tr>
              <th>
                Вид ТО <br />
                <select
                  name="maintenance_type"
                  value={filters.maintenance_type}
                  onChange={handleFilterChange}
                  className="header-filter"
                >
                  <option value="">Все</option>
                  {maintenanceTypes.map(type => (
                    <option key={type.id} value={type.id}>{type.name}</option>
                  ))}
                </select>
              </th>
              <th>Дата проведения</th>
              <th>Наработка, м/час</th>
              <th>№ заказ-наряда</th>
              <th>Дата заказ-наряда</th>
              <th>Организация по ТО</th>

              {/* ИСПРАВЛЕНО: Добавлен заголовок для номера машины, чтобы сетка совпала */}
              <th>
                Машина <br />
                <input
                  className="header-filter"
                  type="text"
                  name="machine_id"
                  placeholder="Зав. номер"
                  value={filters.machine_id}
                  onChange={handleFilterChange}
                />
              </th>

              <th>
                Сервисная компания <br />
                <select
                  name="service_company"
                  value={filters.service_company}
                  onChange={handleFilterChange}
                  className="header-filter"
                >
                  <option value="">Все</option>
                  {serviceCompanies.map(company => (
                    <option key={company.id} value={company.id}>{company.name}</option>
                  ))}
                </select>
              </th>
              <th>Редактировать</th>
            </tr>
          </thead>

          <tbody>
            {maintenances.length > 0 ? (
             maintenances.map((m) => (
              <tr key={m.id} className="maintenance-row-clickable">
                <td
                  className="clickable-link reference-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/maintenance-types/${m.maintenance_type}`);
                  }}
                  title="Подробнее о регламенте"
                >
                  {m.maintenance_type_name}
                </td>
                <td>{m.maintenance_date ? new Date(m.maintenance_date).toLocaleDateString() : '—'}</td>
                <td>{m.operating_hours}</td>
                <td>{m.order_number}</td>
                <td>{m.order_date ? new Date(m.order_date).toLocaleDateString() : '—'}</td>
                <td
                  className="reference-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/maintenance-companies/${m.maintenance_company_id}`);
                  }}
                >
                  {m.maintenance_company_name}
                </td>

                {/* Ячейка с номером машины теперь стоит под своим заголовком */}
                <td>{m.machine_id_str}</td>

                <td
                  className="reference-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/service-companies/${m.service_company_id}`);
                  }}
                >
                  {m.service_company_name}
                </td>
                <td style={{ textAlign: 'center' }}>
                  <button
                    className="edit-icon-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(m);
                    }}
                    title="Редактировать"
                  >
                    ✎
                  </button>
                </td>
              </tr>
            ))
             ) : (
              <tr>
                <td colSpan="11" style={{ textAlign: 'center', padding: '50px' }}>Нет данных по ТО</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );

};

export default MaintenanceList;
