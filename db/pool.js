'use strict';

const oracledb = require('oracledb');

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [oracledb.CLOB];

function env(name, fallback) {
  const v = process.env[name];
  return (v === undefined || v === '') ? fallback : v;
}

const DB_CONFIG = {
  user: env('ORACLE_USER', 'MHIT'),
  password: env('ORACLE_PASSWORD', '615260'),
  connectString: env('ORACLE_CONNECT', 'localhost:1521/XEPDB1')
};

function walletOptions() {
  const o = {};
  const configDir = env('ORACLE_CONFIG_DIR', env('TNS_ADMIN', undefined));
  if (configDir) o.configDir = configDir;
  const walletPassword = env('ORACLE_WALLET_PASSWORD', undefined);
  if (walletPassword) o.walletPassword = walletPassword;
  return o;
}

function withWallet(opts) {
  return Object.assign({}, opts, walletOptions());
}

let pool;

async function initPool() {
  if (!pool) {
    pool = await oracledb.createPool(withWallet(Object.assign({}, DB_CONFIG, {
      poolMin: 1,
      poolMax: 8,
      poolIncrement: 1
    })));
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

module.exports = { initPool, getConnection, closePool, DB_CONFIG, walletOptions, withWallet };
