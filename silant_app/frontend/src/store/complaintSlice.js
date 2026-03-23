//Слайс для рекламации
import { createSlice } from '@reduxjs/toolkit';

const complaintSlice = createSlice({
  name: 'complaints',
  // Начальное состояние (то, что будет в хранилище ДО того, как придут данные из Django)
  initialState: {
    list: [],      // Здесь будем хранить массив объектов (рекламаций)
    loading: false // Флаг: идет ли сейчас загрузка (удобно для показа спиннера)
  },
  //Редьюсеры (Reducers) — функции, которые описывают, КАК менять данные
  reducers: {
  // Добавляем имя редьюсера:
    setComplaint: (state, action) => {
        state.list = action.payload.sort((a, b) => {
           return new Date(b.failure_date) - new Date(a.failure_date);
     });
   },
  },
});

export const { setComplaint } = complaintSlice.actions;
export default complaintSlice.reducer;
