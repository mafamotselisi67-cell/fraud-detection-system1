// src/components/Sidebar.js
import React from 'react';

function Sidebar({ activePage, setActivePage }) {
    const menuItems = [
        { id: 'dashboard', name: 'Dashboard', icon: '📊', color: '#dc3545' },
        { id: 'transactions', name: 'Transactions', icon: '💰', color: '#17a2b8' },
        { id: 'risk', name: 'Risk Analysis', icon: '📈', color: '#ffc107' },
        { id: 'network', name: 'Fraud Network', icon: '🕸️', color: '#28a745' },
        { id: 'alerts', name: 'Alerts', icon: '🔔', color: '#fd7e14' },
        { id: 'devices', name: 'Devices', icon: '📱', color: '#6f42c1' },
        { id: 'transactionmanager', name: 'Transaction Manager', icon: '📋', color: '#20c997' },
        { id: 'divider1', name: '', icon: '', color: '' },
        { id: 'dataentry', name: 'Add Your Data', icon: '✏️', color: '#20c997' },
        { id: 'datamanager', name: 'Test Scenarios', icon: '⚡', color: '#fd7e14' }
    ];

    return (
        <div style={{
            width: '240px',
            backgroundColor: '#1a1a2e',
            color: 'white',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            overflowY: 'auto',
            boxShadow: '2px 0 10px rgba(0,0,0,0.1)',
            zIndex: 1000,
            fontSize: '13px'
        }}>
            {/* Logo / Header - Compact */}
            <div style={{
                padding: '20px 16px',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                marginBottom: '15px'
            }}>
                <h3 style={{ margin: 0, color: '#dc3545', fontSize: '18px' }}>
                    🚨 FraudDetect
                </h3>
                <small style={{ color: '#888', fontSize: '10px' }}>
                    Neo4j Graph DB
                </small>
            </div>

            {/* Navigation Menu - Compact buttons */}
            <nav>
                {menuItems.map(item => {
                    if (item.id === 'divider1') {
                        return (
                            <div key={item.id} style={{
                                height: '1px',
                                backgroundColor: 'rgba(255,255,255,0.08)',
                                margin: '10px 16px'
                            }} />
                        );
                    }
                    return (
                        <div
                            key={item.id}
                            onClick={() => setActivePage(item.id)}
                            style={{
                                padding: '10px 16px',
                                margin: '3px 10px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                backgroundColor: activePage === item.id ? item.color : 'transparent',
                                transition: 'all 0.2s ease',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px'
                            }}
                            onMouseEnter={(e) => {
                                if (activePage !== item.id) {
                                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (activePage !== item.id) {
                                    e.currentTarget.style.backgroundColor = 'transparent';
                                }
                            }}
                        >
                            <span style={{ fontSize: '16px' }}>{item.icon}</span>
                            <span style={{ 
                                fontWeight: activePage === item.id ? '600' : '400',
                                fontSize: '12px',
                                flex: 1
                            }}>
                                {item.name}
                            </span>
                            {activePage === item.id && (
                                <span style={{ 
                                    width: '6px', 
                                    height: '6px', 
                                    backgroundColor: 'white', 
                                    borderRadius: '50%',
                                    display: 'inline-block'
                                }} />
                            )}
                        </div>
                    );
                })}
            </nav>

            {/* Footer - Compact */}
            <div style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                padding: '15px',
                borderTop: '1px solid rgba(255,255,255,0.08)',
                fontSize: '10px',
                color: '#666',
                textAlign: 'center'
            }}>
                Datamak Technologies <br />
                Fraud Detection System
            </div>
        </div>
    );
}

export default Sidebar;