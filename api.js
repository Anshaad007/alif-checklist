// API Utility for ALIF Application
const API_BASE_URL = window.location.origin + '/api';

// Helper function to get auth token
const getToken = () => {
    const user = localStorage.getItem('alifUser');
    if (user) {
        const userData = JSON.parse(user);
        return userData.token;
    }
    return null;
};

// Helper function to make API requests
const apiRequest = async (endpoint, options = {}) => {
    const token = getToken();
    
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

// Authentication API
const authAPI = {
    register: async (userData) => {
        return await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    login: async (email, password) => {
        return await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }
};

// Checklist API (Student)
const checklistAPI = {
    get: async (year, month) => {
        return await apiRequest(`/checklist/${year}/${month}`);
    },

    update: async (year, month, data) => {
        return await apiRequest(`/checklist/${year}/${month}`, {
            method: 'PUT',
            body: JSON.stringify({ data })
        });
    }
};

// Teacher API
const teacherAPI = {
    // Students
    getStudents: async (className = null) => {
        const query = className ? `?class=${encodeURIComponent(className)}` : '';
        return await apiRequest(`/teacher/students${query}`);
    },

    getStudentChecklist: async (studentId, year, month) => {
        return await apiRequest(`/teacher/students/${studentId}/checklist/${year}/${month}`);
    },

    createStudent: async (studentData) => {
        return await apiRequest('/teacher/students', {
            method: 'POST',
            body: JSON.stringify(studentData)
        });
    },

    // Classes
    getClasses: async () => {
        return await apiRequest('/teacher/classes');
    },

    createClass: async (name) => {
        return await apiRequest('/teacher/classes', {
            method: 'POST',
            body: JSON.stringify({ name })
        });
    },

    deleteClass: async (classId) => {
        return await apiRequest(`/teacher/classes/${classId}`, {
            method: 'DELETE'
        });
    }
};

// Export APIs
window.authAPI = authAPI;
window.checklistAPI = checklistAPI;
window.teacherAPI = teacherAPI;
