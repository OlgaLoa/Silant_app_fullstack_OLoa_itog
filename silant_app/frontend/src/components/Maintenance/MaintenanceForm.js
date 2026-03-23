import React, { useState, useEffect } from 'react';
import api from '../../api/axiosInstance';
import './MaintenanceForm.css';

const MaintenanceForm = ({ initialData, onSave, onClose }) => {
    // 1. Инициализация состояния
    const [formData, setFormData] = useState(initialData || {});

    // 2. ВАЖНО: Синхронизация формы с выбранной строкой
    useEffect(() => {
        if (initialData) {
            setFormData({
                ...initialData,
                // Обрезаем дату до YYYY-MM-DD, чтобы она отобразилась в календаре
                maintenance_date: initialData.maintenance_date?.split('T')[0] || '',
                order_date: initialData.order_date?.split('T')[0] || '',
                // Убеждаемся, что передаем ID для select-полей
                machine: initialData.machine?.id || initialData.machine,
                maintenance_type: initialData.maintenance_type?.id || initialData.maintenance_type,
                maintenance_company: initialData.maintenance_company?.id || initialData.maintenance_company,
                service_company: initialData.service_company?.id || initialData.service_company,
            });
        }
    }, [initialData]); // Сработает каждый раз, когда кликаете на новую строку

    const [dirs, setDirs] = useState({ types: [], machines: [], maintenance_companies: [], service_companies: [] });

    // Загрузка справочников (оставляем как есть)
    useEffect(() => {
        const fetchDirs = async () => {
            try {
                const [resT, resM, resMC, resSC] = await Promise.all([
                    api.get('maintenance-types/'),
                    api.get('machines/'),
                    api.get('maintenance-companies/'),
                    api.get('service-companies/')
                ]);
                setDirs({ types: resT.data, machines: resM.data, maintenance_companies: resMC.data, service_companies: resSC.data });
            } catch (err) { console.error("Ошибка справочников", err); }
        };
        fetchDirs();
    }, []);

    // 3. Динамический заголовок
    const title = initialData?.id ? "Редактирование ТО" : "Регистрация нового ТО";

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Берем ID из данных, которые мы загрузили в форму
            const recordId = formData.id || initialData?.id;

            if (recordId) {
                await api.put(`maintenances/${recordId}/`, formData);
            } else {
                await api.post('maintenances/', formData);
            }
            onSave();
            onClose();
        } catch (err) {
            alert("Ошибка. Проверьте права доступа.");
        }
    };
    return (
        <div className="modal-overlay" onClick={onClose}>
            <form className="silant-form" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
                <h2 className="form-title">{title}</h2>

                {/* Все ваши группы полей (Машина, Вид ТО и т.д.) остаются прежними */}
                {/* Убедитесь, что onChange везде использует ...formData */}
                <div className="form-group">
                    <label>Машина (Зав. №):</label>
                    <select
                        value={formData.machine || ''}
                        required
                        onChange={e => setFormData({...formData, machine: e.target.value})}
                    >
                        <option value="">Выберите машину...</option>
                        {dirs.machines.map(m => (
                            <option key={m.id} value={m.id}>{m.machine_id}</option>
                        ))}
                    </select>
                </div>

                {/* ГРУППА: Вид ТО (на всю ширину) */}
                <div className="form-group">
                    <label>Вид технического обслуживания:</label>
                    <select
                        value={formData.maintenance_type || ''}
                        required
                        onChange={e => setFormData({...formData, maintenance_type: e.target.value})}
                    >
                        <option value="">Выберите вид ТО...</option>
                        {dirs.types.map(t => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                    </select>
                </div>

                {/* СЕТКА: Дата и Наработка (в одну линию 50/50) */}
                <div className="form-grid">
                    <div className="form-group">
                        <label>Дата проведения ТО:</label>
                        <input
                            type="date"
                            value={formData.maintenance_date  || ''}
                            required
                            onChange={e => setFormData({...formData, maintenance_date: e.target.value})}
                        />
                    </div>
                    <div className="form-group">
                        <label>Наработка, м/час:</label>
                        <input
                            type="number"
                            value={formData.operating_hours  || ''}
                            required
                            onChange={e => setFormData({...formData, operating_hours: e.target.value})}
                        />
                    </div>
                </div>

                {/* СЕТКА: Номер и Дата заказ-наряда (в одну линию 50/50) */}
                <div className="form-grid">
                    <div className="form-group">
                        <label>№ заказ-наряда:</label>
                        <input
                            type="text"
                            placeholder="Введите номер"
                            value={formData.order_number || ''}
                            required
                            onChange={e => setFormData({...formData, order_number: e.target.value})}
                        />
                    </div>
                    <div className="form-group">
                        <label>Дата заказ-наряда:</label>
                        <input
                            type="date"
                            value={formData.order_date || ''}
                            required
                            onChange={e => setFormData({...formData, order_date: e.target.value})}
                        />
                    </div>
                </div>

                {/* ГРУППА: Компания по ТО (на всю ширину) */}
                <div className="form-group">
                    <label>Организация, проводившая ТО:</label>
                    <select
                        value={formData.maintenance_company || ''}
                        required
                        onChange={e => setFormData({...formData, maintenance_company: e.target.value})}
                    >
                        <option value="">Выберите организацию...</option>
                         {/* Здесь данные из справочника ServiceCompany */}
                        {dirs.maintenance_companies.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>

                {/* ГРУППА: Сервисная компания (на всю ширину) */}
                <div className="form-group">
                    <label>Сервисная компания :</label>
                    <select
                        value={formData.service_company || ''}
                        required
                        onChange={e => setFormData({...formData, service_company: e.target.value})}
                    >
                        <option value="">Выберите организацию...</option>
                         {/* Здесь данные из справочника ServiceCompany */}
                        {dirs.service_companies.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>

                {/* КНОПКИ ДЕЙСТВИЯ */}
                <div className="form-actions">
                    <button type="submit" className="btn-save">Сохранить данные</button>
                    <button type="button" className="btn-cancel" onClick={onClose}>Отмена</button>
                </div>
            </form>
        </div>
    );
};

export default MaintenanceForm;
