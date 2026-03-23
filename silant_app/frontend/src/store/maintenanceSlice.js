//Слайс для ТО
import { createSlice } from '@reduxjs/toolkit';

const maintenanceSlice = createSlice({
  name: 'maintenances',
  // Начальное состояние (то, что будет в хранилище ДО того, как придут данные из Django)
  initialState: {
    list: [],      // Здесь будем хранить массив объектов (машин)
    loading: false // Флаг: идет ли сейчас загрузка (удобно для показа спиннера)
  },
  //Редьюсеры (Reducers) — функции, которые описывают, КАК менять данные
  reducers: {
  // Добавляем имя редьюсера:
    setMaintenance: (state, action) => {
        state.list = action.payload.sort((a, b) => {
           return new Date(b.maintenance_date) - new Date(a.maintenance_date);
     });
   },
  },
});

export const { setMaintenance } = maintenanceSlice.actions;
export default maintenanceSlice.reducer;
