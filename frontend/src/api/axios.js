import axios from 'axios';
import { getApiBaseUrl } from '../utils/networkConfig';

const api = axios.create({
    baseURL: getApiBaseUrl(),
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'weechat'
    }
});

export default api;
