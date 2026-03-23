import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import './App.css';
import MachineList from './Machine/MachineList';
import MachineSearch from './Machine/MachineSearch';
import MaintenanceList from './Maintenance/MaintenanceList';
import ComplaintList from './Complaint/ComplaintList';
import Header from './Header/Header';
import Footer from './Footer/Footer';
import Login from './UserAuthorization/Login';
import AuthNotice from './UserAuthorization/AuthNotice';
import Navigation from './Navigation/Navigation';
//import MaintenanceTypeDetail from './Maintenance/MaintenanceTypeDetail';
//import ComplaintTypeDetail from './Complaint/ComplaintTypeDetail';
//import MaintenanceCompanyDetail from './Maintenance/MaintenanceCompanyDetail';
import ServiceCompanyDetail from './Maintenance/ServiceCompanyDetail';
//import FailureNodeDetail from './Complaint/FailureNodeDetail';
//import RecoveryMethodDetail from './Complaint/RecoveryMethodDetail';
////import MachineModelDetail from './Machine/MachineModelDetail';
////import EngineModelDetail from './Machine/EngineModelDetail';
////import TransmissionModelDetail from './Machine/TransmissionModelDetail';
////import DriveAxleModelDetail from './Machine/DriveAxleModelDetail';
////import SteeringAxleModelDetail from './Machine/SteeringAxleModelDetail';
import EntityDetail from './EntityDetail/EntityDetail'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
  }, []);

  const handleLogin = () => setIsAuthenticated(true);
  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
  };

  return (
    <Router>
      <Header isAuthenticated={isAuthenticated} onLogout={handleLogout} />
      <main className="content">
        <Routes>
          {/* Вся сложная логика теперь внутри Navigation */}
          <Route path="/" element={<Navigation isAuthenticated={isAuthenticated} />} />
            {/* Справочники Машин */}
            <Route path="/machine-models/:id" element={<EntityDetail title="Модель техники" endpoint="machine-models" />} />
            <Route path="/engine-models/:id" element={<EntityDetail title="Модель двигателя" endpoint="engine-models" />} />
            <Route path="/transmission-models/:id" element={<EntityDetail title="Модель трансмиссии" endpoint="transmission-models" />} />
            <Route path="/drive-axle-models/:id" element={<EntityDetail title="Модель ведущего моста" endpoint="drive-axle-models" />} />
            <Route path="/steering-axle-models/:id" element={<EntityDetail title="Модель управляемого моста" endpoint="steering-axle-models" />} />

            {/* Справочники ТО и Рекламаций */}
            <Route path="/maintenance-types/:id" element={<EntityDetail title="Вид обслуживания" endpoint="maintenance-types" />} />
            <Route path="/failure-nodes/:id" element={<EntityDetail title="Узел отказа" endpoint="failure-nodes" />} />
            <Route path="/recovery-methods/:id" element={<EntityDetail title="Способ восстановления" endpoint="recovery-methods" />} />

                   {/* --- Общие справочники --- */}
            <Route path="/service-companies/:id" element={<ServiceCompanyDetail />} />
            <Route path="/maintenance-companies/:id" element={<EntityDetail title="Организация, проводившая ТО" endpoint="maintenance-companies"/>} />

          <Route path="/login" element={
            isAuthenticated ? <Navigate to="/" /> : <Login onLogin={handleLogin} />
          } />

           <Route path="*" element={<Navigate to="/" />} />


        </Routes>
      </main>
      <Footer />
    </Router>
  );
}


export default App;
