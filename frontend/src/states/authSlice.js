import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    isAuthenticated: false,
    isLoading: false
};

const authSclice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        login_user: (state, action) => {
            state.user = action.payload;
            state.isAuthenticated = true;
        },
        update_user_fields: (state, action) => {
            if (state.user && action.payload && typeof action.payload === 'object') {
                state.user = { ...state.user, ...action.payload };
            }
        },
        logout_user: (state) => {
            state.user = null;
            state.isAuthenticated = false;
        }
    }
});

export const { login_user, update_user_fields, logout_user } = authSclice.actions;
export default authSclice.reducer;
