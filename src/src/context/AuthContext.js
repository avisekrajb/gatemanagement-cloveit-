import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Check if user is logged in on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/auth/me');
      
      // 🔥 FIX: Check the actual response structure
      console.log('AuthContext - API Response:', response.data);
      
      if (response.data.success && response.data.user) {
        setUser(response.data.user);
        console.log('AuthContext - User set:', response.data.user);
        console.log('AuthContext - User gate:', response.data.user.gate);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('AuthContext - Error fetching user:', error);
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // In your AuthContext.js, update the login function:
const login = async (email, password) => {
    try {
        const response = await axios.post('http://localhost:5000/api/auth/login', {
            email,
            password
        });
        
        console.log('AuthContext - Login response:', response.data);
        
        if (response.data.success) {
            localStorage.setItem('token', response.data.token);
            axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
            
            // Check for valid roles including auditor
            const validRoles = ['gate_operator', 'department_officer', 'security_supervisor', 'admin', 'super_admin', 'auditor'];
            if (!validRoles.includes(response.data.user.role)) {
                throw new Error('Invalid user role');
            }
            
            setUser(response.data.user);
            
            toast.success('Login successful!');
            
            return { success: true };
        } else {
            return { 
                success: false, 
                error: response.data.error || 'Login failed' 
            };
        }
    } catch (error) {
        console.error('AuthContext - Login error:', error);
        return { 
            success: false, 
            error: error.response?.data?.error || 'Login failed' 
        };
    }
};

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    navigate('/login');
    toast.info('Logged out successfully');
  };

  const value = {
    user,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};