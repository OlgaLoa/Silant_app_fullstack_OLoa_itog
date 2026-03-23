// Конфигурация Store (configureStore)
//Это объединение всех слайсов в один объект. Именно его подключаем в index.js через <Provider>.
import { configureStore } from '@reduxjs/toolkit';
import machineReducer from './machineSlice';
import maintenanceReducer from './maintenanceSlice';
import complaintReducer from './complaintSlice';
import authReducer from './authSlice';

const store = configureStore({
  reducer: {
    machines: machineReducer, // Состояние машин будет лежать в state.machines
    maintenances: maintenanceReducer, // Состояние ТО будет лежать в state.maintenances
    complaints: complaintReducer,
    auth: authReducer,
  },
});

export default store;

//Вместо того чтобы хранить данные в локальном useState, вы будете:
//Вызывать Selector, чтобы взять список из Стора.
//Вызывать Dispatch, чтобы отправить туда данные после axios.get.
//Хотите пример кода, как переписать ваш MachineList на работу через Redux? Это поможет избежать дублирования запросов к бэкенду.