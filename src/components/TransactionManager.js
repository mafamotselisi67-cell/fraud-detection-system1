// src/components/TransactionManager.js
import React, { useState, useEffect } from 'react';

const { getDriver } = require('../services/neo4jService');

function TransactionManager({ onDataChanged }) {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState(null);
    const [messageType, setMessageType] = useState('success');
    const [selectedTx, setSelectedTx] = useState(null);
    const [editMode, setEditMode] = useState(false);
    const [editData, setEditData] = useState({ amount: '', type: '', riskFlag: false });

    useEffect(() => {
        loadTransactions();
    }, []);

    const loadTransactions = async () => {
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        try {
            const result = await session.run(`
                MATCH (t:Transaction)
                OPTIONAL MATCH (t)-[:FROM_ACCOUNT]->(fa)<-[:OWNS]-(fc)
                OPTIONAL MATCH (t)-[:TO_ACCOUNT]->(ta)<-[:OWNS]-(tc)
                RETURN t.transactionId as id,
                       t.amount as amount,
                       t.type as type,
                       t.timestamp as timestamp,
                       t.riskFlag as riskFlag,
                       fc.name as fromCustomer,
                       tc.name as toCustomer
                ORDER BY t.timestamp DESC
            `);
            
            setTransactions(result.records.map(r => ({
                id: r.get('id'),
                amount: typeof r.get('amount') === 'object' ? r.get('amount').low : r.get('amount'),
                type: r.get('type'),
                timestamp: r.get('timestamp'),
                riskFlag: r.get('riskFlag'),
                fromCustomer: r.get('fromCustomer'),
                toCustomer: r.get('toCustomer')
            })));
        } catch (error) {
            console.error('Error:', error);
            showMessage('Error loading transactions', 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
        setTimeout(() => setMessage(null), 4000);
        if (onDataChanged && type === 'success') onDataChanged();
    };

    const unflagTransaction = async (transactionId) => {
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                MATCH (t:Transaction {transactionId: $txId})
                SET t.riskFlag = false
            `, { txId: transactionId });
            showMessage(`✅ Transaction ${transactionId} un-flagged successfully!`);
            await loadTransactions();
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
        }
    };

    const flagTransaction = async (transactionId) => {
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                MATCH (t:Transaction {transactionId: $txId})
                SET t.riskFlag = true
            `, { txId: transactionId });
            showMessage(`⚠️ Transaction ${transactionId} flagged as suspicious!`);
            await loadTransactions();
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
        }
    };

    const deleteTransaction = async (transactionId) => {
        if (!window.confirm(`⚠️ Are you sure you want to delete transaction ${transactionId}? This cannot be undone!`)) {
            return;
        }
        
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                MATCH (t:Transaction {transactionId: $txId})
                DETACH DELETE t
            `, { txId: transactionId });
            showMessage(`🗑️ Transaction ${transactionId} deleted successfully!`);
            await loadTransactions();
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
        }
    };

    const updateTransaction = async (transactionId) => {
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                MATCH (t:Transaction {transactionId: $txId})
                SET t.amount = toFloat($amount),
                    t.type = $type,
                    t.riskFlag = $riskFlag
            `, { 
                txId: transactionId,
                amount: editData.amount,
                type: editData.type,
                riskFlag: editData.riskFlag
            });
            showMessage(`✏️ Transaction ${transactionId} updated successfully!`);
            setEditMode(false);
            setSelectedTx(null);
            await loadTransactions();
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
        }
    };

    const startEdit = (tx) => {
        setSelectedTx(tx.id);
        setEditMode(true);
        setEditData({
            amount: tx.amount,
            type: tx.type,
            riskFlag: tx.riskFlag
        });
    };

    const cancelEdit = () => {
        setEditMode(false);
        setSelectedTx(null);
        setEditData({ amount: '', type: '', riskFlag: false });
    };

    const bulkUnflagAll = async () => {
        if (!window.confirm(`⚠️ Are you sure you want to un-flag ALL flagged transactions?`)) {
            return;
        }
        
        const driver = await getDriver();
        const session = driver.session();
        try {
            const result = await session.run(`
                MATCH (t:Transaction {riskFlag: true})
                SET t.riskFlag = false
                RETURN count(t) as count
            `);
            const count = result.records[0].get('count');
            showMessage(`✅ ${count} transactions un-flagged successfully!`);
            await loadTransactions();
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
        }
    };

    const bulkDeleteAllFlagged = async () => {
        if (!window.confirm(`⚠️ DANGER: Delete ALL flagged transactions? This cannot be undone!`)) {
            return;
        }
        
        const driver = await getDriver();
        const session = driver.session();
        try {
            const result = await session.run(`
                MATCH (t:Transaction {riskFlag: true})
                DETACH DELETE t
                RETURN count(t) as count
            `);
            const count = result.records[0].get('count');
            showMessage(`🗑️ ${count} flagged transactions deleted successfully!`);
            await loadTransactions();
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
        }
    };

    const flaggedCount = transactions.filter(t => t.riskFlag).length;

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '50px' }}>
                <div className="spinner-border text-danger" role="status"></div>
                <p>Loading transactions...</p>
            </div>
        );
    }

    // Button styles for consistency
    const buttonStyles = {
        edit: { background: '#17a2b8', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', marginRight: '5px', minWidth: '65px' },
        unflag: { background: '#28a745', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', marginRight: '5px', minWidth: '65px' },
        flag: { background: '#fd7e14', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', marginRight: '5px', minWidth: '65px' },
        delete: { background: '#dc3545', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', minWidth: '65px' },
        save: { background: '#28a745', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', marginRight: '5px', minWidth: '65px' },
        cancel: { background: '#6c757d', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', minWidth: '65px' }
    };

    return (
        <div>
            <h2 style={{ marginBottom: '20px' }}>📋 Transaction Manager</h2>
            <p style={{ marginBottom: '20px', color: '#6c757d' }}>
                Manage your transactions: Edit, Flag, Un-Flag, or Delete with one click
            </p>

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

            {/* Stats Summary */}
            <div style={{ 
                display: 'flex', 
                gap: '20px', 
                marginBottom: '25px',
                flexWrap: 'wrap'
            }}>
                <div style={{ 
                    background: '#dc3545', 
                    color: 'white', 
                    padding: '15px 25px', 
                    borderRadius: '12px',
                    flex: 1,
                    textAlign: 'center'
                }}>
                    <h4>🚩 Flagged</h4>
                    <h1 style={{ fontSize: '36px' }}>{flaggedCount}</h1>
                </div>
                <div style={{ 
                    background: '#17a2b8', 
                    color: 'white', 
                    padding: '15px 25px', 
                    borderRadius: '12px',
                    flex: 1,
                    textAlign: 'center'
                }}>
                    <h4>📊 Total</h4>
                    <h1 style={{ fontSize: '36px' }}>{transactions.length}</h1>
                </div>
                <div style={{ 
                    background: '#28a745', 
                    color: 'white', 
                    padding: '15px 25px', 
                    borderRadius: '12px',
                    flex: 1,
                    textAlign: 'center'
                }}>
                    <h4>✅ Normal</h4>
                    <h1 style={{ fontSize: '36px' }}>{transactions.length - flaggedCount}</h1>
                </div>
            </div>

            {/* Bulk Actions */}
            {flaggedCount > 0 && (
                <div style={{ 
                    background: '#e9ecef', 
                    padding: '15px', 
                    borderRadius: '12px', 
                    marginBottom: '20px',
                    display: 'flex',
                    gap: '15px',
                    alignItems: 'center',
                    flexWrap: 'wrap'
                }}>
                    <strong>⚡ Bulk Actions:</strong>
                    <button 
                        onClick={bulkUnflagAll}
                        style={buttonStyles.unflag}
                    >
                        🔓 Un-Flag All
                    </button>
                    <button 
                        onClick={bulkDeleteAllFlagged}
                        style={buttonStyles.delete}
                    >
                        🗑️ Delete All Flagged
                    </button>
                    <span style={{ fontSize: '12px', color: '#6c757d' }}>
                        {flaggedCount} flagged transactions affected
                    </span>
                </div>
            )}

            {/* Transactions Table */}
            <div style={{ 
                background: 'white', 
                borderRadius: '15px', 
                overflow: 'auto',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
            }}>
                <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                        <thead style={{ 
                            background: '#1a1a2e', 
                            color: 'white',
                            position: 'sticky',
                            top: 0
                        }}>
                            <tr>
                                <th style={{ padding: '12px', textAlign: 'left', width: '15%' }}>Transaction ID</th>
                                <th style={{ padding: '12px', textAlign: 'left', width: '10%' }}>Amount</th>
                                <th style={{ padding: '12px', textAlign: 'left', width: '8%' }}>Type</th>
                                <th style={{ padding: '12px', textAlign: 'left', width: '12%' }}>From</th>
                                <th style={{ padding: '12px', textAlign: 'left', width: '12%' }}>To</th>
                                <th style={{ padding: '12px', textAlign: 'left', width: '10%' }}>Status</th>
                                <th style={{ padding: '12px', textAlign: 'center', width: '33%' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map(tx => (
                                <tr key={tx.id} style={{ 
                                    borderBottom: '1px solid #eee',
                                    backgroundColor: tx.riskFlag ? '#fff3cd' : 'white'
                                }}>
                                    <td style={{ padding: '10px' }}>
                                        <code style={{ fontSize: '11px' }}>{tx.id}</code>
                                    </td>
                                    {editMode && selectedTx === tx.id ? (
                                        <>
                                            <td style={{ padding: '10px' }}>
                                                <input 
                                                    type="number"
                                                    value={editData.amount}
                                                    onChange={(e) => setEditData({...editData, amount: e.target.value})}
                                                    style={{ width: '90px', padding: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                                                />
                                            </td>
                                            <td style={{ padding: '10px' }}>
                                                <select 
                                                    value={editData.type}
                                                    onChange={(e) => setEditData({...editData, type: e.target.value})}
                                                    style={{ padding: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                                                >
                                                    <option value="wire">Wire</option>
                                                    <option value="ach">ACH</option>
                                                    <option value="pos">POS</option>
                                                </select>
                                            </td>
                                            <td style={{ padding: '10px' }}>{tx.fromCustomer || 'Unknown'}</td>
                                            <td style={{ padding: '10px' }}>{tx.toCustomer || 'Unknown'}</td>
                                            <td style={{ padding: '10px' }}>
                                                <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <input 
                                                        type="checkbox"
                                                        checked={editData.riskFlag}
                                                        onChange={(e) => setEditData({...editData, riskFlag: e.target.checked})}
                                                    />
                                                    <span style={{ fontSize: '11px' }}>Flag</span>
                                                </label>
                                            </td>
                                            <td style={{ padding: '10px', textAlign: 'center' }}>
                                                <button onClick={() => updateTransaction(tx.id)} style={buttonStyles.save}>💾 Save</button>
                                                <button onClick={cancelEdit} style={buttonStyles.cancel}>❌ Cancel</button>
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td style={{ padding: '10px', fontWeight: tx.riskFlag ? 'bold' : 'normal', color: tx.riskFlag ? '#dc3545' : '#28a745' }}>
                                                ${tx.amount?.toLocaleString()}
                                            </td>
                                            <td style={{ padding: '10px' }}>
                                                <span style={{ background: '#e9ecef', padding: '3px 8px', borderRadius: '12px', fontSize: '11px' }}>{tx.type}</span>
                                            </td>
                                            <td style={{ padding: '10px' }}>{tx.fromCustomer || 'Unknown'}</td>
                                            <td style={{ padding: '10px' }}>{tx.toCustomer || 'Unknown'}</td>
                                            <td style={{ padding: '10px' }}>
                                                {tx.riskFlag ? (
                                                    <span style={{ background: '#dc3545', color: 'white', padding: '3px 8px', borderRadius: '12px', fontSize: '11px' }}>🚩 Flagged</span>
                                                ) : (
                                                    <span style={{ background: '#28a745', color: 'white', padding: '3px 8px', borderRadius: '12px', fontSize: '11px' }}>✅ Normal</span>
                                                )}
                                            </td>
                                            <td style={{ padding: '10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                                <button onClick={() => startEdit(tx)} style={buttonStyles.edit} title="Edit Transaction">✏️ Edit</button>
                                                {tx.riskFlag ? (
                                                    <button onClick={() => unflagTransaction(tx.id)} style={buttonStyles.unflag} title="Un-Flag">🔓 Un-Flag</button>
                                                ) : (
                                                    <button onClick={() => flagTransaction(tx.id)} style={buttonStyles.flag} title="Flag as Suspicious">🚩 Flag</button>
                                                )}
                                                <button onClick={() => deleteTransaction(tx.id)} style={buttonStyles.delete} title="Delete Transaction">🗑️ Delete</button>
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Instructions */}
            <div style={{ 
                marginTop: '20px', 
                background: '#e9ecef', 
                padding: '15px', 
                borderRadius: '12px',
                fontSize: '13px'
            }}>
                <strong>💡 How to use Transaction Manager:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginTop: '10px' }}>
                    <div><span style={{ background: '#17a2b8', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>✏️ Edit</span> - Change amount, type, or flag</div>
                    <div><span style={{ background: '#28a745', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>🔓 Un-Flag</span> - Remove fraud flag</div>
                    <div><span style={{ background: '#fd7e14', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>🚩 Flag</span> - Manually flag transaction</div>
                    <div><span style={{ background: '#dc3545', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>🗑️ Delete</span> - Permanently delete</div>
                </div>
            </div>

            {/* Refresh Button */}
            <button 
                onClick={loadTransactions}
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
                🔄 Refresh Transactions
            </button>
        </div>
    );
}

export default TransactionManager;