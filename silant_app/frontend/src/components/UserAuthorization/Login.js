import React, { useState } from 'react';
import axios from 'axios'; // Здесь можно обычный axios, т.к. токена еще нет
import "./Login.css";

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

     const handleLogin = async (e) => {
        e.preventDefault();
        console.log("Пытаюсь войти с:", username);
        try {
            // Указываем правильный порт и путь к токену
            const response = await axios.post('http://127.0.0.1:8000/api-token-auth/', {
                username,
                password
            });

            const token = response.data.token;
            const status = response.data.user_status; //'manager' ИЛИ 'service'

            localStorage.setItem('token', token);
            localStorage.setItem('user_status', status);

            // Перенаправляем (убедитесь, что в App.js есть путь /machines)
            window.location.href = '/machines';

        } catch (err) {
            setError('Неверный логин или пароль');
            console.error("Ошибка при входе:", err.response?.data || err.message);
        }
    };

    return (
        <form onSubmit={handleLogin}>
            <h2>Вход в систему</h2>
            {error && <p style={{color: 'red'}}>{error}</p>}
            <input
                type="text"
                placeholder="Логин"
                onChange={(e) => setUsername(e.target.value)}
            />
            <input
                type="password"
                placeholder="Пароль"
                onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit">Войти</button>
        </form>
    );
};

export default Login;
