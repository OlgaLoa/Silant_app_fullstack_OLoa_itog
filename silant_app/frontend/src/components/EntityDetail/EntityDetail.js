import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axiosInstance';
import './EntityDetail.css';

const EntityDetail = ({ title, endpoint }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [info, setInfo] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        api.get(`${endpoint}/${id}/`)
            .then(res => {
                setInfo(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [id, endpoint]);

    if (loading) return <div className="loader">Загрузка...</div>;
    if (!info) return <div className="error">Данные не найдены</div>;

    return (
        <div className="detail-container">
            <button className="btn-back" onClick={() => navigate(-1)}>← Назад</button>

            <div className="info-card">
                <h1>{title}: {info.name}</h1>

                <table className="detail-table">
                    <tbody>
                        <tr>
                            <td className="detail-label">Наименование:</td>
                            <td className="detail-value"><strong>{info.name}</strong></td>
                        </tr>
                        <tr>
                            <td className="detail-label">Описание:</td>
                            <td className="detail-value">{info.description || "Описание не заполнено"}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default EntityDetail;
