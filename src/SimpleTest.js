// src/SimpleTest.js
import React, { useState, useEffect } from 'react';

const neo4jService = require('./services/neo4jService');

function SimpleTest() {
    const [customers, setCustomers] = useState([]);
    const [flagged, setFlagged] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadData() {
            try {
                console.log('Starting data load...');
                
                // Get data
                const customersData = await neo4jService.getAllCustomers();
                console.log('Customers:', customersData);
                
                const flaggedData = await neo4jService.getFlaggedTransactions();
                console.log('Flagged:', flaggedData);
                
                const summaryData = await neo4jService.getDashboardSummary();
                console.log('Summary:', summaryData);
                
                setCustomers(customersData);
                setFlagged(flaggedData);
                setSummary(summaryData);
            } catch (err) {
                console.error('Error:', err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        
        loadData();
    }, []);

    if (loading) return <h1>Loading Neo4j Data...</h1>;
    if (error) return <h1 style={{ color: 'red' }}>Error: {error}</h1>;
    
    return (
        <div style={{ padding: '20px' }}>
            <h1 style={{ color: 'green' }}>✅ Neo4j Connection Successful!</h1>
            
            <div style={{ backgroundColor: '#d4edda', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
                <h2>Dashboard Summary</h2>
                <p><strong>Total Transactions:</strong> {summary?.totalTransactions || 0}</p>
                <p><strong>Flagged Transactions:</strong> {summary?.flaggedTransactions || 0}</p>
                <p><strong>Total Risk Amount:</strong> ${summary?.totalRiskAmount?.toLocaleString() || 0}</p>
            </div>
            
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, border: '1px solid #ccc', padding: '15px', borderRadius: '8px' }}>
                    <h2>Customers ({customers.length})</h2>
                    <ul>
                        {customers.map(c => (
                            <li key={c.customerId}>
                                <strong>{c.name}</strong> ({c.customerId}) - Risk Score: {c.riskScore}
                            </li>
                        ))}
                    </ul>
                </div>
                
                <div style={{ flex: 1, border: '1px solid #ccc', padding: '15px', borderRadius: '8px' }}>
                    <h2>Flagged Transactions ({flagged.length})</h2>
                    {flagged.length === 0 ? (
                        <p>No flagged transactions found.</p>
                    ) : (
                        <ul>
                            {flagged.map(t => (
                                <li key={t.transactionId}>
                                    <strong>${t.amount}</strong> - {t.type} - From: {t.fromCustomer || 'Unknown'} To: {t.toCustomer || 'Unknown'}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}

export default SimpleTest;