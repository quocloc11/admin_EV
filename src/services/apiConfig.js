import { webApiBase } from '../../shared/webApiBase.mjs';

export const API_URL = webApiBase(import.meta.env.VITE_API_URL, import.meta.env.VITE_API_BASE_URL);
