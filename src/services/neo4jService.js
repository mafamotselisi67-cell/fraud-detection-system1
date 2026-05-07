// src/services/neo4jService.js
const neo4j = require('neo4j-driver');

const URI = 'neo4j://127.0.0.1:7687';
const USER = 'neo4j';
const PASSWORD = 'test1234';

let driver = null;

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

const getDriver = async () => {
    if (!driver) {
        driver = neo4j.driver(URI, neo4j.auth.basic(USER, PASSWORD));
        await driver.verifyConnectivity();
        console.log('✅ Neo4j connected');
    }
    return driver;
};

// ================= BASIC QUERIES =================

const getAllCustomers = async () => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH (c:Customer)
            OPTIONAL MATCH (c)-[:OWNS]->(a:Account)
            RETURN c.customerId as customerId, 
                   c.name as name, 
                   COALESCE(c.riskScore, 0) as riskScore,
                   COUNT(a) as accountCount
        `);

        return result.records.map(r => ({
            customerId: r.get('customerId'),
            name: r.get('name'),
            riskScore: toNumber(r.get('riskScore')),
            accountCount: toNumber(r.get('accountCount'))
        }));
    } catch (error) {
        console.error('Error in getAllCustomers:', error);
        return [];
    } finally {
        await session.close();
    }
};

const getFlaggedTransactions = async () => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH (t:Transaction {riskFlag: true})
            OPTIONAL MATCH (t)-[:FROM_ACCOUNT]->(fa)<-[:OWNS]-(fc:Customer)
            OPTIONAL MATCH (t)-[:TO_ACCOUNT]->(ta)<-[:OWNS]-(tc:Customer)
            RETURN t.transactionId as transactionId,
                   t.amount as amount,
                   t.type as type,
                   fc.name as fromCustomer,
                   tc.name as toCustomer,
                   t.timestamp as timestamp
            ORDER BY t.timestamp DESC
        `);

        return result.records.map(r => ({
            transactionId: r.get('transactionId'),
            amount: toNumber(r.get('amount')),
            type: r.get('type'),
            fromCustomer: r.get('fromCustomer'),
            toCustomer: r.get('toCustomer'),
            timestamp: r.get('timestamp')
        }));
    } catch (error) {
        console.error('Error in getFlaggedTransactions:', error);
        return [];
    } finally {
        await session.close();
    }
};

const getSharedDevices = async () => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH (c1:Customer)-[:USED_DEVICE]->(d:Device)<-[:USED_DEVICE]-(c2:Customer)
            WHERE c1 <> c2
            RETURN d.deviceId as deviceId,
                   d.deviceType as deviceType,
                   collect(DISTINCT c1.name) as customers,
                   count(DISTINCT c1) as customerCount
        `);

        return result.records.map(r => ({
            deviceId: r.get('deviceId'),
            deviceType: r.get('deviceType'),
            customers: r.get('customers'),
            customerCount: toNumber(r.get('customerCount'))
        }));
    } catch (error) {
        console.error('Error in getSharedDevices:', error);
        return [];
    } finally {
        await session.close();
    }
};

const getHighFrequencyTransactions = async () => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH (t:Transaction)-[:FROM_ACCOUNT]->(f:Account)<-[:OWNS]-(fc:Customer)
            MATCH (t)-[:TO_ACCOUNT]->(to:Account)<-[:OWNS]-(tc:Customer)
            WHERE t.timestamp > datetime() - duration('PT24H')
            WITH fc, tc, count(t) as txCount
            WHERE txCount > 3
            RETURN fc.name as fromCustomer, 
                   tc.name as toCustomer, 
                   txCount as transactionCount
        `);

        return result.records.map(r => ({
            fromCustomer: r.get('fromCustomer'),
            toCustomer: r.get('toCustomer'),
            transactionCount: toNumber(r.get('transactionCount'))
        }));
    } catch (error) {
        console.error('Error in getHighFrequencyTransactions:', error);
        return [];
    } finally {
        await session.close();
    }
};

// ================= ADVANCED QUERIES =================

const detectFraudRings = async () => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH path = (c1:Customer)-[:OWNS]->(:Account)<-[:FROM_ACCOUNT|TO_ACCOUNT]-(:Transaction)-[:FROM_ACCOUNT|TO_ACCOUNT]->(:Account)<-[:OWNS]-(c2:Customer)
            WHERE c1 <> c2
            RETURN DISTINCT c1.name as from, c2.name as to
            LIMIT 20
        `);

        return result.records.map(r => ({
            from: r.get('from'),
            to: r.get('to'),
            depth: 2
        }));
    } catch (error) {
        console.error('Error in detectFraudRings:', error);
        return [];
    } finally {
        await session.close();
    }
};

const detectLocationAnomalies = async () => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH (c:Customer)-[:OWNS]->(a:Account)
            MATCH (a)<-[:FROM_ACCOUNT]-(t:Transaction)
            MATCH (t)-[:AT_LOCATION]->(l:Location)
            WITH c, collect(DISTINCT l.country) as countries
            WHERE size(countries) > 1
            RETURN c.name as customer, countries
        `);
        
        console.log('Location anomalies found:', result.records.length);
        
        return result.records.map(r => ({
            customer: r.get('customer'),
            countries: r.get('countries')
        }));
    } catch (error) {
        console.error('Error in detectLocationAnomalies:', error);
        return [];
    } finally {
        await session.close();
    }
};

const flagSuspiciousAccounts = async () => {
    const session = (await getDriver()).session();
    try {
        await session.run(`
            MATCH (a:Account)<-[:FROM_ACCOUNT]-(t:Transaction)
            WITH a, COUNT(t) as txCount
            WHERE txCount > 5
            SET a.isSuspicious = true
        `);

        const result = await session.run(`
            MATCH (a:Account {isSuspicious: true})<-[:OWNS]-(c:Customer)
            RETURN c.name as customer, COUNT(a) as accountCount
        `);

        return result.records.map(r => ({
            customer: r.get('customer'),
            accountCount: toNumber(r.get('accountCount'))
        }));
    } catch (error) {
        console.error('Error in flagSuspiciousAccounts:', error);
        return [];
    } finally {
        await session.close();
    }
};

const updateAdvancedRiskScore = async (customerId) => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH (c:Customer {customerId: $customerId})
            OPTIONAL MATCH (c)-[:OWNS]->(a:Account)
            OPTIONAL MATCH (a)<-[:FROM_ACCOUNT|TO_ACCOUNT]-(t:Transaction)
            WHERE t.timestamp > datetime() - duration('P7D')
            OPTIONAL MATCH (c)-[:USED_DEVICE]->(d:Device)
            
            WITH c,
                 COUNT(DISTINCT a) as accountCount,
                 COUNT(t) as txCount,
                 COALESCE(AVG(t.amount), 0) as avgAmount,
                 COUNT(DISTINCT d) as deviceCount

            SET c.riskScore =
                (CASE WHEN accountCount > 2 THEN 0.2 ELSE 0 END) +
                (CASE WHEN txCount > 10 THEN 0.3 ELSE 0 END) +
                (CASE WHEN avgAmount > 10000 THEN 0.3 ELSE 0 END) +
                (CASE WHEN deviceCount > 1 THEN 0.2 ELSE 0 END)

            RETURN c.riskScore as riskScore,
                   accountCount,
                   txCount,
                   avgAmount,
                   deviceCount
        `, { customerId });

        if (result.records.length === 0) {
            return { riskScore: 0, accountCount: 0, txCount: 0, avgAmount: 0, deviceCount: 0 };
        }

        const record = result.records[0];
        return {
            riskScore: toNumber(record.get('riskScore')),
            accountCount: toNumber(record.get('accountCount')),
            txCount: toNumber(record.get('txCount')),
            avgAmount: toNumber(record.get('avgAmount')),
            deviceCount: toNumber(record.get('deviceCount'))
        };
    } catch (error) {
        console.error('Error in updateAdvancedRiskScore:', error);
        return { riskScore: 0, accountCount: 0, txCount: 0, avgAmount: 0, deviceCount: 0 };
    } finally {
        await session.close();
    }
};

const getDashboardSummary = async () => {
    const session = (await getDriver()).session();
    try {
        const result = await session.run(`
            MATCH (t:Transaction)
            RETURN count(t) as totalTransactions,
                   sum(CASE WHEN t.riskFlag = true THEN 1 ELSE 0 END) as flaggedTransactions,
                   sum(CASE WHEN t.riskFlag = true THEN t.amount ELSE 0 END) as totalRiskAmount
        `);

        const record = result.records[0];
        return {
            totalTransactions: toNumber(record.get('totalTransactions')),
            flaggedTransactions: toNumber(record.get('flaggedTransactions')),
            totalRiskAmount: toNumber(record.get('totalRiskAmount'))
        };
    } catch (error) {
        console.error('Error in getDashboardSummary:', error);
        return {
            totalTransactions: 0,
            flaggedTransactions: 0,
            totalRiskAmount: 0
        };
    } finally {
        await session.close();
    }
};

const closeDriver = async () => {
    if (driver) {
        await driver.close();
        driver = null;
        console.log('🔌 Neo4j driver closed');
    }
};

// ================= EXPORTS =================

module.exports = {
    // Connection functions
    getDriver,
    initDriver: getDriver,
    closeDriver,
    
    // Basic queries
    getAllCustomers,
    getFlaggedTransactions,
    getSharedDevices,
    getHighFrequencyTransactions,
    getDashboardSummary,
    
    // Advanced queries
    detectFraudRings,
    detectLocationAnomalies,
    flagSuspiciousAccounts,
    updateAdvancedRiskScore
};