const API_BASE_URL = 'http://localhost:5000/api';
const DEFAULT_TIMEOUT_MS = 15000;

// Get stored auth token
const getToken = (): string | null => {
    return localStorage.getItem('token');
};

// Set auth token
export const setToken = (token: string): void => {
    localStorage.setItem('token', token);
};

// Remove auth token
export const removeToken = (): void => {
    localStorage.removeItem('token');
};

// Generic API request helper
async function apiRequest<T = any>(
    endpoint: string,
    options: RequestInit = {}
): Promise<{ success: boolean; data?: T; message?: string; error?: string; details?: any }> {
    const token = getToken();

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
    };

    try {
        // Avoid indefinite "spinners" when the backend never responds.
        const hasExternalSignal = !!options.signal;
        const controller = hasExternalSignal ? null : new AbortController();
        const timeout = hasExternalSignal
            ? null
            : setTimeout(() => controller!.abort(), DEFAULT_TIMEOUT_MS);

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options,
                headers,
                signal: options.signal ?? controller!.signal,
            });

            // Backend is expected to return JSON, but be defensive to avoid hangs/crashes.
            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                const data = await response.json();
                return data;
            }

            const text = await response.text();
            return {
                success: response.ok,
                data: text as any,
                ...(response.ok ? {} : { error: `Request failed (${response.status})` }),
            };
        } finally {
            if (timeout) clearTimeout(timeout);
        }
    } catch (error) {
        if ((error as any)?.name === 'AbortError') {
            return {
                success: false,
                error: `Request timed out after ${Math.round(DEFAULT_TIMEOUT_MS / 1000)}s. Please try again.`,
            };
        }
        return {
            success: false,
            error: 'Network error. Please check your connection.'
        };
    }
}

// ==========================================
// AUTH API
// ==========================================

export const authAPI = {
    register: (body: {
        email: string;
        password: string;
        role: string;
        fullName: string;
        phone?: string;
        parentEmail?: string;
    }) =>
        apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(body)
        }),

    login: (email: string, password: string) =>
        apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        }),

    getCurrentUser: () => apiRequest('/auth/me'),
};
