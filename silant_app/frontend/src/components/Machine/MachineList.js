import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux'; // Хуки для Redux
import { setMachines } from '../../store/machineSlice';   // Наш экшен
import api from '../../api/axiosInstance'; //axios называем api как в файле
import './MachineList.css';
import MachineForm from './MachineForm.js';

const MachineList = () => {
 // 1. ПОЛУЧАЕМ данные из Redux Store (вместо useState)
  const machines = useSelector((state) => state.machines.list);
  const userStatus = localStorage.getItem('user_status')?.toLowerCase();
  const dispatch = useDispatch();

  // Состояния для справочников для фильтрации
  const [machineModels, setMachineModels] = useState([]);
  const [engineModels, setEngineModelModels] = useState([]);
  const [transmissionModels, setTransmissionModelModels] = useState([]);
  const [driveAxleModels, setDriveAxleModels] = useState([]);
  const [steeringAxleModels, setSteeringAxleModels] = useState([]);



  // Для реализации фильтрации в проекте «Силант» на React + Redux, нам нужно добавить состояние фильтров и отправлять его на бэкенд при каждом изменении.
  const [filters, setFilters] = useState({
                                           machine_model: '',
                                           engine_model: '',
                                           transmission_model: '',
                                           drive_axle_model: '',
                                           steering_axle_model: '', });

    //для кликабельности строк
    const navigate = useNavigate();

    // Состояние видимости модального окна (открыто/закрыто)
    const [isFormOpen, setIsFormOpen] = useState(false);
    // Состояние для хранения данных конкретной записи, которую мы выбрали для правки
    // Если тут null — значит форма будет пустой (для создания новой записи)
    const [selectedRecord, setSelectedRecord] = useState(null);

    // Функция-обработчик для РЕДАКТИРОВАНИЯ существующей записи
    const handleEdit = (record) => {
        setSelectedRecord(record); // Записываем объект выбранной строки ТО в стейт
        setIsFormOpen(true);       // "Включаем" отображение формы на экране
    };
    // Функция-обработчик для СОЗДАНИЯ новой записи
    const handleCreate = () => {
        setSelectedRecord(null);   // Очищаем стейт, чтобы в форме не было старых данных
        setIsFormOpen(true);       // Открываем пустую форму
    };



  // 1. Загрузка справочников при старте
  useEffect(() => {
    const fetchDirectories = async () => {
      try {
        const [responseMachineModels,responseEngineModels,responseTransmissionModels,responseDriveAxleModels,responseSteeringAxleModels] = await Promise.all([
        //браузер отправляет все запросы одновременно и Код «замирает» (await) до тех пор, пока оба запроса не завершатся (или один из них не упадет).
          api.get('machine-models/'),
          api.get('engine-models/'),
          api.get('transmission-models/'),
          api.get('drive-axle-models/'),
          api.get('steering-axle-models/')
        ]);
        setMachineModels(responseMachineModels.data);
        setEngineModelModels(responseEngineModels.data);
        setTransmissionModelModels(responseTransmissionModels.data);
        setDriveAxleModels(responseDriveAxleModels.data);
        setSteeringAxleModels(responseSteeringAxleModels.data);
      } catch (e) { console.error("Ошибка справочников", e); }
    };
    fetchDirectories();
  }, []); //код внутри выполнится только один раз — сразу после того, как компонент «отрисовался»

  // Внутренняя асинхронная функция для работы с API
    const fetchMachines = async () => {
      try {
       // Создаем стандартный объект браузера для формирования строки параметров (все, что после ?), сюда будут добавляться параметры вводимые пользователем
        const params = new URLSearchParams(); //инструмент для сборки строки запроса
        // Проверяем: если в стейте фильтров выбрано "Тип ТО", добавляем его в запрос
        if (filters.machine_model) params.append('machine_model', filters.machine_model); //params.append('key', 'value') - связывают React (фронтенд) и Django (бэкенд).
        //'maintenance_type' - имя параметра, которое ожидает сервер Django:?maintenance_type=...Django по этому имени понимает, по какому столбцу в базе данных нужно фильтровать.
        // filters.maintenance_type (Значение из переменной) - текущее состояние (state) в React.Это то, что выбрал пользователь прямо сейчас в выпадающем списке (Select) или ввел в поле поиска.
        // Если введен "Заводской номер машины", добавляем его (имя ключа совпадает с фильтром в Django)// Используем machine_id (согласно настройке в Django filters.py)
        if (filters.engine_model) params.append('engine_model', filters.engine_model);
        if (filters.transmission_model) params.append('transmission_model', filters.transmission_model);
        if (filters.drive_axle_model) params.append('drive_axle_model', filters.drive_axle_model);
        if (filters.steering_axle_model) params.append('steering_axle_model', filters.steering_axle_model);
        //финальная склейка
        const response = await api.get(`machines/?${params.toString()}`);//объект склеивает все добавленные данные через символ &. maintenance_type=2&machine_id=123

        dispatch(setMachines(response.data));
      } catch (error) {
        console.error("Ошибка при загрузке машин:", error);
      }
    };


   // 2. Основной эффект загрузки данных с фильтрами (динамическую фильтрацию данных: как только пользователь что-то выбирает в интерфейсе, список Машин обновляется автоматически.)
  useEffect(() => {
    // Запускаем созданную функцию
    fetchMachines();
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
     <div className="table-header-actions">
     <h1 style={{ color: '#163E6C', margin: 0 }}>Список техники</h1>
           {/* Кнопка видна ТОЛЬКО менеджеру */}
          {(userStatus === 'manager' ) && (
            <button className="btn-create-main" onClick={handleCreate}>
              <span>+</span> Зарегистрировать новую машину
            </button>
          )}
       </div>

       {/* Модальное окно (форма) покажется, если isFormOpen === true */}
        {isFormOpen && (
            <MachineForm
                key={selectedRecord?.id || 'new'} // Гарантирует сброс данных формы под новую запись
                initialData={selectedRecord}
                onClose={() => setIsFormOpen(false)}
                onSave={fetchMachines} // Перезагрузит таблицу после сохранения
            />
        )}
      <table className="machine-table">
        <thead>
          <tr>
            <th>Дата отгрузки</th>
            <th>Зав. № машины</th>

            {/* Модель техники */}
            <th>
              Модель техники <br />
              <select
                name="machine_model"
                value={filters.machine_model}
                onChange={handleFilterChange}
                className="header-filter"
              >
                <option value="">Все</option>
                {machineModels.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </th>

            {/* Модель двигателя */}
            <th>
              Модель двигателя <br />
              <select
                name="engine_model"
                value={filters.engine_model}
                onChange={handleFilterChange}
                className="header-filter"
              >
                <option value="">Все</option>
                {engineModels.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </th>

            <th>Зав. № двигателя</th>

            {/* Модель трансмиссии */}
            <th>
              Модель трансмиссии <br />
              <select
                name="transmission_model"
                value={filters.transmission_model}
                onChange={handleFilterChange}
                className="header-filter"
              >
                <option value="">Все</option>
                {transmissionModels.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </th>

            <th>Зав. № трансмиссии</th>

            {/* Модель ведущего моста */}
            <th>
              Модель ведущего моста <br />
              <select
                name="drive_axle_model"
                value={filters.drive_axle_model}
                onChange={handleFilterChange}
                className="header-filter"
              >
                <option value="">Все</option>
                {driveAxleModels.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </th>

            <th>Зав. № ведущего моста</th>

            {/* Модель управляемого моста */}
            <th>
              Модель управляемого моста <br />
              <select
                name="steering_axle_model"
                value={filters.steering_axle_model}
                onChange={handleFilterChange}
                className="header-filter"
              >
                <option value="">Все</option>
                {steeringAxleModels.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </th>

            <th>Зав. № управляемого моста</th>
            {(userStatus === 'manager') && <th>Редактировать</th>}
          </tr>
        </thead>

        <tbody>
              {machines.map(machine => (
                <tr
                  key={machine.id}
                  className="machine-row-clickable"
                  onClick={() => handleEdit(machine)} // Клик по строке открывает редактирование
                >
                  <td>{new Date(machine.shipping_date).toLocaleDateString()}</td>
                  <td>{machine.machine_id}</td>

                  {/* 1. Модель техники */}
                  <td
                    className="reference-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/machine-models/${machine.machine_model}`);
                    }}
                    title="Подробнее о модели техники"
                  >
                    {machine.machine_model_name}
                  </td>

                  {/* 2. Модель двигателя */}
                  <td
                    className="reference-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/engine-models/${machine.engine_model}`);
                    }}
                    title="Подробнее о двигателе"
                  >
                    {machine.engine_model_name}
                  </td>

                  <td>{machine.engine_number}</td>

                  {/* 3. Модель трансмиссии */}
                  <td
                    className="reference-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/transmission-models/${machine.transmission_model}`);
                    }}
                    title="Подробнее о трансмиссии"
                  >
                    {machine.transmission_model_name}
                  </td>

                  <td>{machine.transmission_number}</td>

                  {/* 4. Модель ведущего моста */}
                  <td
                    className="reference-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/drive-axle-models/${machine.drive_axle_model}`);
                    }}
                    title="Подробнее о ведущем мосте"
                  >
                    {machine.drive_axle_model_name}
                  </td>

                  <td>{machine.drive_axle_number}</td>

                  {/* 5. Модель управляемого моста */}
                  <td
                    className="reference-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/steering-axle-models/${machine.steering_axle_model}`);
                    }}
                    title="Подробнее об управляемом мосте"
                  >
                    {machine.steering_axle_model_name}
                  </td>

                  <td>{machine.steering_axle_number}</td>

                  {/* Кнопка редактирования */}
                 {(userStatus === 'manager') && (
                    <td style={{ textAlign: 'center' }}>
                      <button className="edit-icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(machine); }}>
                        ✎
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
      </table>
  </div>
  );
};

export default MachineList;
