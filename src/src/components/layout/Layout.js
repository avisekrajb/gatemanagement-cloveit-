import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const Layout = () => {
    return (
        <div style={{ display: 'flex', minHeight: '100vh' }}>
            <Sidebar />
            <div style={{ 
                flex: 1, 
                marginLeft: '250px', // Same as sidebar width
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column'
            }}>
                <Navbar />
                <div style={{ 
                    flex: 1,
                    padding: '20px',
                    backgroundColor: '#f8f9fa',
                    overflowY: 'auto'
                }}>
                    <Outlet />
                </div>
            </div>
        </div>
    );
};

export default Layout;