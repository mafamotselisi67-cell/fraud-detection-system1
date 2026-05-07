// src/components/Devices.js
import React, { useState, useEffect } from 'react';

const { getSharedDevices } = require('../services/neo4jService');

function Devices() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDevices();
    }, []);

    const loadDevices = async () => {
        setLoading(true);
        try {
            const devicesData = await getSharedDevices();
            setDevices(devicesData || []);
        } catch (error) {
            console.error('Error loading devices:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Loading devices...</div>;
    }

    return (
        <div>
            <h2 style={{ marginBottom: '20px' }}>📱 Device Monitoring</h2>

            <div style={{ background: 'white', borderRadius: '15px', padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <h4>Device Usage Analysis</h4>
                <p>Detecting devices used by multiple customers (potential mule accounts)</p>

                {devices.length === 0 ? (
                    <div style={{ background: '#d4edda', padding: '20px', borderRadius: '10px', textAlign: 'center' }}>
                        <h5 style={{ color: '#155724' }}>✅ No Suspicious Devices Found</h5>
                        <p>All devices are used by single customers.</p>
                    </div>
                ) : (
                    devices.map(device => (
                        <div key={device.deviceId} style={{ background: '#fff3cd', padding: '15px', borderRadius: '10px', marginBottom: '15px', borderLeft: '4px solid #ffc107' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                                <div>
                                    <strong>Device ID:</strong> {device.deviceId}<br />
                                    <strong>Device Type:</strong> {device.deviceType || 'Unknown'}<br />
                                    <strong>Used by customers:</strong>
                                </div>
                                <span style={{ background: '#dc3545', color: 'white', padding: '5px 15px', borderRadius: '20px' }}>
                                    {device.customerCount} customers
                                </span>
                            </div>
                            <div style={{ marginTop: '10px' }}>
                                {device.customers?.map((customer, idx) => (
                                    <span key={idx} style={{ background: '#dc3545', color: 'white', padding: '3px 10px', borderRadius: '15px', fontSize: '12px', marginRight: '5px' }}>
                                        {customer}
                                    </span>
                                ))}
                            </div>
                            <div style={{ marginTop: '10px', fontSize: '12px', color: '#856404' }}>
                                ⚠️ Multiple customers using same device - Potential coordinated fraud
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default Devices;