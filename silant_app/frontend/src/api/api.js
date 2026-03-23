import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1', // Базовый адрес вашего Django
  headers: {
    'Content-Type': 'application/json',
  },
});

// Здесь можно добавить "перехватчик", который будет вставлять токен из localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

export default api;
Используйте код с осторожностью.

Как это меняет ваш Redux Slice?
Теперь в файле dataSlice.js вам не нужно импортировать стандартный axios. Вы импортируете свой настроенный api:
Было:
javascript
const response = await axios.get('http://127.0.0.1');
Используйте код с осторожностью.

Стало:
javascript
import api from '../api/axiosInstance';

export const fetchMachines = createAsyncThunk('machines/fetchAll', async () => {
    // Просто указываем эндпоинт, baseURL подставится сам
    const response = await api.get('/machines/');
    return response.data;
});
Используйте код с осторожностью.

Почему это полезно для вашего проекта «Силант»?
В дипломном задании часто требуется авторизация. Когда вы перейдете к защищенным данным (например, просмотр рекламаций конкретного сервисного центра), Django потребует Token.
Если у вас есть папка api/, вам не придется лезть в каждый запрос и вручную добавлять Authorization: Token .... Настроенный Interceptor (перехватчик) будет делать это автоматически для каждого вызова.
Хотите, я покажу, как настроить такой перехватчик, чтобы он сам прикреплял токен пользователя, если тот залогинен?



да
Это сделает вашу систему авторизации «автоматической»: один раз настроили — и забыли. Весь обмен данными между React и Django будет защищен без лишнего кода в каждом компоненте.
1. Настройка перехватчика (Interceptor)
Обновите ваш файл src/api/axiosInstance.js. Логика проста: перед каждым запросом Axios «заглядывает» в локальное хранилище браузера, и если там есть ключ, добавляет его в заголовки.
javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1',
});

// Добавляем перехватчик запросов
api.interceptors.request.use(
  (config) => {
    // Пытаемся достать токен из localStorage
    const token = localStorage.getItem('token');

    if (token) {
      // Формат "Token <хеш>" — стандартный для Django Rest Framework Authtoken
      // Если используете JWT, замените слово Token на Bearer
      config.headers.Authorization = `Token ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Можно также добавить перехватчик ответов (чтобы разлогинивать при 401 ошибке)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Если сервер ответил "Не авторизован", чистим мусор
      localStorage.removeItem('token');
      // Здесь можно сделать window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
Используйте код с осторожностью.

2. Как теперь делать защищенные запросы в Redux?
Теперь ваши AsyncThunk вообще не заботятся о безопасности — она работает «под капотом».
javascript
import api from '../api/axiosInstance';

// Этот запрос автоматически отправит токен в Django
export const fetchPrivateData = createAsyncThunk('data/fetchPrivate', async () => {
    const response = await api.get('/complaints/'); // Django проверит токен и вернет список
    return response.data;
});
Используйте код с осторожностью.

3. Как сохранить токен при логине?
Когда пользователь вводит логин/пароль и получает ответ от Django, вам нужно просто положить токен в хранилище:
javascript
// Внутри функции логина или в authSlice
const handleLogin = async (credentials) => {
    const response = await api.post('/login/', credentials);
    const { token } = response.data;

    // Сохраняем, чтобы Interceptor его увидел
    localStorage.setItem('token', token);
};
Используйте код с осторожностью.

Почему это правильно:
Безопасность: Токен хранится централизованно.
Удобство: Вы пишете api.get('/endpoint/') и не думаете, авторизован пользователь или нет — если токен есть, он прикрепится.
DRY (Don't Repeat Yourself): Вы не дублируете код заголовков в десяти разных местах.
Вы уже настроили в Django получение токена (например, через authtoken) или вам подсказать, как это сделать на стороне бэкенда?