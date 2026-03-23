import React, { useState } from 'react';
import MachineList from '../Machine/MachineList';
import MachineSearch from '../Machine/MachineSearch';
import MaintenanceList from '../Maintenance/MaintenanceList';
import ComplaintList from '../Complaint/ComplaintList';
import AuthNotice from '../UserAuthorization/AuthNotice';
import './Navigation.css';

const Navigation = ({ isAuthenticated }) => {
  const [activeTab, setActiveTab] = useState('machines');

  return (
    <>
      {/* Поиск виден только анонимам */}
      {!isAuthenticated && <MachineSearch />}

      {/* Навигация только для авторизованных */}
      {isAuthenticated && (
        <div className="tabs-navigation">
          <button
            className={activeTab === 'machines' ? 'active' : ''}
            onClick={() => setActiveTab('machines')}
          >
            Машины
          </button>
          <button
            className={activeTab === 'maintenances' ? 'active' : ''}
            onClick={() => setActiveTab('maintenances')}
          >
            ТО
          </button>
          <button
            className={activeTab === 'complaints' ? 'active' : ''}
            onClick={() => setActiveTab('complaints')}
          >
            Рекламации
          </button>
        </div>
      )}

      <div className="table-wrapper">
        {isAuthenticated ? (
          <>
            {activeTab === 'machines' && <MachineList />}
            {activeTab === 'maintenances' && <MaintenanceList />}
            {activeTab === 'complaints' && <ComplaintList />}
          </>
        ) : (
          <AuthNotice />
        )}
      </div>
    </>
  );
};

export default Navigation;
