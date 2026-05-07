// src/components/RiskAnalysis.js
import React, { useState, useEffect } from 'react';
import RiskCharts from './RiskCharts';

const { getDriver, getAllCustomers, updateAdvancedRiskScore } = require('../services/neo4jService');

// Helper function to convert Neo4j integers to regular numbers
function toNumber(value) {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'object' && 'low' in value) {
        return value.low;
    }
    if (typeof value === 'object' && value.toNumber) {
        return value.toNumber();
    }
    if (typeof value === 'number') return value;
    return 0;
}

function RiskAnalysis() {
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [riskResult, setRiskResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState(null);
    const [messageType, setMessageType] = useState('success');
    const [expandedCustomer, setExpandedCustomer] = useState(null);
    const [customerDetails, setCustomerDetails] = useState({});

    useEffect(() => {
        loadCustomers();
        loadCustomerDetails();
    }, []);

    const loadCustomers = async () => {
        setLoading(true);
        try {
            const cust = await getAllCustomers();
            // Convert riskScore to number for each customer
            const convertedCust = cust.map(c => ({
                ...c,
                riskScore: toNumber(c.riskScore)
            }));
            setCustomers(convertedCust || []);
        } catch (error) {
            console.error('Error loading customers:', error);
            showMessage('Error loading customers', 'error');
        } finally {
            setLoading(false);
        }
    };

    const loadCustomerDetails = async () => {
        const driver = await getDriver();
        const session = driver.session();
        try {
            // Fetch detailed customer info including accounts and transactions
            const result = await session.run(`
                MATCH (c:Customer)
                OPTIONAL MATCH (c)-[:OWNS]->(a:Account)
                OPTIONAL MATCH (a)<-[:FROM_ACCOUNT|TO_ACCOUNT]-(t:Transaction)
                WITH c, 
                     collect(DISTINCT a) as accounts,
                     collect(DISTINCT t) as transactions
                RETURN c.customerId as customerId,
                       c.name as name,
                       c.riskScore as riskScore,
                       [acc in accounts | {accountId: acc.accountId, balance: acc.balance, type: acc.type}] as accountList,
                       size(accounts) as accountCount,
                       size(transactions) as transactionCount,
                       reduce(total = 0, tx IN transactions | total + COALESCE(tx.amount, 0)) as totalVolume
            `);
            
            const details = {};
            result.records.forEach(record => {
                const customerId = record.get('customerId');
                const accountList = record.get('accountList') || [];
                // Convert balance values in account list
                const convertedAccounts = accountList.map(acc => ({
                    ...acc,
                    balance: toNumber(acc.balance)
                }));
                
                details[customerId] = {
                    accounts: convertedAccounts,
                    accountCount: toNumber(record.get('accountCount')),
                    transactionCount: toNumber(record.get('transactionCount')),
                    totalVolume: toNumber(record.get('totalVolume')),
                    riskScore: toNumber(record.get('riskScore')),
                    name: record.get('name')
                };
            });
            setCustomerDetails(details);
        } catch (error) {
            console.error('Error loading customer details:', error);
        } finally {
            await session.close();
        }
    };

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
        setTimeout(() => setMessage(null), 4000);
    };

    const handleRiskUpdate = async () => {
        if (!selectedCustomer) {
            showMessage('Please select a customer', 'error');
            return;
        }
        setLoading(true);
        try {
            const result = await updateAdvancedRiskScore(selectedCustomer);
            setRiskResult({
                riskScore: toNumber(result.riskScore)
            });
            await loadCustomers();
            await loadCustomerDetails();
            showMessage(`✅ Risk score updated for ${selectedCustomer}`);
        } catch (error) {
            console.error('Error updating risk:', error);
            showMessage('Failed to update risk score', 'error');
        } finally {
            setLoading(false);
        }
    };

    const deleteCustomer = async (customerId, customerName) => {
        if (!window.confirm(`⚠️ Are you sure you want to delete customer ${customerName} (${customerId})? This will also delete all their accounts and transactions! This cannot be undone.`)) {
            return;
        }
        
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                MATCH (c:Customer {customerId: $customerId})
                OPTIONAL MATCH (c)-[:OWNS]->(a:Account)
                OPTIONAL MATCH (a)<-[:FROM_ACCOUNT|TO_ACCOUNT]-(t:Transaction)
                OPTIONAL MATCH (c)-[:USED_DEVICE]->(d:Device)
                DETACH DELETE c, a, t, d
            `, { customerId });
            
            showMessage(`🗑️ Customer ${customerName} and all associated data deleted successfully!`);
            await loadCustomers();
            await loadCustomerDetails();
            
            if (selectedCustomer === customerId) {
                setSelectedCustomer('');
                setRiskResult(null);
            }
        } catch (error) {
            console.error('Error deleting customer:', error);
            showMessage('Error deleting customer', 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    const updateCustomerScore = async (customerId) => {
        setLoading(true);
        try {
            const result = await updateAdvancedRiskScore(customerId);
            await loadCustomers();
            await loadCustomerDetails();
            showMessage(`✅ Risk score updated for ${customerId}`);
            return result;
        } catch (error) {
            console.error('Error updating risk:', error);
            showMessage('Failed to update risk score', 'error');
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (customerId) => {
        if (expandedCustomer === customerId) {
            setExpandedCustomer(null);
        } else {
            setExpandedCustomer(customerId);
        }
    };

    if (loading && customers.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '50px' }}>
                <div className="spinner-border text-danger" role="status"></div>
                <p>Loading risk analysis...</p>
            </div>
        );
    }

    return (
        <div>
            <h2 style={{ marginBottom: '20px' }}>📊 Risk Analysis Dashboard</h2>

            {message && (
                <div style={{
                    padding: '12px 20px',
                    borderRadius: '10px',
                    marginBottom: '20px',
                    backgroundColor: messageType === 'success' ? '#d4edda' : '#f8d7da',
                    color: messageType === 'success' ? '#155724' : '#721c24',
                    border: `1px solid ${messageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`
                }}>
                    {message}
                </div>
            )}

            {/* Risk Charts Component */}
            <RiskCharts />

            {/* Customer Risk Table with Account Details */}
            <div style={{ 
                background: 'white', 
                borderRadius: '15px', 
                overflow: 'auto',
                marginTop: '30px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
            }}>
                <h4 style={{ padding: '20px 20px 0 20px', marginBottom: '0' }}>👥 Customer Risk Profile</h4>
                <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
                        <thead style={{ 
                            background: '#1a1a2e', 
                            color: 'white',
                            position: 'sticky',
                            top: 0
                        }}>
                            <tr>
                                <th style={{ padding: '12px', textAlign: 'left' }}>Customer</th>
                                <th style={{ padding: '12px', textAlign: 'center' }}>Risk Score</th>
                                <th style={{ padding: '12px', textAlign: 'center' }}>Accounts</th>
                                <th style={{ padding: '12px', textAlign: 'center' }}>Total Balance</th>
                                <th style={{ padding: '12px', textAlign: 'center' }}>Transactions</th>
                                <th style={{ padding: '12px', textAlign: 'center' }}>Volume</th>
                                <th style={{ padding: '12px', textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.map(customer => {
                                const details = customerDetails[customer.customerId] || {};
                                const totalBalance = details.accounts?.reduce((sum, acc) => sum + (acc.balance || 0), 0) || 0;
                                const riskScore = toNumber(customer.riskScore);
                                const riskColor = riskScore > 0.5 ? '#dc3545' : riskScore > 0.2 ? '#ffc107' : '#28a745';
                                const isExpanded = expandedCustomer === customer.customerId;
                                
                                return (
                                    <React.Fragment key={customer.customerId}>
                                        <tr style={{ 
                                            borderBottom: '1px solid #eee',
                                            backgroundColor: isExpanded ? '#f0f8ff' : 'white'
                                        }}>
                                            <td style={{ padding: '12px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <button
                                                        onClick={() => toggleExpand(customer.customerId)}
                                                        style={{
                                                            background: 'none',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            fontSize: '16px',
                                                            color: '#17a2b8'
                                                        }}
                                                    >
                                                        {isExpanded ? '▼' : '▶'}
                                                    </button>
                                                    <div>
                                                        <strong>{customer.name}</strong>
                                                        <br />
                                                        <small style={{ color: '#6c757d' }}>{customer.customerId}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                <span style={{
                                                    background: riskColor,
                                                    color: 'white',
                                                    padding: '5px 12px',
                                                    borderRadius: '20px',
                                                    fontSize: '14px',
                                                    fontWeight: 'bold'
                                                }}>
                                                    {riskScore.toFixed(3)}
                                                </span>
                                             </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                {toNumber(details.accountCount) || 0}
                                             </td>
                                            <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>
                                                ${totalBalance.toLocaleString()}
                                             </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                {toNumber(details.transactionCount) || 0}
                                             </td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                ${toNumber(details.totalVolume || 0).toLocaleString()}
                                              </td>
                                            <td style={{ padding: '12px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                                <button
                                                    onClick={() => updateCustomerScore(customer.customerId)}
                                                    style={{
                                                        background: '#17a2b8',
                                                        color: 'white',
                                                        border: 'none',
                                                        padding: '6px 12px',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                        fontSize: '11px',
                                                        marginRight: '5px'
                                                    }}
                                                    title="Update Risk Score"
                                                >
                                                    📊 Update Score
                                                </button>
                                                <button
                                                    onClick={() => deleteCustomer(customer.customerId, customer.name)}
                                                    style={{
                                                        background: '#dc3545',
                                                        color: 'white',
                                                        border: 'none',
                                                        padding: '6px 12px',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                        fontSize: '11px'
                                                    }}
                                                    title="Delete Customer"
                                                >
                                                    🗑️ Delete
                                                </button>
                                              </td>
                                          </tr>
                                        
                                        {/* Expanded Row - Account Details */}
                                        {isExpanded && (
                                            <tr style={{ backgroundColor: '#f8f9fa' }}>
                                                <td colSpan="7" style={{ padding: '20px', borderTop: '1px solid #dee2e6' }}>
                                                    <div>
                                                        <h6 style={{ marginBottom: '15px' }}>💰 Account Details for {customer.name}</h6>
                                                        {details.accounts && details.accounts.length > 0 ? (
                                                            <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: '8px', overflow: 'hidden' }}>
                                                                <thead style={{ background: '#e9ecef' }}>
                                                                    <tr>
                                                                        <th style={{ padding: '8px', textAlign: 'left' }}>Account ID</th>
                                                                        <th style={{ padding: '8px', textAlign: 'left' }}>Type</th>
                                                                        <th style={{ padding: '8px', textAlign: 'right' }}>Balance</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {details.accounts.map(acc => (
                                                                        <tr key={acc.accountId} style={{ borderBottom: '1px solid #eee' }}>
                                                                            <td style={{ padding: '8px' }}><code>{acc.accountId}</code></td>
                                                                            <td style={{ padding: '8px' }}>{acc.type}</td>
                                                                            <td style={{ padding: '8px', textAlign: 'right', fontWeight: 'bold', color: toNumber(acc.balance) > 0 ? '#28a745' : '#dc3545' }}>
                                                                                ${toNumber(acc.balance).toLocaleString()}
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                                <tfoot style={{ background: '#f1f3f5' }}>
                                                                    <tr>
                                                                        <td colSpan="2" style={{ padding: '8px', fontWeight: 'bold' }}>Total Balance</td>
                                                                        <td style={{ padding: '8px', textAlign: 'right', fontWeight: 'bold' }}>
                                                                            ${totalBalance.toLocaleString()}
                                                                        </td>
                                                                    </tr>
                                                                </tfoot>
                                                            </table>
                                                        ) : (
                                                            <p style={{ color: '#6c757d' }}>No accounts found for this customer.</p>
                                                        )}
                                                        
                                                        {/* Account Summary Stats */}
                                                        <div style={{ 
                                                            display: 'flex', 
                                                            gap: '15px', 
                                                            marginTop: '15px',
                                                            flexWrap: 'wrap'
                                                        }}>
                                                            <div style={{ background: '#e9ecef', padding: '8px 15px', borderRadius: '8px' }}>
                                                                <small>Total Transactions</small>
                                                                <br />
                                                                <strong>{toNumber(details.transactionCount) || 0}</strong>
                                                            </div>
                                                            <div style={{ background: '#e9ecef', padding: '8px 15px', borderRadius: '8px' }}>
                                                                <small>Total Volume</small>
                                                                <br />
                                                                <strong>${toNumber(details.totalVolume || 0).toLocaleString()}</strong>
                                                            </div>
                                                            <div style={{ background: riskColor, color: 'white', padding: '8px 15px', borderRadius: '8px' }}>
                                                                <small>Risk Level</small>
                                                                <br />
                                                                <strong>{riskScore > 0.5 ? 'HIGH RISK' : riskScore > 0.2 ? 'Medium Risk' : 'Low Risk'}</strong>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Manual Risk Update Section */}
            <div style={{ 
                background: 'white', 
                borderRadius: '15px', 
                padding: '20px', 
                marginTop: '30px', 
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
            }}>
                <h4 style={{ marginBottom: '15px' }}>🎯 Manual Risk Score Update</h4>
                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select 
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                        value={selectedCustomer}
                        onChange={(e) => setSelectedCustomer(e.target.value)}
                    >
                        <option value="">Select a customer...</option>
                        {customers.map(c => (
                            <option key={c.customerId} value={c.customerId}>
                                {c.name} ({c.customerId}) - Current Score: {toNumber(c.riskScore).toFixed(3)}
                            </option>
                        ))}
                    </select>
                    <button 
                        onClick={handleRiskUpdate}
                        style={{ 
                            padding: '10px 25px', 
                            background: '#dc3545', 
                            color: 'white', 
                            border: 'none', 
                            borderRadius: '8px', 
                            cursor: 'pointer' 
                        }}
                    >
                        🎯 Calculate Risk Score
                    </button>
                </div>
                {riskResult && (
                    <div style={{ background: '#d4edda', padding: '15px', borderRadius: '10px', marginTop: '15px' }}>
                        <strong>✅ Risk Score Updated!</strong><br />
                        New Risk Score: <span style={{ fontSize: '20px', fontWeight: 'bold', color: toNumber(riskResult.riskScore) > 0.5 ? '#dc3545' : '#28a745' }}>
                            {toNumber(riskResult.riskScore).toFixed(3)}
                        </span>
                        {toNumber(riskResult.riskScore) > 0.5 && (
                            <span style={{ marginLeft: '10px', background: '#dc3545', color: 'white', padding: '3px 10px', borderRadius: '20px' }}>
                                HIGH RISK
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Refresh Button */}
            <button 
                onClick={() => {
                    loadCustomers();
                    loadCustomerDetails();
                }}
                style={{
                    marginTop: '20px',
                    padding: '10px 20px',
                    background: '#1a1a2e',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    width: '100%'
                }}
            >
                🔄 Refresh All Data
            </button>
        </div>
    );
}

export default RiskAnalysis;