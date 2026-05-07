// src/components/Transactions.js
import React, { useState, useEffect } from 'react';

const { getFlaggedTransactions, getHighFrequencyTransactions } = require('../services/neo4jService');

function Transactions() {
    const [flaggedTx, setFlaggedTx] = useState([]);
    const [highFreqTx, setHighFreqTx] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        loadTransactions();
    }, []);

    const loadTransactions = async () => {
        setLoading(true);
        try {
            const [flagged, highFreq] = await Promise.all([
                getFlaggedTransactions(),
                getHighFrequencyTransactions()
            ]);
            setFlaggedTx(flagged || []);
            setHighFreqTx(highFreq || []);
        } catch (error) {
            console.error('Error loading transactions:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredTx = filter === 'all' ? flaggedTx : flaggedTx.filter(tx => tx.type === filter);
    const totalAmount = filteredTx.reduce((sum, tx) => sum + (tx.amount || 0), 0);

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Loading transactions...</div>;
    }

    return (
        <div>
            <h2 style={{ marginBottom: '20px' }}>💰 Transaction Monitoring</h2>

            {/* Stats Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
                <div style={{ background: '#dc3545', color: 'white', padding: '15px', borderRadius: '10px', textAlign: 'center' }}>
                    <h4>Flagged Transactions</h4>
                    <h2>{flaggedTx.length}</h2>
                </div>
                <div style={{ background: '#ffc107', color: 'black', padding: '15px', borderRadius: '10px', textAlign: 'center' }}>
                    <h4>High Frequency Alerts</h4>
                    <h2>{highFreqTx.length}</h2>
                </div>
                <div style={{ background: '#17a2b8', color: 'white', padding: '15px', borderRadius: '10px', textAlign: 'center' }}>
                    <h4>Total Risk Amount</h4>
                    <h2>${totalAmount.toLocaleString()}</h2>
                </div>
            </div>

            {/* Filter Buttons */}
            <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
                <button onClick={() => setFilter('all')} style={{ padding: '8px 16px', background: filter === 'all' ? '#dc3545' : '#6c757d', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>All</button>
                <button onClick={() => setFilter('wire')} style={{ padding: '8px 16px', background: filter === 'wire' ? '#dc3545' : '#6c757d', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Wire</button>
                <button onClick={() => setFilter('ach')} style={{ padding: '8px 16px', background: filter === 'ach' ? '#dc3545' : '#6c757d', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>ACH</button>
                <button onClick={() => setFilter('pos')} style={{ padding: '8px 16px', background: filter === 'pos' ? '#dc3545' : '#6c757d', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>POS</button>
            </div>

            {/* Flagged Transactions Table */}
            <div style={{ background: 'white', borderRadius: '15px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ background: '#1a1a2e', color: 'white' }}>
                        <tr>
                            <th style={{ padding: '15px', textAlign: 'left' }}>Transaction ID</th>
                            <th style={{ padding: '15px', textAlign: 'left' }}>Amount</th>
                            <th style={{ padding: '15px', textAlign: 'left' }}>Type</th>
                            <th style={{ padding: '15px', textAlign: 'left' }}>From</th>
                            <th style={{ padding: '15px', textAlign: 'left' }}>To</th>
                            <th style={{ padding: '15px', textAlign: 'left' }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredTx.map(tx => (
                            <tr key={tx.transactionId} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '12px' }}>{tx.transactionId}</td>
                                <td style={{ padding: '12px', color: '#dc3545', fontWeight: 'bold' }}>${(tx.amount || 0).toLocaleString()}</td>
                                <td style={{ padding: '12px' }}>{tx.type}</td>
                                <td style={{ padding: '12px' }}>{tx.fromCustomer || 'Unknown'}</td>
                                <td style={{ padding: '12px' }}>{tx.toCustomer || 'Unknown'}</td>
                                <td style={{ padding: '12px' }}><span style={{ background: '#dc3545', color: 'white', padding: '3px 8px', borderRadius: '12px', fontSize: '11px' }}>Flagged</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* High Frequency Alerts */}
            {highFreqTx.length > 0 && (
                <div style={{ marginTop: '30px', background: '#fff3cd', borderRadius: '15px', padding: '20px' }}>
                    <h4 style={{ color: '#856404' }}>🔄 High Frequency Transfer Alerts</h4>
                    {highFreqTx.map((freq, idx) => (
                        <div key={idx} style={{ padding: '10px', borderBottom: '1px solid #ffeeba' }}>
                            {freq.fromCustomer} → {freq.toCustomer}: <strong>{freq.transactionCount} transactions</strong> in 24 hours
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Transactions;