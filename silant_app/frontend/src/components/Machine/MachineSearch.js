import React, { useState } from 'react';
import api from '../../api/axiosInstance'; //axios называем api как в файле
import './MachineSearch.css';

const MachineSearch = () => {
  const [serialNumber, setSerialNumber] = useState('');
  const [machineData, setMachineData] = useState(null);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setMachineData(null);

    try {
      const response = await api.get(`machines/?serial_number=${serialNumber}`);
      if (response.data && response.data.length > 0) {
        setMachineData(response.data[0]); // Берем первую найденную машину
      } else {
        setError(`Данных о машине с заводским номером ${serialNumber} нет в системе.`);
      }
    } catch (err) {
      setError('Ошибка при выполнении поиска. Попробуйте позже.');
    }
  };

  return (
    <div className="table-container">
      <h2>Проверка комплектации машины</h2>

      <form onSubmit={handleSearch}>
        <input
          type="text"
          value={serialNumber}
          onChange={(e) => setSerialNumber(e.target.value)}
          placeholder="Введите заводской номер"
          required
        />
        <button type="submit">Поиск</button>
      </form>

      {error && <p className="error-msg" style={{ color: 'red' }}>{error}</p>}

      {machineData && (
        <table className="machine-table">
          <thead>
            <tr>
              <th>Зав. № машины</th>
              <th>Модель техники</th>
              <th>Модель двигателя</th>
              <th>Зав. № двигателя</th>
              <th>Модель трансмиссии</th>
              <th>Зав. № трансмиссии</th>
              <th>Модель ведущего моста</th>
              <th>Зав. № ведущего моста</th>
              <th>Модель управляемого моста</th>
              <th>Зав. № управляемого моста</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{machineData.machine_id}</td>
              <td>{machineData.machine_model_name || 'Не указана'}</td>
              <td>{machineData.engine_model_name || 'Не указана'}</td>
              <td>{machineData.engine_number || 'Не указан'}</td>
              <td>{machineData.transmission_model_name || 'Не указана'}</td>
              <td>{machineData.transmission_number || 'Не указан'}</td>
              <td>{machineData.drive_axle_model_name || 'Не указана'}</td>
              <td>{machineData.drive_axle_number || 'Не указан'}</td>
              <td>{machineData.steering_axle_model_name || 'Не указана'}</td>
              <td>{machineData.steering_axle_number || 'Не указан'}</td>
            </tr>
          </tbody>
        </table>

      )}
    </div>
  );
};

export default MachineSearch;
