import React, { useState, useEffect } from 'react';
import api from '../../api/axiosInstance';
import './MachineForm.css';

const MachineForm = ({ initialData, onSave, onClose }) => {
    const userStatus = localStorage.getItem('user_status')?.toLowerCase();
    const isManager = userStatus === 'manager' || userStatus === 'is_staff';

    const [formData, setFormData] = useState({
        machine_id: '',
        machine_model: '',
        engine_model: '',
        engine_number: '',
        transmission_model: '',
        transmission_number: '',
        drive_axle_model: '',
        drive_axle_number: '',
        steering_axle_model: '',
        steering_axle_number: '',
        supply_contract: '',
        shipping_date: '',
        consignee: '',
        delivery_address: '',
        equipment_options: '',
        client: '',
        service_company: '',
    });

    const [dirs, setDirs] = useState({
        models: [], engines: [], transmissions: [],
        drive_axles: [], steering_axles: [], clients: [], services: []
    });

    // Синхронизация данных при редактировании
    useEffect(() => {
        if (initialData) {
            setFormData({
                ...initialData,
                shipping_date: initialData.shipping_date?.split('T')[0] || '',
                machine_model: initialData.machine_model?.id || initialData.machine_model,
                engine_model: initialData.engine_model?.id || initialData.engine_model,
                transmission_model: initialData.transmission_model?.id || initialData.transmission_model,
                drive_axle_model: initialData.drive_axle_model?.id || initialData.drive_axle_model,
                steering_axle_model: initialData.steering_axle_model?.id || initialData.steering_axle_model,
                client: initialData.client?.id || initialData.client,
                service_company: initialData.service_company?.id || initialData.service_company,
            });
        }
    }, [initialData]);

    // Загрузка всех справочников
    useEffect(() => {
        const fetchDirs = async () => {
            try {
                const [resM, resE, resT, resD, resS, resC, resSC] = await Promise.all([
                    api.get('machine-models/'), api.get('engine-models/'),
                    api.get('transmission-models/'), api.get('drive-axle-models/'),
                    api.get('steering-axle-models/'), api.get('clients/'),
                    api.get('service-companies/')
                ]);
                setDirs({
                    models: resM.data, engines: resE.data, transmissions: resT.data,
                    drive_axles: resD.data, steering_axles: resS.data,
                    clients: resC.data, services: resSC.data
                });
            } catch (err) { console.error("Ошибка справочников машин", err); }
        };
        fetchDirs();
    }, []);



    const handleSubmit = async (e) => {
        e.preventDefault();

        // 1. Проверка прав (Менеджер / Суперпользователь)
        if (!isManager) {
            alert("Доступ запрещен. Только менеджеры Силант могут изменять данные техники.");
            return;
        }

        // 2. Подготовка данных: Django REST Framework плохо принимает пустые строки "" в ForeignKey.
        // Превращаем их в null, чтобы база данных не выдавала ошибку "Incorrect type".
        const dataToSubmit = { ...formData };
        Object.keys(dataToSubmit).forEach(key => {
            if (dataToSubmit[key] === "") {
                dataToSubmit[key] = null;
            }
        });

        try {
            if (formData.id) {
                // РЕДАКТИРОВАНИЕ: Отправляем PUT запрос на конкретный ID
                await api.put(`machines/${formData.id}/`, dataToSubmit);
            } else {
                // СОЗДАНИЕ: Отправляем POST запрос без поля ID
                const { id, ...newMachineData } = dataToSubmit;
                await api.post('machines/', newMachineData);
            }

            // 3. Если запрос успешен
            onSave();  // Вызываем обновление таблицы в списке
            onClose(); // Закрываем модальное окно
            alert(formData.id ? "Данные машины успешно обновлены" : "Новая машина зарегистрирована");

        } catch (err) {
            // 4. Детальная обработка ошибок сервера (400 Bad Request)
            console.error("Ошибка API:", err.response?.data);

            const serverErrors = err.response?.data;
            if (serverErrors) {
                // Собираем все ошибки полей в одно читаемое сообщение
                const errorMessages = Object.entries(serverErrors)
                    .map(([field, message]) => `${field}: ${message}`)
                    .join("\n");
                alert("Ошибка валидации данных:\n" + errorMessages);
            } else {
                alert("Произошла ошибка при связи с сервером. Проверьте интернет-соединение.");
            }
        }
    };
    return (
        <div className="modal-overlay" onClick={onClose}>
            <form className="silant-form machine-large-form" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} noValidate >
                <h2 className="form-title">
                    {formData.id ? `Редактирование: ${formData.machine_id}` : "Регистрация новой техники"}
                </h2>

                <div className="form-scrollable-area">
                    {/* 1. Зав. № машины */}
                    <div className="form-group">
                        <label>1. Зав. № машины:</label>
                        <input type="text" value={formData.machine_id} required onChange={e => setFormData({...formData, machine_id: e.target.value})} disabled={!!formData.id} />
                    </div>

                    {/* 2. Модель техники */}
                    <div className="form-group">
                        <label>2. Модель техники:</label>
                        <select value={formData.machine_model} required onChange={e => setFormData({...formData, machine_model: e.target.value})}>
                            <option value="">Выберите модель...</option>
                            {dirs.models.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>

                    {/* 3. Модель двигателя */}
                    <div className="form-group">
                        <label>3. Модель двигателя:</label>
                        <select value={formData.engine_model} required onChange={e => setFormData({...formData, engine_model: e.target.value})}>
                            <option value="">Выберите двигатель...</option>
                            {dirs.engines.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>

                    {/* 4. Зав. № двигателя */}
                    <div className="form-group">
                        <label>4. Зав. № двигателя:</label>
                        <input type="text" value={formData.engine_number} required onChange={e => setFormData({...formData, engine_number: e.target.value})} />
                    </div>

                    {/* 5. Модель трансмиссии */}
                    <div className="form-group">
                        <label>5. Модель трансмиссии:</label>
                        <select value={formData.transmission_model} required onChange={e => setFormData({...formData, transmission_model: e.target.value})}>
                            <option value="">Выберите трансмиссию...</option>
                            {dirs.transmissions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>

                    {/* 6. Зав. № трансмиссии */}
                    <div className="form-group">
                        <label>6. Зав. № трансмиссии:</label>
                        <input type="text" value={formData.transmission_number} required onChange={e => setFormData({...formData, transmission_number: e.target.value})} />
                    </div>

                    {/* 7. Модель ведущего моста */}
                    <div className="form-group">
                        <label>7. Модель ведущего моста:</label>
                        <select value={formData.drive_axle_model} required onChange={e => setFormData({...formData, drive_axle_model: e.target.value})}>
                            <option value="">Выберите ведущий мост...</option>
                            {dirs.drive_axles.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>

                    {/* 8. Зав. № ведущего моста */}
                    <div className="form-group">
                        <label>8. Зав. № ведущего моста:</label>
                        <input type="text" value={formData.drive_axle_number} required onChange={e => setFormData({...formData, drive_axle_number: e.target.value})} />
                    </div>

                    {/* 9. Модель управляемого моста */}
                    <div className="form-group">
                        <label>9. Модель управляемого моста:</label>
                        <select value={formData.steering_axle_model} required onChange={e => setFormData({...formData, steering_axle_model: e.target.value})}>
                            <option value="">Выберите управляемый мост...</option>
                            {dirs.steering_axles.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>

                    {/* 10. Зав. № управляемого моста */}
                    <div className="form-group">
                        <label>10. Зав. № управляемого моста:</label>
                        <input type="text" value={formData.steering_axle_number} required onChange={e => setFormData({...formData, steering_axle_number: e.target.value})} />
                    </div>

                    {/* 11. Договор поставки №, дата */}
                    <div className="form-group">
                        <label>11. Договор поставки №, дата:</label>
                        <input type="text" value={formData.supply_contract} required onChange={e => setFormData({...formData, supply_contract: e.target.value})} />
                    </div>

                    {/* 12. Дата отгрузки с завода */}
                    <div className="form-group">
                        <label>12. Дата отгрузки с завода:</label>
                        <input type="date" value={formData.shipping_date} required onChange={e => setFormData({...formData, shipping_date: e.target.value})} />
                    </div>

                    {/* 13. Грузополучатель (конечный потребитель) */}
                    <div className="form-group">
                        <label>13. Грузополучатель (конечный потребитель):</label>
                        <input type="text" value={formData.consignee} required onChange={e => setFormData({...formData, consignee: e.target.value})} />
                    </div>

                    {/* 14. Адрес поставки (эксплуатации) */}
                    <div className="form-group">
                        <label>14. Адрес поставки (эксплуатации):</label>
                        <input type="text" value={formData.delivery_address} required onChange={e => setFormData({...formData, delivery_address: e.target.value})} />
                    </div>

                    {/* 15. Комплектация (доп. опции) */}
                    <div className="form-group">
                        <label>15. Комплектация (доп. опции):</label>
                        <textarea rows="2" value={formData.equipment_options} onChange={e => setFormData({...formData, equipment_options: e.target.value})} />
                    </div>

                    {/* 16. Клиент */}
                    <div className="form-group">
                        <label>16. Клиент:</label>
                        <select value={formData.client} required onChange={e => setFormData({...formData, client: e.target.value})}>
                            <option value="">Выберите клиента...</option>
                            {dirs.clients.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>

                    {/* 17. Сервисная компания */}
                    <div className="form-group">
                        <label>17. Сервисная компания:</label>
                        <select value={formData.service_company} required onChange={e => setFormData({...formData, service_company: e.target.value})}>
                            <option value="">Выберите сервисную компанию...</option>
                            {dirs.services.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>
                </div>

                <div className="form-actions">
                    {isManager && <button type="submit" className="btn-save">Сохранить</button>}
                    <button type="button" className="btn-cancel" onClick={onClose}>Закрыть</button>
                </div>
            </form>
        </div>
    );


};
export default MachineForm;

