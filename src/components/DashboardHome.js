// src/components/DashboardHome.js
import React, { useState, useEffect } from 'react';

const { getDashboardSummary, getFlaggedTransactions, getSharedDevices, getAllCustomers } = require('../services/neo4jService');

function DashboardHome() {
    const [summary, setSummary] = useState(null);
    const [recentTx, setRecentTx] = useState([]);
    const [sharedDevices, setSharedDevices] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            const [sum, tx, devices, cust] = await Promise.all([
                getDashboardSummary(),
                getFlaggedTransactions(),
                getSharedDevices(),
                getAllCustomers()
            ]);
            setSummary(sum);
            setRecentTx(tx.slice(0, 5));
            setSharedDevices(devices);
            setCustomers(cust);
        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '50px' }}>
                <div className="spinner-border text-danger" role="status"></div>
                <p>Loading dashboard...</p>
            </div>
        );
    }

    const highRiskCount = customers.filter(c => (c.riskScore || 0) > 0.5).length;

    return (
        <div>
            {/* KPI Cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '20px',
                marginBottom: '30px'
            }}>
                <div style={{ background: 'linear-gradient(135deg, #dc3545, #c82333)', padding: '20px', borderRadius: '15px', color: 'white' }}>
                    <h3>🚩 Flagged Transactions</h3>
                    <h1 style={{ fontSize: '48px' }}>{summary?.flaggedTransactions || 0}</h1>
                    <small>Need immediate review</small>
                </div>

                <div style={{ background: 'linear-gradient(135deg, #ffc107, #e0a800)', padding: '20px', borderRadius: '15px', color: 'black' }}>
                    <h3>📱 Suspicious Devices</h3>
                    <h1 style={{ fontSize: '48px' }}>{sharedDevices.length}</h1>
                    <small>Devices with multiple users</small>
                </div>

                <div style={{ background: 'linear-gradient(135deg, #17a2b8, #138496)', padding: '20px', borderRadius: '15px', color: 'white' }}>
                    <h3>💰 Total Transactions</h3>
                    <h1 style={{ fontSize: '48px' }}>{summary?.totalTransactions || 0}</h1>
                    <small>Monitored transactions</small>
                </div>

                <div style={{ background: 'linear-gradient(135deg, #6c757d, #5a6268)', padding: '20px', borderRadius: '15px', color: 'white' }}>
                    <h3>⚠️ High Risk Customers</h3>
                    <h1 style={{ fontSize: '48px' }}>{highRiskCount}</h1>
                    <small>Risk score &gt; 0.5</small>
                </div>
            </div>

            {/* Recent Flagged Transactions */}
            <div style={{ background: 'white', borderRadius: '15px', padding: '20px', marginBottom: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <h4 style={{ marginBottom: '15px', color: '#dc3545' }}>⚠️ Recent Flagged Transactions</h4>
                {recentTx.length === 0 ? (
                    <p className="text-muted">No flagged transactions</p>
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                                <th style={{ padding: '10px' }}>ID</th>
                                <th style={{ padding: '10px' }}>Amount</th>
                                <th style={{ padding: '10px' }}>From</th>
                                <th style={{ padding: '10px' }}>To</th>
                                <th style={{ padding: '10px' }}>Type</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentTx.map(tx => (
                                <tr key={tx.transactionId} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '10px' }}><code>{tx.transactionId}</code></td>
                                    <td style={{ padding: '10px', color: '#dc3545', fontWeight: 'bold' }}>${(tx.amount || 0).toLocaleString()}</td>
                                    <td style={{ padding: '10px' }}>{tx.fromCustomer || 'Unknown'}</td>
                                    <td style={{ padding: '10px' }}>{tx.toCustomer || 'Unknown'}</td>
                                    <td style={{ padding: '10px' }}><span style={{ background: '#ffc107', padding: '3px 8px', borderRadius: '12px', fontSize: '12px' }}>{tx.type}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Shared Devices Alert */}
            {sharedDevices.length > 0 && (
                <div style={{ background: '#fff3cd', borderRadius: '15px', padding: '20px', borderLeft: '4px solid #ffc107' }}>
                    <h4 style={{ marginBottom: '15px', color: '#856404' }}>📱 Mule Account Alert - Shared Devices</h4>
                    {sharedDevices.map(device => (
                        <div key={device.deviceId} style={{ marginBottom: '10px' }}>
                            <strong>Device {device.deviceId}:</strong> Used by {device.customers?.join(', ')}
                            <span style={{ background: '#dc3545', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', marginLeft: '10px' }}>
                                {device.customerCount} customers
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default DashboardHome;