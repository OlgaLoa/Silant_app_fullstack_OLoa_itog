import React from "react";
import "./Header.css";
import { Link, useNavigate } from 'react-router-dom';
import logo from '../../images/logo.svg';

const Header = ({ isAuthenticated, onLogout }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    onLogout();
    navigate('/');
  };

  return (
    <header className="header">
      <div className="header-container">

        {/* ВЕРХНИЙ РЯД: ЛОГО - КОНТАКТЫ - КНОПКА */}
        <div className="header-top-row">
          <div className="logo-section">
            <Link to="/">
              <img src={logo} alt="Силант Лого" className="logo-img" />
            </Link>
          </div>

          <div className="contact-info">
            <span>+7-8352-20-12-09, telegram</span>
          </div>

          <div className="auth-section">
            {isAuthenticated ? (
              <div className="user-controls">
                <span className="user-status">Вы в системе</span>
                <button className="logout-btn" onClick={handleLogout}>Выйти</button>
              </div>
            ) : (
              <button className="login-btn" onClick={() => navigate('/login')}>Авторизация</button>
            )}
          </div>
        </div>

        {/* НИЖНИЙ РЯД: ТЕКСТ НА ВСЮ ШИРИНУ */}
        <div className="header-bottom-row">
          <h1 className="logo-text-title">Электронная сервисная книжка «Мой Силант»</h1>
        </div>

      </div>
    </header>
  );
};

export default Header;
