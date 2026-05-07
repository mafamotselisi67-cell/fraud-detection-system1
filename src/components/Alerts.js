// src/components/Alerts.js
import React, { useState, useEffect } from 'react';

const { getSharedDevices, getHighFrequencyTransactions, detectFraudRings, detectLocationAnomalies } = require('../services/neo4jService');

function Alerts() {
    const [sharedDevices, setSharedDevices] = useState([]);
    const [highFreqTx, setHighFreqTx] = useState([]);
    const [fraudRings, setFraudRings] = useState([]);
    const [locationAlerts, setLocationAlerts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAlerts();
    }, []);

    const loadAlerts = async () => {
        setLoading(true);
        try {
            const [devices, highFreq, rings, locations] = await Promise.all([
                getSharedDevices(),
                getHighFrequencyTransactions(),
                detectFraudRings(),
                detectLocationAnomalies()
            ]);
            setSharedDevices(devices || []);
            setHighFreqTx(highFreq || []);
            setFraudRings(rings || []);
            setLocationAlerts(locations || []);
        } catch (error) {
            console.error('Error loading alerts:', error);
        } finally {
            setLoading(false);
        }
    };

    const totalAlerts = sharedDevices.length + highFreqTx.length + fraudRings.length + locationAlerts.length;

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Loading alerts...</div>;
    }

    return (
        <div>
            <h2 style={{ marginBottom: '20px' }}>🔔 Fraud Alerts Dashboard</h2>

            {/* Alert Summary */}
            <div style={{ background: '#dc3545', color: 'white', padding: '20px', borderRadius: '15px', marginBottom: '30px', textAlign: 'center' }}>
                <h3>Total Active Alerts</h3>
                <h1 style={{ fontSize: '48px' }}>{totalAlerts}</h1>
                <small>Requires immediate attention</small>
            </div>

            {/* Critical Alerts - Shared Devices */}
            {sharedDevices.length > 0 && (
                <div style={{ background: 'white', borderRadius: '15px', marginBottom: '20px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                    <div style={{ background: '#ffc107', padding: '15px' }}>
                        <h4 style={{ margin: 0 }}>📱 CRITICAL: Shared Device Alerts</h4>
                        <small>Multiple customers using same device (Mule Account Pattern)</small>
                    </div>
                    <div style={{ padding: '15px' }}>
                        {sharedDevices.map(device => (
                            <div key={device.deviceId} style={{ borderBottom: '1px solid #eee', padding: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <strong>Device: {device.deviceId}</strong>
                                    <div>Used by: {device.customers?.join(', ')}</div>
                                </div>
                                <span style={{ background: '#dc3545', color: 'white', padding: '5px 10px', borderRadius: '20px', fontSize: '12px' }}>
                                    {device.customerCount} customers
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* High Frequency Alerts */}
            {highFreqTx.length > 0 && (
                <div style={{ background: 'white', borderRadius: '15px', marginBottom: '20px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                    <div style={{ background: '#fd7e14', padding: '15px' }}>
                        <h4 style={{ margin: 0 }}>🔄 HIGH: High Frequency Transfers</h4>
                        <small>Unusual transaction velocity detected</small>
                    </div>
                    <div style={{ padding: '15px' }}>
                        {highFreqTx.map((freq, idx) => (
                            <div key={idx} style={{ borderBottom: '1px solid #eee', padding: '10px' }}>
                                {freq.fromCustomer} → {freq.toCustomer}: <strong>{freq.transactionCount} transactions</strong> in 24 hours
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Location Anomalies */}
            {locationAlerts.length > 0 && (
                <div style={{ background: 'white', borderRadius: '15px', marginBottom: '20px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                    <div style={{ background: '#17a2b8', padding: '15px' }}>
                        <h4 style={{ margin: 0 }}>🌍 MEDIUM: Location Anomalies</h4>
                        <small>Transactions from multiple countries</small>
                    </div>
                    <div style={{ padding: '15px' }}>
                        {locationAlerts.map((loc, idx) => (
                            <div key={idx} style={{ borderBottom: '1px solid #eee', padding: '10px' }}>
                                <strong>{loc.customer}</strong> - Transactions from: {loc.countries?.join(', ')}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Fraud Rings */}
            {fraudRings.length > 0 && (
                <div style={{ background: 'white', borderRadius: '15px', marginBottom: '20px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                    <div style={{ background: '#6f42c1', padding: '15px' }}>
                        <h4 style={{ margin: 0 }}>🔗 CRITICAL: Potential Fraud Rings</h4>
                        <small>Connected suspicious customers detected</small>
                    </div>
                    <div style={{ padding: '15px' }}>
                        {fraudRings.map((ring, idx) => (
                            <div key={idx} style={{ borderBottom: '1px solid #eee', padding: '10px' }}>
                                {ring.from} ↔ {ring.to} (Connection depth: {ring.depth})
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* No Alerts */}
            {totalAlerts === 0 && (
                <div style={{ textAlign: 'center', padding: '50px', background: '#d4edda', borderRadius: '15px' }}>
                    <h3 style={{ color: '#155724' }}>✅ No Active Alerts</h3>
                    <p>All systems normal. No suspicious activity detected.</p>
                </div>
            )}

            {/* Refresh Button */}
            <button 
                onClick={loadAlerts}
                style={{ marginTop: '20px', padding: '10px 20px', background: '#1a1a2e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
            >
                🔄 Refresh Alerts
            </button>
        </div>
    );
}

export default Alerts;