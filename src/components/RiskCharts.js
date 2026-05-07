// src/components/RiskCharts.js
import React, { useState, useEffect } from 'react';

const { getAllCustomers, getFlaggedTransactions, getDashboardSummary } = require('../services/neo4jService');

function RiskCharts() {
    const [riskDistribution, setRiskDistribution] = useState([]);
    const [transactionData, setTransactionData] = useState([]);
    const [customers, setCustomers] = useState([]);
    // const [summary, setSummary] = useState(null); // REMOVED - not used
    const [loading, setLoading] = useState(true);
    const [selectedChart, setSelectedChart] = useState('risk');

    useEffect(() => {
        loadChartData();
    }, []);

    const loadChartData = async () => {
        setLoading(true);
        try {
            const customersList = await getAllCustomers();
            const transactions = await getFlaggedTransactions();
            // const dashboardSummary = await getDashboardSummary(); // REMOVED - not used

            setCustomers(customersList);
            setTransactionData(transactions);
            // setSummary(dashboardSummary); // REMOVED - not used

            // Calculate risk distribution
            const highRisk = customersList.filter(c => (c.riskScore || 0) > 0.5).length;
            const mediumRisk = customersList.filter(c => (c.riskScore || 0) > 0.2 && (c.riskScore || 0) <= 0.5).length;
            const lowRisk = customersList.filter(c => (c.riskScore || 0) <= 0.2).length;

            setRiskDistribution([
                { name: 'High Risk (>0.5)', value: highRisk, color: '#dc3545', description: 'Immediate investigation required' },
                { name: 'Medium Risk (0.2-0.5)', value: mediumRisk, color: '#ffc107', description: 'Enhanced monitoring needed' },
                { name: 'Low Risk (<0.2)', value: lowRisk, color: '#28a745', description: 'Normal activity' }
            ]);

        } catch (error) {
            console.error('Error loading chart data:', error);
        } finally {
            setLoading(false);
        }
    };

    // Calculate statistics
    const totalRiskAmount = transactionData.reduce((sum, t) => sum + (t.amount || 0), 0);
    const avgTransactionAmount = transactionData.length > 0 ? totalRiskAmount / transactionData.length : 0;
    const highRiskCustomers = customers.filter(c => (c.riskScore || 0) > 0.5);
    const mediumRiskCustomers = customers.filter(c => (c.riskScore || 0) > 0.2 && (c.riskScore || 0) <= 0.5);
    const lowRiskCustomers = customers.filter(c => (c.riskScore || 0) <= 0.2);

    if (loading) {
        return (
            <div className="text-center p-5">
                <div className="spinner-border text-danger" role="status" style={{ width: '3rem', height: '3rem' }}>
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-3">Loading risk analytics...</p>
            </div>
        );
    }

    return (
        <div>
            {/* Chart Type Selector */}
            <div className="row mb-4">
                <div className="col-12">
                    <div className="btn-group w-100" role="group">
                        <button 
                            className={`btn ${selectedChart === 'risk' ? 'btn-danger' : 'btn-outline-danger'}`}
                            onClick={() => setSelectedChart('risk')}
                        >
                            📊 Risk Distribution
                        </button>
                        <button 
                            className={`btn ${selectedChart === 'transactions' ? 'btn-danger' : 'btn-outline-danger'}`}
                            onClick={() => setSelectedChart('transactions')}
                        >
                            💰 Transaction Analysis
                        </button>
                        <button 
                            className={`btn ${selectedChart === 'customers' ? 'btn-danger' : 'btn-outline-danger'}`}
                            onClick={() => setSelectedChart('customers')}
                        >
                            👥 Customer Risk Profile
                        </button>
                    </div>
                </div>
            </div>

            {/* Risk Distribution Chart */}
            {selectedChart === 'risk' && (
                <div className="row">
                    <div className="col-md-12">
                        <div className="card">
                            <div className="card-header bg-primary text-white">
                                <h5 className="mb-0">📊 Customer Risk Distribution</h5>
                            </div>
                            <div className="card-body">
                                <div className="row">
                                    {riskDistribution.map((risk, idx) => (
                                        <div key={idx} className="col-md-4 mb-3">
                                            <div 
                                                className="card text-white text-center"
                                                style={{ backgroundColor: risk.color, cursor: 'pointer' }}
                                                onClick={() => alert(`${risk.name}\n${risk.description}\nCount: ${risk.value} customers`)}
                                            >
                                                <div className="card-body">
                                                    <h3>{risk.name.split(' ')[0]}</h3>
                                                    <h1 className="display-4">{risk.value}</h1>
                                                    <p className="mb-0">{risk.description}</p>
                                                    <small>
                                                        {((risk.value / customers.length) * 100).toFixed(1)}% of total
                                                    </small>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Progress Bar Visualization */}
                                <div className="mt-4">
                                    <h6>Risk Distribution Bar Chart</h6>
                                    <div className="progress" style={{ height: '40px' }}>
                                        {riskDistribution.map((risk, idx) => (
                                            <div
                                                key={idx}
                                                className="progress-bar"
                                                style={{
                                                    width: `${(risk.value / customers.length) * 100}%`,
                                                    backgroundColor: risk.color,
                                                    fontSize: '14px',
                                                    fontWeight: 'bold'
                                                }}
                                            >
                                                {risk.name.split(' ')[0]}: {risk.value}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Transaction Analysis Chart */}
            {selectedChart === 'transactions' && (
                <div className="row">
                    <div className="col-md-12">
                        <div className="card">
                            <div className="card-header bg-warning">
                                <h5 className="mb-0">💰 Flagged Transaction Analysis</h5>
                            </div>
                            <div className="card-body">
                                {/* Summary Cards */}
                                <div className="row mb-4">
                                    <div className="col-md-4">
                                        <div className="card bg-danger text-white text-center">
                                            <div className="card-body">
                                                <h6>Total Flagged</h6>
                                                <h2>{transactionData.length}</h2>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-md-4">
                                        <div className="card bg-info text-white text-center">
                                            <div className="card-body">
                                                <h6>Total Risk Amount</h6>
                                                <h2>${totalRiskAmount.toLocaleString()}</h2>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-md-4">
                                        <div className="card bg-secondary text-white text-center">
                                            <div className="card-body">
                                                <h6>Average Transaction</h6>
                                                <h2>${avgTransactionAmount.toLocaleString()}</h2>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Transaction Bar Chart */}
                                <h6>Flagged Transaction Amounts (Bar Chart)</h6>
                                <div className="border rounded p-3">
                                    {transactionData.map((tx, idx) => {
                                        const maxAmount = Math.max(...transactionData.map(t => t.amount || 0));
                                        const percentage = ((tx.amount || 0) / maxAmount) * 100;
                                        return (
                                            <div key={idx} className="mb-3">
                                                <div className="d-flex justify-content-between">
                                                    <small>{tx.transactionId}</small>
                                                    <small className="text-danger fw-bold">${(tx.amount || 0).toLocaleString()}</small>
                                                    <small>{tx.type}</small>
                                                </div>
                                                <div className="progress" style={{ height: '25px' }}>
                                                    <div 
                                                        className="progress-bar bg-danger"
                                                        style={{ width: `${percentage}%` }}
                                                    >
                                                        {percentage > 20 ? `${tx.fromCustomer || '?'} → ${tx.toCustomer || '?'}` : ''}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Transaction Table */}
                                <div className="mt-4">
                                    <h6>Detailed Transaction List</h6>
                                    <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        <table className="table table-striped table-hover">
                                            <thead className="table-dark">
                                                <tr>
                                                    <th>Transaction ID</th>
                                                    <th>Amount</th>
                                                    <th>Type</th>
                                                    <th>From</th>
                                                    <th>To</th>
                                                    <th>Risk Level</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {transactionData.map(tx => (
                                                    <tr key={tx.transactionId}>
                                                        <td>{tx.transactionId}</td>
                                                        <td className="text-danger fw-bold">${(tx.amount || 0).toLocaleString()}</td>
                                                        <td>{tx.type}</td>
                                                        <td>{tx.fromCustomer || 'Unknown'}</td>
                                                        <td>{tx.toCustomer || 'Unknown'}</td>
                                                        <td><span className="badge bg-danger">Flagged</span></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Customer Risk Profile */}
            {selectedChart === 'customers' && (
                <div className="row">
                    <div className="col-md-12">
                        <div className="card">
                            <div className="card-header bg-success text-white">
                                <h5 className="mb-0">👥 Customer Risk Profile</h5>
                            </div>
                            <div className="card-body">
                                <div className="row mb-4">
                                    <div className="col-md-12">
                                        <div className="alert alert-info">
                                            <strong>Risk Score Formula:</strong> 
                                            Risk Score = 0.2×(Multi-Account) + 0.3×(Frequency) + 0.3×(Amount) + 0.2×(Multi-Device)
                                        </div>
                                    </div>
                                </div>

                                <div className="row">
                                    {customers.map(customer => {
                                        const riskScore = customer.riskScore || 0;
                                        const riskColor = riskScore > 0.5 ? '#dc3545' : riskScore > 0.2 ? '#ffc107' : '#28a745';
                                        const riskIcon = riskScore > 0.5 ? '⚠️' : riskScore > 0.2 ? '📊' : '✅';
                                        
                                        return (
                                            <div key={customer.customerId} className="col-md-6 mb-3">
                                                <div className="card" style={{ borderLeft: `5px solid ${riskColor}` }}>
                                                    <div className="card-body">
                                                        <h5>{riskIcon} {customer.name} <small className="text-muted">({customer.customerId})</small></h5>
                                                        <div className="row">
                                                            <div className="col-6">
                                                                <p className="mb-1"><strong>Risk Score:</strong></p>
                                                                <h3 style={{ color: riskColor }}>{riskScore.toFixed(3)}</h3>
                                                            </div>
                                                            <div className="col-6">
                                                                <p className="mb-1"><strong>Risk Level:</strong></p>
                                                                <span className={`badge ${riskScore > 0.5 ? 'bg-danger' : riskScore > 0.2 ? 'bg-warning' : 'bg-success'} p-2`}>
                                                                    {riskScore > 0.5 ? 'High Risk' : riskScore > 0.2 ? 'Medium Risk' : 'Low Risk'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="progress mt-2" style={{ height: '8px' }}>
                                                            <div 
                                                                className="progress-bar"
                                                                style={{ 
                                                                    width: `${riskScore * 100}%`,
                                                                    backgroundColor: riskColor
                                                                }}
                                                            ></div>
                                                        </div>
                                                        <p className="mt-2 mb-0 small text-muted">
                                                            Accounts: {customer.accountCount || 0}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Summary Statistics */}
                                <div className="row mt-4">
                                    <div className="col-md-12">
                                        <div className="card bg-light">
                                            <div className="card-body">
                                                <h6>Risk Summary Statistics</h6>
                                                <div className="row">
                                                    <div className="col-md-4">
                                                        <div className="text-center">
                                                            <h5>🔴 High Risk</h5>
                                                            <h2 className="text-danger">{highRiskCustomers.length}</h2>
                                                            <small>Immediate action required</small>
                                                        </div>
                                                    </div>
                                                    <div className="col-md-4">
                                                        <div className="text-center">
                                                            <h5>🟡 Medium Risk</h5>
                                                            <h2 className="text-warning">{mediumRiskCustomers.length}</h2>
                                                            <small>Enhanced monitoring</small>
                                                        </div>
                                                    </div>
                                                    <div className="col-md-4">
                                                        <div className="text-center">
                                                            <h5>🟢 Low Risk</h5>
                                                            <h2 className="text-success">{lowRiskCustomers.length}</h2>
                                                            <small>Normal activity</small>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default RiskCharts;