import React from "react";
import { Link } from "react-router-dom";
import "./AuthNotice.css";

const AuthNotice = () => {
  return (
    <div className="auth-notice">
      <p className="auth-alert">
        Информация о техническом обслуживании и рекламациях доступна только авторизованным пользователям.
      </p>
      <Link to="/login" className="login-link-btn">
        Перейти к авторизации
      </Link>
    </div>
  );
};

export default AuthNotice;
