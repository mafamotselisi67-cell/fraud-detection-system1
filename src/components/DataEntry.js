// src/components/DataEntry.js
import React, { useState, useEffect } from 'react';

const { getDriver, getAllCustomers } = require('../services/neo4jService');

function DataEntry({ onDataAdded }) {
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [messageType, setMessageType] = useState('success');
    const [customers, setCustomers] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [activeForm, setActiveForm] = useState('customer');

    // Form states
    const [newCustomer, setNewCustomer] = useState({ customerId: '', name: '', email: '', phone: '' });
    const [newAccount, setNewAccount] = useState({ accountId: '', balance: '', type: 'checking', customerId: '' });
    const [newTransaction, setNewTransaction] = useState({ 
        transactionId: '', amount: '', type: 'wire', fromAccountId: '', toAccountId: '', riskFlag: false 
    });
    const [newDevice, setNewDevice] = useState({ deviceId: '', deviceType: 'mobile', customerId: '', isBlacklisted: false });

    useEffect(() => {
        loadCustomers();
        loadAccounts();
    }, []);

    const loadCustomers = async () => {
        const driver = await getDriver();
        const session = driver.session();
        try {
            const result = await session.run(`MATCH (c:Customer) RETURN c.customerId as id, c.name as name`);
            setCustomers(result.records.map(r => ({ id: r.get('id'), name: r.get('name') })));
        } catch (error) {
            console.error('Error loading customers:', error);
        } finally {
            await session.close();
        }
    };

    const loadAccounts = async () => {
        const driver = await getDriver();
        const session = driver.session();
        try {
            const result = await session.run(`MATCH (a:Account) RETURN a.accountId as id`);
            setAccounts(result.records.map(r => ({ id: r.get('id') })));
        } catch (error) {
            console.error('Error loading accounts:', error);
        } finally {
            await session.close();
        }
    };

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
        setTimeout(() => setMessage(null), 5000);
        if (onDataAdded && type === 'success') onDataAdded();
    };

    // ==================== ADD CUSTOMER (FIXED) ====================
    const addCustomer = async () => {
        if (!newCustomer.customerId || !newCustomer.name) {
            showMessage('Please enter Customer ID and Name', 'error');
            return;
        }
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                CREATE (c:Customer {
                    customerId: $customerId,
                    name: $name,
                    email: $email,
                    phone: $phone,
                    riskScore: 0.0,
                    isFlagged: false,
                    createdAt: datetime()
                })
            `, { 
                customerId: newCustomer.customerId,
                name: newCustomer.name,
                email: newCustomer.email || '',
                phone: newCustomer.phone || ''
            });
            showMessage(`✅ Customer ${newCustomer.name} added successfully!`);
            setNewCustomer({ customerId: '', name: '', email: '', phone: '' });
            await loadCustomers();
        } catch (error) {
            console.error('Error:', error);
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ==================== ADD ACCOUNT (FIXED) ====================
    const addAccount = async () => {
        if (!newAccount.accountId || !newAccount.balance || !newAccount.customerId) {
            showMessage('Please fill all required fields', 'error');
            return;
        }
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                MATCH (c:Customer {customerId: $customerId})
                CREATE (a:Account {
                    accountId: $accountId,
                    balance: toFloat($balance),
                    type: $type,
                    currency: 'USD',
                    isSuspicious: false,
                    createdAt: datetime()
                })
                CREATE (c)-[:OWNS {sinceDate: date()}]->(a)
            `, {
                accountId: newAccount.accountId,
                balance: newAccount.balance,
                type: newAccount.type,
                customerId: newAccount.customerId
            });
            showMessage(`✅ Account ${newAccount.accountId} added and linked to customer!`);
            setNewAccount({ accountId: '', balance: '', type: 'checking', customerId: '' });
            await loadAccounts();
        } catch (error) {
            console.error('Error:', error);
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ==================== ADD TRANSACTION (FIXED) ====================
    const addTransaction = async () => {
        if (!newTransaction.transactionId || !newTransaction.amount || !newTransaction.fromAccountId || !newTransaction.toAccountId) {
            showMessage('Please fill all required fields', 'error');
            return;
        }
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        try {
            await session.run(`
                MATCH (from:Account {accountId: $fromAccountId})
                MATCH (to:Account {accountId: $toAccountId})
                CREATE (t:Transaction {
                    transactionId: $transactionId,
                    amount: toFloat($amount),
                    timestamp: datetime(),
                    type: $type,
                    status: 'completed',
                    riskFlag: $riskFlag
                })
                CREATE (t)-[:FROM_ACCOUNT {balanceBefore: from.balance}]->(from)
                CREATE (t)-[:TO_ACCOUNT {balanceAfter: to.balance}]->(to)
                SET from.balance = from.balance - toFloat($amount),
                    to.balance = to.balance + toFloat($amount)
            `, {
                transactionId: newTransaction.transactionId,
                amount: newTransaction.amount,
                type: newTransaction.type,
                fromAccountId: newTransaction.fromAccountId,
                toAccountId: newTransaction.toAccountId,
                riskFlag: newTransaction.riskFlag
            });
            showMessage(`✅ Transaction ${newTransaction.transactionId} added! Amount: $${newTransaction.amount} ${newTransaction.riskFlag ? '⚠️ FLAGGED' : ''}`);
            setNewTransaction({ transactionId: '', amount: '', type: 'wire', fromAccountId: '', toAccountId: '', riskFlag: false });
        } catch (error) {
            console.error('Error:', error);
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ==================== ADD DEVICE (FIXED) ====================
    const addDevice = async () => {
        if (!newDevice.deviceId || !newDevice.customerId) {
            showMessage('Please enter Device ID and select a customer', 'error');
            return;
        }
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        try {
            // Check if device already exists
            const existing = await session.run(`MATCH (d:Device {deviceId: $deviceId}) RETURN d`, { deviceId: newDevice.deviceId });
            
            if (existing.records.length > 0) {
                // Link existing device to customer
                await session.run(`
                    MATCH (c:Customer {customerId: $customerId})
                    MATCH (d:Device {deviceId: $deviceId})
                    CREATE (c)-[:USED_DEVICE {lastUsed: datetime()}]->(d)
                `, {
                    deviceId: newDevice.deviceId,
                    customerId: newDevice.customerId
                });
                showMessage(`✅ Existing device ${newDevice.deviceId} linked to customer!`);
            } else {
                // Create new device and link
                await session.run(`
                    MATCH (c:Customer {customerId: $customerId})
                    CREATE (d:Device {
                        deviceId: $deviceId,
                        deviceType: $deviceType,
                        isBlacklisted: $isBlacklisted,
                        createdAt: datetime()
                    })
                    CREATE (c)-[:USED_DEVICE {lastUsed: datetime()}]->(d)
                `, {
                    deviceId: newDevice.deviceId,
                    deviceType: newDevice.deviceType,
                    isBlacklisted: newDevice.isBlacklisted,
                    customerId: newDevice.customerId
                });
                showMessage(`✅ New device ${newDevice.deviceId} created and linked to customer!`);
            }
            setNewDevice({ deviceId: '', deviceType: 'mobile', customerId: '', isBlacklisted: false });
        } catch (error) {
            console.error('Error:', error);
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    const formStyles = {
        container: { background: 'white', borderRadius: '15px', padding: '25px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
        input: { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px' },
        label: { display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '13px', color: '#333' },
        button: { padding: '12px 24px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }
    };

    return (
        <div>
            <h2 style={{ marginBottom: '20px' }}>📝 Data Entry Panel</h2>
            <p style={{ marginBottom: '20px', color: '#6c757d' }}>Add your own customers, accounts, transactions, and devices directly to Neo4j</p>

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

            {/* Form Type Selector */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {[
                    { id: 'customer', name: '👤 Add Customer', color: '#28a745' },
                    { id: 'account', name: '💰 Add Account', color: '#17a2b8' },
                    { id: 'transaction', name: '🔄 Add Transaction', color: '#fd7e14' },
                    { id: 'device', name: '📱 Add Device', color: '#6f42c1' }
                ].map(form => (
                    <button
                        key={form.id}
                        onClick={() => setActiveForm(form.id)}
                        style={{
                            ...formStyles.button,
                            backgroundColor: activeForm === form.id ? form.color : '#e9ecef',
                            color: activeForm === form.id ? 'white' : '#495057'
                        }}
                    >
                        {form.name}
                    </button>
                ))}
            </div>

            {/* Add Customer Form */}
            {activeForm === 'customer' && (
                <div style={formStyles.container}>
                    <h4 style={{ marginBottom: '20px', color: '#28a745' }}>👤 Add New Customer</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
                        <div>
                            <label style={formStyles.label}>Customer ID *</label>
                            <input style={formStyles.input} placeholder="e.g., C011" value={newCustomer.customerId} onChange={(e) => setNewCustomer({...newCustomer, customerId: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Full Name *</label>
                            <input style={formStyles.input} placeholder="e.g., John Doe" value={newCustomer.name} onChange={(e) => setNewCustomer({...newCustomer, name: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Email</label>
                            <input style={formStyles.input} placeholder="e.g., john@email.com" value={newCustomer.email} onChange={(e) => setNewCustomer({...newCustomer, email: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Phone</label>
                            <input style={formStyles.input} placeholder="e.g., +1234567890" value={newCustomer.phone} onChange={(e) => setNewCustomer({...newCustomer, phone: e.target.value})} />
                        </div>
                    </div>
                    <button onClick={addCustomer} disabled={loading} style={{ ...formStyles.button, backgroundColor: '#28a745', color: 'white', marginTop: '20px' }}>
                        {loading ? 'Adding...' : '➕ Add Customer'}
                    </button>
                </div>
            )}

            {/* Add Account Form */}
            {activeForm === 'account' && (
                <div style={formStyles.container}>
                    <h4 style={{ marginBottom: '20px', color: '#17a2b8' }}>💰 Add New Account</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
                        <div>
                            <label style={formStyles.label}>Account ID *</label>
                            <input style={formStyles.input} placeholder="e.g., ACC2001" value={newAccount.accountId} onChange={(e) => setNewAccount({...newAccount, accountId: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Initial Balance *</label>
                            <input type="number" style={formStyles.input} placeholder="e.g., 5000" value={newAccount.balance} onChange={(e) => setNewAccount({...newAccount, balance: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Account Type</label>
                            <select style={formStyles.input} value={newAccount.type} onChange={(e) => setNewAccount({...newAccount, type: e.target.value})}>
                                <option value="checking">Checking</option>
                                <option value="savings">Savings</option>
                                <option value="business">Business</option>
                            </select>
                        </div>
                        <div>
                            <label style={formStyles.label}>Customer Owner *</label>
                            <select style={formStyles.input} value={newAccount.customerId} onChange={(e) => setNewAccount({...newAccount, customerId: e.target.value})}>
                                <option value="">Select Customer</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
                            </select>
                        </div>
                    </div>
                    <button onClick={addAccount} disabled={loading} style={{ ...formStyles.button, backgroundColor: '#17a2b8', color: 'white', marginTop: '20px' }}>
                        {loading ? 'Adding...' : '➕ Add Account'}
                    </button>
                </div>
            )}

            {/* Add Transaction Form */}
            {activeForm === 'transaction' && (
                <div style={formStyles.container}>
                    <h4 style={{ marginBottom: '20px', color: '#fd7e14' }}>🔄 Add Transaction</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
                        <div>
                            <label style={formStyles.label}>Transaction ID *</label>
                            <input style={formStyles.input} placeholder="e.g., TX2001" value={newTransaction.transactionId} onChange={(e) => setNewTransaction({...newTransaction, transactionId: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Amount *</label>
                            <input type="number" style={formStyles.input} placeholder="e.g., 10000" value={newTransaction.amount} onChange={(e) => setNewTransaction({...newTransaction, amount: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Transaction Type</label>
                            <select style={formStyles.input} value={newTransaction.type} onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value})}>
                                <option value="wire">Wire Transfer</option>
                                <option value="ach">ACH Transfer</option>
                                <option value="pos">POS Purchase</option>
                            </select>
                        </div>
                        <div>
                            <label style={formStyles.label}>From Account *</label>
                            <select style={formStyles.input} value={newTransaction.fromAccountId} onChange={(e) => setNewTransaction({...newTransaction, fromAccountId: e.target.value})}>
                                <option value="">Select Account</option>
                                {accounts.map(a => <option key={a.id} value={a.id}>{a.id}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={formStyles.label}>To Account *</label>
                            <select style={formStyles.input} value={newTransaction.toAccountId} onChange={(e) => setNewTransaction({...newTransaction, toAccountId: e.target.value})}>
                                <option value="">Select Account</option>
                                {accounts.map(a => <option key={a.id} value={a.id}>{a.id}</option>)}
                            </select>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <label style={formStyles.label}>Flag as Suspicious?</label>
                            <input type="checkbox" checked={newTransaction.riskFlag} onChange={(e) => setNewTransaction({...newTransaction, riskFlag: e.target.checked})} style={{ width: '20px', height: '20px' }} />
                            <span style={{ color: '#dc3545', fontSize: '12px' }}>⚠️ Will appear in flagged transactions</span>
                        </div>
                    </div>
                    <button onClick={addTransaction} disabled={loading} style={{ ...formStyles.button, backgroundColor: '#fd7e14', color: 'white', marginTop: '20px' }}>
                        {loading ? 'Adding...' : '➕ Add Transaction'}
                    </button>
                </div>
            )}

            {/* Add Device Form */}
            {activeForm === 'device' && (
                <div style={formStyles.container}>
                    <h4 style={{ marginBottom: '20px', color: '#6f42c1' }}>📱 Add Device & Link to Customer</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
                        <div>
                            <label style={formStyles.label}>Device ID *</label>
                            <input style={formStyles.input} placeholder="e.g., DEV_MYPHONE" value={newDevice.deviceId} onChange={(e) => setNewDevice({...newDevice, deviceId: e.target.value})} />
                        </div>
                        <div>
                            <label style={formStyles.label}>Device Type</label>
                            <select style={formStyles.input} value={newDevice.deviceType} onChange={(e) => setNewDevice({...newDevice, deviceType: e.target.value})}>
                                <option value="mobile">Mobile Phone</option>
                                <option value="desktop">Desktop Computer</option>
                                <option value="tablet">Tablet</option>
                                <option value="laptop">Laptop</option>
                            </select>
                        </div>
                        <div>
                            <label style={formStyles.label}>Customer (User) *</label>
                            <select style={formStyles.input} value={newDevice.customerId} onChange={(e) => setNewDevice({...newDevice, customerId: e.target.value})}>
                                <option value="">Select Customer</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
                            </select>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <label style={formStyles.label}>Blacklist Device?</label>
                            <input type="checkbox" checked={newDevice.isBlacklisted} onChange={(e) => setNewDevice({...newDevice, isBlacklisted: e.target.checked})} style={{ width: '20px', height: '20px' }} />
                            <span style={{ color: '#dc3545', fontSize: '12px' }}>🚫 Will flag all transactions from this device</span>
                        </div>
                    </div>
                    <button onClick={addDevice} disabled={loading} style={{ ...formStyles.button, backgroundColor: '#6f42c1', color: 'white', marginTop: '20px' }}>
                        {loading ? 'Adding...' : '➕ Add Device & Link'}
                    </button>
                </div>
            )}

            {/* Quick Tips */}
            <div style={{ marginTop: '30px', background: '#e9ecef', padding: '20px', borderRadius: '15px' }}>
                <h5>💡 Quick Tips for Testing</h5>
                <ul style={{ marginTop: '10px', lineHeight: '1.8' }}>
                    <li><strong>Create a fraud scenario:</strong> Add a Customer → Add an Account → Add a Device → Link the same device to multiple customers</li>
                    <li><strong>Test high-frequency detection:</strong> Add multiple transactions between same accounts within minutes</li>
                    <li><strong>Test large transaction flagging:</strong> Add a transaction over $10,000 and check the "Flag as Suspicious" box</li>
                    <li><strong>Check results:</strong> Go to <strong>Alerts</strong> page to see your fraud detections</li>
                </ul>
            </div>
        </div>
    );
}

export default DataEntry;