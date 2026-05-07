// src/App.js
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import DashboardHome from './components/DashboardHome';
import Transactions from './components/Transactions';
import RiskAnalysis from './components/RiskAnalysis';
import FraudNetwork from './components/FraudNetwork';
import Alerts from './components/Alerts';
import Devices from './components/Devices';
import DataEntry from './components/DataEntry';
import DataManager from './components/DataManager';
import TransactionManager from './components/TransactionManager';  // ← ADDED
import { initDriver } from './services/neo4jService';
import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
    const [activePage, setActivePage] = useState('dashboard');
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        initDriver().then(() => {
            console.log('✅ Neo4j connection established');
        }).catch(error => {
            console.error('❌ Failed to connect to Neo4j:', error);
        });
    }, []);

    const handleDataChanged = () => {
        setRefreshKey(prev => prev + 1);
    };

    const renderPage = () => {
        const sharedProps = { key: refreshKey, onDataAdded: handleDataChanged };
        
        switch (activePage) {
            case 'dashboard':
                return <DashboardHome {...sharedProps} />;
            case 'transactions':
                return <Transactions {...sharedProps} />;
            case 'risk':
                return <RiskAnalysis {...sharedProps} />;
            case 'network':
                return <FraudNetwork {...sharedProps} />;
            case 'alerts':
                return <Alerts {...sharedProps} />;
            case 'devices':
                return <Devices {...sharedProps} />;
            case 'dataentry':
                return <DataEntry onDataAdded={handleDataChanged} />;
            case 'datamanager':
                return <DataManager onDataAdded={handleDataChanged} />;
            case 'transactionmanager':  // ← ADDED
                return <TransactionManager onDataChanged={handleDataChanged} />;
            default:
                return <DashboardHome {...sharedProps} />;
        }
    };

    return (
        <div style={{ display: 'flex' }}>
            <Sidebar activePage={activePage} setActivePage={setActivePage} />
            <div style={{
                marginLeft: '240px',
                padding: '25px',
                backgroundColor: '#f8f9fa',
                minHeight: '100vh',
                width: 'calc(100% - 240px)',
                overflowX: 'auto'
            }}>
                {renderPage()}
            </div>
        </div>
    );
}

export default App;