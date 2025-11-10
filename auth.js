// Authentication Module
function initAuth(role) {
    let isLogin = true;

    const form = document.getElementById('auth-form');
    const nameField = document.getElementById('name-field');
    const classField = document.getElementById('class-field');
    const toggleMode = document.getElementById('toggle-mode');
    const toggleQuestion = document.getElementById('toggle-question');
    const submitBtn = document.getElementById('submit-btn');
    const errorMessage = document.getElementById('error-message');

    // Toggle between login and signup
    toggleMode.addEventListener('click', () => {
        isLogin = !isLogin;
        
        if (isLogin) {
            nameField.style.display = 'none';
            if (role === 'student') {
                classField.style.display = 'none';
            }
            toggleQuestion.textContent = "Don't have an account?";
            toggleMode.textContent = 'Sign Up';
            submitBtn.textContent = 'Sign In';
        } else {
            nameField.style.display = 'block';
            if (role === 'student') {
                classField.style.display = 'block';
            }
            toggleQuestion.textContent = 'Already have an account?';
            toggleMode.textContent = 'Sign In';
            submitBtn.textContent = 'Create Account';
        }
        
        errorMessage.style.display = 'none';
    });

    // Handle form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const name = isLogin ? email.split('@')[0] : document.getElementById('name').value;
        const studentClass = role === 'student' && !isLogin ? document.getElementById('class').value : 'Buds';

        if (!email || !password) {
            showError('Please fill in all required fields');
            return;
        }

        if (!isLogin && !name) {
            showError('Please enter your name');
            return;
        }

        // Disable submit button
        submitBtn.disabled = true;
        submitBtn.textContent = 'Please wait...';

        try {
            if (isLogin) {
                // Login
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    // Check if role matches
                    if (data.user.role !== role) {
                        showError(`This is the ${role} login page. Please use the correct login page.`);
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Sign In';
                        return;
                    }

                    // Store token and user data
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('alifUser', JSON.stringify(data.user));

                    // Redirect to dashboard
                    if (role === 'student') {
                        window.location.href = 'student-dashboard.html';
                    } else {
                        window.location.href = 'teacher-dashboard.html';
                    }
                } else {
                    showError(data.error || 'Login failed');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Sign In';
                }
            } else {
                // Signup (only for students)
                if (role === 'student') {
                    const response = await fetch('/api/auth/register', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            name,
                            email,
                            password,
                            role: 'student',
                            class: studentClass
                        })
                    });

                    const data = await response.json();

                    if (response.ok) {
                        // Store token and user data
                        localStorage.setItem('token', data.token);
                        localStorage.setItem('alifUser', JSON.stringify(data.user));

                        // Redirect to dashboard
                        window.location.href = 'student-dashboard.html';
                    } else {
                        showError(data.error || 'Registration failed');
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Create Account';
                    }
                } else {
                    showError('Teacher accounts must be created by administrators');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Sign In';
                }
            }
        } catch (error) {
            console.error('Auth error:', error);
            showError('Connection error. Please try again.');
            submitBtn.disabled = false;
            submitBtn.textContent = isLogin ? 'Sign In' : 'Create Account';
        }
    });

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
    }
}

// Check if user is already logged in
function checkAuth(requiredRole) {
    const userStr = localStorage.getItem('alifUser');
    
    if (!userStr) {
        // Not logged in, redirect to login
        if (requiredRole === 'student') {
            window.location.href = 'student-login.html';
        } else {
            window.location.href = 'teacher-login.html';
        }
        return null;
    }

    const user = JSON.parse(userStr);
    
    // Check if role matches
    if (user.role !== requiredRole) {
        // Wrong role, redirect to correct login
        if (requiredRole === 'student') {
            window.location.href = 'student-login.html';
        } else {
            window.location.href = 'teacher-login.html';
        }
        return null;
    }

    return user;
}

// Logout function
function logout() {
    localStorage.removeItem('alifUser');
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}
