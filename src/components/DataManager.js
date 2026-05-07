// src/components/DataManager.js
import React, { useState } from 'react';

const { getDriver } = require('../services/neo4jService');

function DataManager({ onDataAdded }) {
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [messageType, setMessageType] = useState('success');

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
        setTimeout(() => setMessage(null), 5000);
        if (onDataAdded && type === 'success') onDataAdded();
    };

    // ========== SCENARIO 1: Add Shared Device (Mule Account) ==========
    const addSharedDeviceScenario = async () => {
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        
        try {
            // Create two customers and a shared device
            await session.run(`
                CREATE (c_new1:Customer {customerId: 'C_MULE1', name: 'Mule Account 1', email: 'mule1@test.com', riskScore: 0.0})
                CREATE (c_new2:Customer {customerId: 'C_MULE2', name: 'Mule Account 2', email: 'mule2@test.com', riskScore: 0.0})
                CREATE (d_new:Device {deviceId: 'DEV_MULE', deviceType: 'mobile', isBlacklisted: false})
                CREATE (c_new1)-[:USED_DEVICE {lastUsed: datetime()}]->(d_new)
                CREATE (c_new2)-[:USED_DEVICE {lastUsed: datetime()}]->(d_new)
            `);
            showMessage('✅ Added Shared Device Scenario: 2 customers sharing DEV_MULE', 'success');
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ========== SCENARIO 2: Add High Frequency Transactions ==========
    const addHighFrequencyScenario = async () => {
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        
        try {
            // Create accounts and customers
            await session.run(`
                CREATE (c_sender:Customer {customerId: 'C_HFREQ1', name: 'High Frequency Sender', email: 'hfsender@test.com', riskScore: 0.0})
                CREATE (c_receiver:Customer {customerId: 'C_HFREQ2', name: 'High Frequency Receiver', email: 'hfreceiver@test.com', riskScore: 0.0})
                CREATE (a_sender:Account {accountId: 'ACC_HFREQ1', balance: 50000})
                CREATE (a_receiver:Account {accountId: 'ACC_HFREQ2', balance: 1000})
                CREATE (c_sender)-[:OWNS]->(a_sender)
                CREATE (c_receiver)-[:OWNS]->(a_receiver)
            `);
            
            // Create 7 rapid transactions
            for (let i = 1; i <= 7; i++) {
                await session.run(`
                    MATCH (a_sender:Account {accountId: 'ACC_HFREQ1'})
                    MATCH (a_receiver:Account {accountId: 'ACC_HFREQ2'})
                    CREATE (t:Transaction {
                        transactionId: 'TX_HFREQ_${i}',
                        amount: 2500,
                        timestamp: datetime() - duration({minutes: ${i * 5}}),
                        type: 'wire',
                        status: 'completed',
                        riskFlag: ${i === 7 ? 'true' : 'false'}
                    })
                    CREATE (t)-[:FROM_ACCOUNT]->(a_sender)
                    CREATE (t)-[:TO_ACCOUNT]->(a_receiver)
                `);
            }
            
            showMessage('✅ Added High Frequency Scenario: 7 rapid transactions (last one flagged)', 'success');
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ========== SCENARIO 3: Add Large Suspicious Transaction ==========
    const addLargeTransactionScenario = async () => {
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        
        try {
            await session.run(`
                CREATE (c_large:Customer {customerId: 'C_LARGE1', name: 'Large Transaction Customer', email: 'large@test.com', riskScore: 0.0})
                CREATE (c_victim:Customer {customerId: 'C_VICTIM1', name: 'Victim Customer', email: 'victim@test.com', riskScore: 0.0})
                CREATE (a_large:Account {accountId: 'ACC_LARGE1', balance: 100000})
                CREATE (a_victim:Account {accountId: 'ACC_VICTIM1', balance: 5000})
                CREATE (c_large)-[:OWNS]->(a_large)
                CREATE (c_victim)-[:OWNS]->(a_victim)
                CREATE (t:Transaction {
                    transactionId: 'TX_LARGE_${Date.now()}',
                    amount: 25000,
                    timestamp: datetime(),
                    type: 'wire',
                    status: 'completed',
                    riskFlag: true
                })
                CREATE (t)-[:FROM_ACCOUNT]->(a_large)
                CREATE (t)-[:TO_ACCOUNT]->(a_victim)
            `);
            showMessage('✅ Added Large Suspicious Transaction: $25,000 flagged', 'success');
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ========== SCENARIO 4: Add Location Anomaly ==========
    const addLocationAnomalyScenario = async () => {
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        
        try {
            await session.run(`
                CREATE (c_loc:Customer {customerId: 'C_LOC1', name: 'Traveling Customer', email: 'travel@test.com', riskScore: 0.0})
                CREATE (a_loc:Account {accountId: 'ACC_LOC1', balance: 50000})
                CREATE (c_loc)-[:OWNS]->(a_loc)
                CREATE (l_usa:Location {locationId: 'LOC_USA', country: 'USA', city: 'New York'})
                CREATE (l_uk:Location {locationId: 'LOC_UK', country: 'UK', city: 'London'})
                CREATE (l_uae:Location {locationId: 'LOC_UAE', country: 'UAE', city: 'Dubai'})
                
                CREATE (t1:Transaction {transactionId: 'TX_LOC_1', amount: 5000, timestamp: datetime(), type: 'wire', riskFlag: true})
                CREATE (t2:Transaction {transactionId: 'TX_LOC_2', amount: 8000, timestamp: datetime(), type: 'ach', riskFlag: true})
                CREATE (t3:Transaction {transactionId: 'TX_LOC_3', amount: 3000, timestamp: datetime(), type: 'wire', riskFlag: true})
                
                CREATE (t1)-[:FROM_ACCOUNT]->(a_loc)
                CREATE (t1)-[:AT_LOCATION]->(l_usa)
                CREATE (t2)-[:FROM_ACCOUNT]->(a_loc)
                CREATE (t2)-[:AT_LOCATION]->(l_uk)
                CREATE (t3)-[:FROM_ACCOUNT]->(a_loc)
                CREATE (t3)-[:AT_LOCATION]->(l_uae)
            `);
            showMessage('✅ Added Location Anomaly: Transactions from 3 different countries', 'success');
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ========== SCENARIO 5: Add Complete Fraud Ring ==========
    const addFraudRingScenario = async () => {
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        
        try {
            await session.run(`
                // Create fraud ring members
                CREATE (c_ring1:Customer {customerId: 'C_RING1', name: 'Fraud Ring Member A', email: 'ring1@test.com', riskScore: 0.0})
                CREATE (c_ring2:Customer {customerId: 'C_RING2', name: 'Fraud Ring Member B', email: 'ring2@test.com', riskScore: 0.0})
                CREATE (c_ring3:Customer {customerId: 'C_RING3', name: 'Fraud Ring Member C', email: 'ring3@test.com', riskScore: 0.0})
                
                // Create accounts
                CREATE (a_ring1:Account {accountId: 'ACC_RING1', balance: 100000})
                CREATE (a_ring2:Account {accountId: 'ACC_RING2', balance: 50000})
                CREATE (a_ring3:Account {accountId: 'ACC_RING3', balance: 75000})
                
                CREATE (c_ring1)-[:OWNS]->(a_ring1)
                CREATE (c_ring2)-[:OWNS]->(a_ring2)
                CREATE (c_ring3)-[:OWNS]->(a_ring3)
                
                // Shared device for all ring members
                CREATE (d_ring:Device {deviceId: 'DEV_RING', deviceType: 'mobile', isBlacklisted: true})
                CREATE (c_ring1)-[:USED_DEVICE]->(d_ring)
                CREATE (c_ring2)-[:USED_DEVICE]->(d_ring)
                CREATE (c_ring3)-[:USED_DEVICE]->(d_ring)
                
                // Circular transactions
                CREATE (t_ring1:Transaction {transactionId: 'TX_RING1', amount: 15000, timestamp: datetime(), type: 'wire', riskFlag: true})
                CREATE (t_ring2:Transaction {transactionId: 'TX_RING2', amount: 12000, timestamp: datetime(), type: 'ach', riskFlag: true})
                CREATE (t_ring3:Transaction {transactionId: 'TX_RING3', amount: 18000, timestamp: datetime(), type: 'wire', riskFlag: true})
                
                CREATE (t_ring1)-[:FROM_ACCOUNT]->(a_ring1)
                CREATE (t_ring1)-[:TO_ACCOUNT]->(a_ring2)
                CREATE (t_ring2)-[:FROM_ACCOUNT]->(a_ring2)
                CREATE (t_ring2)-[:TO_ACCOUNT]->(a_ring3)
                CREATE (t_ring3)-[:FROM_ACCOUNT]->(a_ring3)
                CREATE (t_ring3)-[:TO_ACCOUNT]->(a_ring1)
            `);
            showMessage('✅ Added Complete Fraud Ring: 3 members with circular transactions', 'success');
        } catch (error) {
            showMessage('❌ Error: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    // ========== SCENARIO 6: Clear All Test Data ==========
    const clearTestData = async () => {
        setLoading(true);
        const driver = await getDriver();
        const session = driver.session();
        
        try {
            await session.run(`
                MATCH (n)
                WHERE n.customerId STARTS WITH 'C_MULE'
                   OR n.customerId STARTS WITH 'C_HFREQ'
                   OR n.customerId STARTS WITH 'C_LARGE'
                   OR n.customerId STARTS WITH 'C_VICTIM'
                   OR n.customerId STARTS WITH 'C_LOC'
                   OR n.customerId STARTS WITH 'C_RING'
                   OR n.deviceId IN ['DEV_MULE', 'DEV_RING']
                   OR n.accountId STARTS WITH 'ACC_HFREQ'
                   OR n.accountId STARTS WITH 'ACC_LARGE'
                   OR n.accountId STARTS WITH 'ACC_VICTIM'
                   OR n.accountId STARTS WITH 'ACC_LOC'
                   OR n.accountId STARTS WITH 'ACC_RING'
                   OR n.transactionId STARTS WITH 'TX_HFREQ'
                   OR n.transactionId STARTS WITH 'TX_LARGE'
                   OR n.transactionId STARTS WITH 'TX_LOC'
                   OR n.transactionId STARTS WITH 'TX_RING'
                DETACH DELETE n
            `);
            showMessage('✅ All test data cleared successfully', 'success');
        } catch (error) {
            showMessage('❌ Error clearing data: ' + error.message, 'error');
        } finally {
            await session.close();
            setLoading(false);
        }
    };

    const scenarios = [
        { id: 'shared', name: '📱 Shared Device', desc: '2 customers using same device (Mule Account)', color: '#ffc107', action: addSharedDeviceScenario },
        { id: 'highfreq', name: '🔄 High Frequency', desc: '7 rapid transactions in 30 mins', color: '#fd7e14', action: addHighFrequencyScenario },
        { id: 'large', name: '💰 Large Transaction', desc: '$25,000 suspicious wire transfer', color: '#dc3545', action: addLargeTransactionScenario },
        { id: 'location', name: '🌍 Location Anomaly', desc: 'Transactions from 3 countries', color: '#17a2b8', action: addLocationAnomalyScenario },
        { id: 'ring', name: '🔗 Fraud Ring', desc: '3 members + circular transactions', color: '#6f42c1', action: addFraudRingScenario }
    ];

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ 
                background: 'linear-gradient(135deg, #1a1a2e, #16213e)', 
                color: 'white', 
                padding: '20px', 
                borderRadius: '15px',
                marginBottom: '20px'
            }}>
                <h3>⚡ Fraud Scenario Generator</h3>
                <p>One-click test scenarios to populate Neo4j with fraud patterns</p>
            </div>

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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                {scenarios.map(scenario => (
                    <button
                        key={scenario.id}
                        onClick={scenario.action}
                        disabled={loading}
                        style={{
                            padding: '20px',
                            backgroundColor: scenario.color,
                            color: scenario.id === 'highfreq' || scenario.id === 'shared' ? 'black' : 'white',
                            border: 'none',
                            borderRadius: '12px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            textAlign: 'left',
                            transition: 'transform 0.2s',
                            opacity: loading ? 0.6 : 1
                        }}
                        onMouseEnter={(e) => {
                            if (!loading) e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                        }}
                    >
                        <div style={{ fontSize: '20px', marginBottom: '8px' }}>{scenario.name}</div>
                        <div style={{ fontSize: '13px', opacity: 0.9 }}>{scenario.desc}</div>
                    </button>
                ))}
            </div>

            <div style={{ display: 'flex', gap: '15px', marginTop: '20px', borderTop: '1px solid #ddd', paddingTop: '20px' }}>
                <button
                    onClick={clearTestData}
                    disabled={loading}
                    style={{
                        padding: '12px 24px',
                        backgroundColor: '#6c757d',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        flex: 1
                    }}
                >
                    🗑️ Clear All Test Data
                </button>
                <div style={{ flex: 2, fontSize: '12px', color: '#6c757d', display: 'flex', alignItems: 'center' }}>
                    ⚡ Test data is automatically detected by all fraud detection modules
                </div>
            </div>

            {loading && (
                <div style={{ textAlign: 'center', marginTop: '20px' }}>
                    <div className="spinner-border text-danger" role="status"></div>
                    <p>Adding data to Neo4j...</p>
                </div>
            )}
        </div>
    );
}

export default DataManager;