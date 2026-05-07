// src/testNeo4j.js
const neo4j = require('neo4j-driver');

async function testConnection() {
    const URI = 'neo4j://127.0.0.1:7687';
    const USER = 'neo4j';
    const PASSWORD = 'test1234'; // Make sure this is correct!
    
    const driver = neo4j.driver(URI, neo4j.auth.basic(USER, PASSWORD));
    
    try {
        await driver.verifyConnectivity();
        console.log('✅ Successfully connected to Neo4j!');
        
        // Test query
        const session = driver.session();
        const result = await session.run('MATCH (c:Customer) RETURN count(c) as count');
        console.log('Number of customers in database:', result.records[0].get('count'));
        
        await session.close();
    } catch (error) {
        console.error('❌ Connection failed:', error.message);
    } finally {
        await driver.close();
    }
}

testConnection();