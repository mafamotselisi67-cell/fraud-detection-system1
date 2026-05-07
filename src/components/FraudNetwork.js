// src/components/FraudNetwork.js
import React, { useEffect, useState } from 'react';

const { getFlaggedTransactions, getAllCustomers } = require('../services/neo4jService');

function FraudNetwork() {
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedNode, setSelectedNode] = useState(null);

    useEffect(() => {
        loadNetworkData();
    }, []);

    const loadNetworkData = async () => {
        setLoading(true);
        setError(null);
        try {
            console.log('Loading fraud network data...');
            const transactions = await getFlaggedTransactions();
            const customers = await getAllCustomers();

            console.log('Transactions:', transactions);
            console.log('Customers:', customers);

            const nodes = [];
            const links = [];
            const nodeIds = new Set();

            // Add customer nodes
            customers.forEach(customer => {
                if (!nodeIds.has(customer.customerId)) {
                    nodes.push({
                        id: customer.customerId,
                        name: customer.name,
                        type: 'customer',
                        riskScore: customer.riskScore || 0,
                        email: customer.email || '',
                        size: 20 + ((customer.riskScore || 0) * 30)
                    });
                    nodeIds.add(customer.customerId);
                }
            });

            // Add transaction nodes and links
            transactions.forEach(tx => {
                const txId = tx.transactionId;
                if (!nodeIds.has(txId)) {
                    nodes.push({
                        id: txId,
                        name: txId,
                        type: 'transaction',
                        amount: tx.amount || 0,
                        riskFlag: true,
                        size: 15 + ((tx.amount || 0) / 1000)
                    });
                    nodeIds.add(txId);
                }

                // Link from customer to transaction (sender)
                if (tx.fromCustomer) {
                    const fromCustomer = customers.find(c => c.name === tx.fromCustomer);
                    if (fromCustomer) {
                        links.push({
                            source: fromCustomer.customerId,
                            target: txId,
                            type: 'SENT',
                            value: tx.amount || 0,
                            label: `$${tx.amount}`
                        });
                    }
                }

                // Link from transaction to customer (receiver)
                if (tx.toCustomer) {
                    const toCustomer = customers.find(c => c.name === tx.toCustomer);
                    if (toCustomer) {
                        links.push({
                            source: txId,
                            target: toCustomer.customerId,
                            type: 'RECEIVED',
                            value: tx.amount || 0,
                            label: `$${tx.amount}`
                        });
                    }
                }
            });

            setGraphData({ nodes, links });
            console.log(`Network loaded: ${nodes.length} nodes, ${links.length} links`);
        } catch (err) {
            console.error('Error loading network:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const getNodeColor = (node) => {
        if (node.type === 'customer') {
            if (node.riskScore > 0.5) return '#dc3545'; // Red - High Risk
            if (node.riskScore > 0.2) return '#ffc107'; // Yellow - Medium Risk
            return '#28a745'; // Green - Low Risk
        }
        return '#17a2b8'; // Blue - Transaction
    };

    const getNodeIcon = (node) => {
        if (node.type === 'customer') return '👤';
        return '💰';
    };

    if (loading) {
        return (
            <div className="text-center p-5">
                <div className="spinner-border text-danger" role="status" style={{ width: '3rem', height: '3rem' }}>
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-3">Loading fraud network data...</p>
                <p className="text-muted small">Fetching customers and transactions from Neo4j</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="alert alert-warning m-3">
                <h5>⚠️ Network visualization unavailable</h5>
                <p>{error}</p>
                <button className="btn btn-primary btn-sm" onClick={loadNetworkData}>
                    🔄 Retry
                </button>
            </div>
        );
    }

    return (
        <div className="card">
            <div className="card-header bg-dark text-white">
                <h5 className="mb-0">🕸️ Fraud Transaction Network</h5>
                <small>Red = High Risk Customer | Yellow = Medium Risk | Green = Low Risk | Blue = Transaction</small>
            </div>
            <div className="card-body">
                {/* Network Statistics */}
                <div className="row mb-4">
                    <div className="col-md-3">
                        <div className="card bg-info text-white text-center">
                            <div className="card-body py-2">
                                <h6>Total Nodes</h6>
                                <h3>{graphData.nodes.length}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card bg-danger text-white text-center">
                            <div className="card-body py-2">
                                <h6>High Risk Customers</h6>
                                <h3>{graphData.nodes.filter(n => n.type === 'customer' && n.riskScore > 0.5).length}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card bg-warning text-dark text-center">
                            <div className="card-body py-2">
                                <h6>Medium Risk</h6>
                                <h3>{graphData.nodes.filter(n => n.type === 'customer' && n.riskScore > 0.2 && n.riskScore <= 0.5).length}</h3>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card bg-success text-white text-center">
                            <div className="card-body py-2">
                                <h6>Low Risk</h6>
                                <h3>{graphData.nodes.filter(n => n.type === 'customer' && n.riskScore <= 0.2).length}</h3>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Network Visualization - Force Directed Graph Style */}
                <div className="row">
                    <div className="col-md-8">
                        <div className="border rounded p-3" style={{ backgroundColor: '#f8f9fa', minHeight: '500px', position: 'relative' }}>
                            <h6 className="mb-3">Network Visualization</h6>
                            <div style={{ position: 'relative', height: '450px' }}>
                                {graphData.nodes.map((node, idx) => {
                                    // Calculate circular layout positions
                                    const angle = (idx / graphData.nodes.length) * 2 * Math.PI;
                                    const radius = 180;
                                    const x = 250 + radius * Math.cos(angle);
                                    const y = 200 + radius * Math.sin(angle);
                                    
                                    return (
                                        <div
                                            key={node.id}
                                            onClick={() => setSelectedNode(node)}
                                            style={{
                                                position: 'absolute',
                                                left: x,
                                                top: y,
                                                width: `${node.size}px`,
                                                height: `${node.size}px`,
                                                backgroundColor: getNodeColor(node),
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                cursor: 'pointer',
                                                transition: 'transform 0.2s',
                                                boxShadow: selectedNode?.id === node.id ? '0 0 0 3px #fff, 0 0 0 6px #007bff' : '0 2px 5px rgba(0,0,0,0.2)',
                                                zIndex: selectedNode?.id === node.id ? 10 : 1
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                                            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                        >
                                            <span style={{ fontSize: `${node.size / 2}px` }}>{getNodeIcon(node)}</span>
                                        </div>
                                    );
                                })}
                                
                                {/* Draw lines between nodes */}
                                <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                                    {graphData.links.map((link, idx) => {
                                        const sourceIdx = graphData.nodes.findIndex(n => n.id === link.source);
                                        const targetIdx = graphData.nodes.findIndex(n => n.id === link.target);
                                        
                                        if (sourceIdx === -1 || targetIdx === -1) return null;
                                        
                                        const angle1 = (sourceIdx / graphData.nodes.length) * 2 * Math.PI;
                                        const angle2 = (targetIdx / graphData.nodes.length) * 2 * Math.PI;
                                        const radius = 180;
                                        const x1 = 250 + radius * Math.cos(angle1);
                                        const y1 = 200 + radius * Math.sin(angle1);
                                        const x2 = 250 + radius * Math.cos(angle2);
                                        const y2 = 200 + radius * Math.sin(angle2);
                                        
                                        return (
                                            <line
                                                key={idx}
                                                x1={x1}
                                                y1={y1}
                                                x2={x2}
                                                y2={y2}
                                                stroke={link.type === 'SENT' ? '#dc3545' : '#28a745'}
                                                strokeWidth={Math.min(5, link.value / 2000) + 1}
                                                strokeDasharray={link.type === 'SENT' ? 'none' : '5,5'}
                                                opacity={0.6}
                                            />
                                        );
                                    })}
                                </svg>
                            </div>
                            <p className="text-muted small text-center mt-3">
                                <span style={{ color: '#dc3545' }}>●</span> Red Line: Sent Transaction &nbsp;&nbsp;
                                <span style={{ color: '#28a745' }}>●</span> Green Line: Received Transaction
                            </p>
                        </div>
                    </div>
                    
                    {/* Node Details Panel */}
                    <div className="col-md-4">
                        <div className="card">
                            <div className="card-header bg-primary text-white">
                                <h6 className="mb-0">📋 Node Details</h6>
                            </div>
                            <div className="card-body">
                                {selectedNode ? (
                                    <>
                                        <h5>
                                            {getNodeIcon(selectedNode)} {selectedNode.name}
                                        </h5>
                                        <hr />
                                        <p><strong>Type:</strong> {selectedNode.type === 'customer' ? 'Customer' : 'Transaction'}</p>
                                        {selectedNode.type === 'customer' ? (
                                            <>
                                                <p><strong>Risk Score:</strong> 
                                                    <span className={`ms-2 badge ${selectedNode.riskScore > 0.5 ? 'bg-danger' : selectedNode.riskScore > 0.2 ? 'bg-warning' : 'bg-success'}`}>
                                                        {(selectedNode.riskScore || 0).toFixed(3)}
                                                    </span>
                                                </p>
                                                <p><strong>Email:</strong> {selectedNode.email || 'N/A'}</p>
                                                <p><strong>Risk Level:</strong> {
                                                    selectedNode.riskScore > 0.5 ? '⚠️ HIGH RISK' :
                                                    selectedNode.riskScore > 0.2 ? '📊 Medium Risk' :
                                                    '✅ Low Risk'
                                                }</p>
                                            </>
                                        ) : (
                                            <>
                                                <p><strong>Amount:</strong> <span className="text-danger fw-bold">${(selectedNode.amount || 0).toLocaleString()}</span></p>
                                                <p><strong>Status:</strong> <span className="badge bg-danger">Flagged as Fraud</span></p>
                                            </>
                                        )}
                                        <button 
                                            className="btn btn-sm btn-outline-primary w-100 mt-3"
                                            onClick={() => setSelectedNode(null)}
                                        >
                                            Clear Selection
                                        </button>
                                    </>
                                ) : (
                                    <p className="text-muted text-center">
                                        Click on any node (circle) to view details
                                    </p>
                                )}
                            </div>
                        </div>
                        
                        {/* Legend */}
                        <div className="card mt-3">
                            <div className="card-header bg-secondary text-white">
                                <h6 className="mb-0">📖 Legend</h6>
                            </div>
                            <div className="card-body">
                                <div className="d-flex align-items-center mb-2">
                                    <div style={{ width: '20px', height: '20px', backgroundColor: '#dc3545', borderRadius: '50%', marginRight: '10px' }}></div>
                                    <span>High Risk Customer (Risk > 0.5)</span>
                                </div>
                                <div className="d-flex align-items-center mb-2">
                                    <div style={{ width: '20px', height: '20px', backgroundColor: '#ffc107', borderRadius: '50%', marginRight: '10px' }}></div>
                                    <span>Medium Risk Customer (0.2 - 0.5)</span>
                                </div>
                                <div className="d-flex align-items-center mb-2">
                                    <div style={{ width: '20px', height: '20px', backgroundColor: '#28a745', borderRadius: '50%', marginRight: '10px' }}></div>
                                    <span>Low Risk Customer (Risk &lt; 0.2)</span>
                                </div>
                                <div className="d-flex align-items-center mb-2">
                                    <div style={{ width: '20px', height: '20px', backgroundColor: '#17a2b8', borderRadius: '50%', marginRight: '10px' }}></div>
                                    <span>Flagged Transaction</span>
                                </div>
                                <hr />
                                <div className="d-flex align-items-center">
                                    <div style={{ width: '30px', height: '3px', backgroundColor: '#dc3545', marginRight: '10px' }}></div>
                                    <span>Sent Transaction (Customer → Transaction)</span>
                                </div>
                                <div className="d-flex align-items-center mt-2">
                                    <div style={{ width: '30px', height: '3px', backgroundColor: '#28a745', marginRight: '10px' }}></div>
                                    <span>Received Transaction (Transaction → Customer)</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Connections List */}
                <div className="row mt-4">
                    <div className="col-12">
                        <div className="card">
                            <div className="card-header bg-info text-white">
                                <h6 className="mb-0">🔗 Transaction Connections</h6>
                            </div>
                            <div className="card-body" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                {graphData.links.length === 0 ? (
                                    <p className="text-muted">No connections found</p>
                                ) : (
                                    <div className="row">
                                        {graphData.links.map((link, idx) => (
                                            <div key={idx} className="col-md-6 mb-2">
                                                <div className="border rounded p-2">
                                                    <span className="badge bg-secondary me-2">{link.type}</span>
                                                    <strong>{link.source}</strong> → <strong>{link.target}</strong>
                                                    <br />
                                                    <small className="text-muted">Amount: {link.label}</small>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default FraudNetwork;