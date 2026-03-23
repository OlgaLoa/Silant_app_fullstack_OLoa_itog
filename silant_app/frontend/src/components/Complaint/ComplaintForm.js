import React, { useState, useEffect } from 'react';
import api from '../../api/axiosInstance';
import './ComplaintForm.css';

const ComplaintForm = ({ initialData, onSave, onClose }) => {
    // 1. Состояние для всех полей формы
    const [formData, setFormData] = useState({
        complaint_id: '',
        failure_date: '',
        operating_hours: '',
        failure_node: '',  //(справочник)
        failure_description: '',
        recovery_method: '',  //(справочник)
        spare_parts: '',
        recovery_date: '',
        machine: '',  //(справочник)
        service_company: '',    // (справочник) Поле из модели (ForeignKey к ServiceCompany)
        ...initialData // Если редактируем, данные подставятся автоматически
    });

    // 2. Состояние для справочников
    const [dirs, setDirs] = useState({ failure_nodes: [], recovery_methods: [],  machines: [], service_companies: []});

    // 3. Загрузка справочников при открытии формы
    useEffect(() => {
        const fetchDirs = async () => {
            try {
                const [resFN, resRM, resM, resSC] = await Promise.all([
                    api.get('failure-nodes/'),
                    api.get('recovery-methods/'),
                    api.get('machines/'),
                    api.get('service-companies/')
                ]);
                setDirs({ failure_nodes: resFN.data, recovery_methods: resRM.data, machines: resM.data, service_companies: resSC.data });
            } catch (err) {
                console.error("Ошибка справочников", err);
            }
        };
        fetchDirs();
    }, []);

    // 4. Отправка данных (POST или PUT)
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (initialData?.id) {
                await api.put(`complaints/${initialData.id}/`, formData);
            } else {
                await api.post('complaints/', formData);
            }
            onSave(); // Обновить таблицу в родительском компоненте
            onClose(); // Закрыть модалку
        } catch (err) {
            alert("Ошибка сохранения. Проверьте корректность заполнения полей.");
        }
    };

    return (
    /* ОБЕРТКА: Затемнение на весь экран */
    <div className="modal-overlay" onClick={onClose}>

        {/* САМА ФОРМА */}
        <form className="silant-form"
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmit}>

            <h2 className="form-title">
                 Регистрация новой рекламации
            </h2>

            {/* ГРУППА: Выбор машины */}
            <div className="form-group">
                <label>Машина (Зав. №):</label>
                <select
                    value={formData.machine}
                    required
                    onChange={e => setFormData({...formData, machine: e.target.value})}
                >
                    <option value="">Выберите машину...</option>
                    {dirs.machines.map(m => (
                        <option key={m.id} value={m.id}>{m.machine_id}</option>
                    ))}
                </select>
            </div>

            {/* СЕТКА: Дата отказа и Наработка */}
            <div className="form-grid">
                <div className="form-group">
                    <label>Дата отказа:</label>
                    <input
                        type="date"
                        value={formData.failure_date}
                        required
                        onChange={e => setFormData({...formData, failure_date: e.target.value})}
                    />
                </div>
                <div className="form-group">
                    <label>Наработка, м/час:</label>
                    <input
                        type="number"
                        value={formData.operating_hours}
                        required
                        onChange={e => setFormData({...formData, operating_hours: e.target.value})}
                    />
                </div>
            </div>

            {/* ГРУППА: Узел отказа */}
            <div className="form-group">
                <label>Узел отказа:</label>
                <select
                    value={formData.failure_node}
                    required
                    onChange={e => setFormData({...formData, failure_node: e.target.value})}
                >
                    <option value="">Выберите узел отказа...</option>
                    {dirs.failure_nodes.map(fN => (
                        <option key={fN.id} value={fN.id}>{fN.name}</option>
                    ))}
                </select>
            </div>

            {/* ГРУППА: Описание отказа (лучше textarea для длинных текстов) */}
            <div className="form-group">
                <label>Описание отказа:</label>
                <textarea
                    placeholder="Введите описание отказа"
                    value={formData.failure_description}
                    required
                    rows="3"
                    onChange={e => setFormData({...formData, failure_description: e.target.value})}
                />
            </div>

            {/* ГРУППА: Способ восстановления */}
            <div className="form-group">
                <label>Способ восстановления:</label>
                <select
                    value={formData.recovery_method}
                    required
                    onChange={e => setFormData({...formData, recovery_method: e.target.value})}
                >
                    <option value="">Выберите способ восстановления...</option>
                    {dirs.recovery_methods.map(rM => (
                        <option key={rM.id} value={rM.id}>{rM.name}</option>
                    ))}
                </select>
            </div>

            {/* ГРУППА: Используемые запасные части */}
            <div className="form-group">
                <label>Используемые запасные части:</label>
                <input
                    type="text"
                    placeholder="Введите используемые запасные части"
                    value={formData.spare_parts}
                    onChange={e => setFormData({...formData, spare_parts: e.target.value})}
                />
            </div>

            {/* СЕТКА: Дата восстановления и Сервисная компания */}
            <div className="form-grid">
                <div className="form-group">
                    <label>Дата восстановления:</label>
                    <input
                        type="date"
                        value={formData.recovery_date}
                        required
                        onChange={e => setFormData({...formData, recovery_date: e.target.value})}
                    />
                </div>
                <div className="form-group">
                    <label>Сервисная компания:</label>
                    <select
                        value={formData.service_company}
                        required
                        onChange={e => setFormData({...formData, service_company: e.target.value})}
                    >
                        <option value="">Выберите организацию...</option>
                        {dirs.service_companies.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>
            </div>



            {/* КНОПКИ ДЕЙСТВИЯ */}
            <div className="form-actions">
                <button type="submit" className="btn-save">Сохранить данные</button>
                <button type="button" className="btn-cancel" onClick={onClose}>Отмена</button>
            </div>
        </form>
    </div>
  );
}

export default ComplaintForm;
