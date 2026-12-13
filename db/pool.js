'use strict';

const oracledb = require('oracledb');

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [oracledb.CLOB];

const DB_CONFIG = {
  user: process.env.ORACLE_USER || 'MHIT',
  password: process.env.ORACLE_PASSWORD || '615260',
  connectString: process.env.ORACLE_CONNECT || 'localhost:1521/XEPDB1'
};

let pool;

async function initPool() {
  if (!pool) {
    pool = await oracledb.createPool({
      ...DB_CONFIG,
      poolMin: 1,
      poolMax: 8,
      poolIncrement: 1
    });
  }
  return pool;
}

async function getConnection() {
  if (!pool) await initPool();
  return pool.getConnection();
}

async function closePool() {
  if (pool) {
    await pool.close(10);
    pool = undefined;
  }
}

module.exports = { initPool, getConnection, closePool, DB_CONFIG };
