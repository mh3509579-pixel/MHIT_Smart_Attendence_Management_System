'use strict';

const oracledb = require('oracledb');
const { walletOptions } = require('./pool');

function env(name, fallback) {
  const v = process.env[name];
  return (v === undefined || v === '') ? fallback : v;
}

const CONNECT = env('ORACLE_CONNECT', 'localhost:1521/XEPDB1');

const APP_USER = env('ORACLE_USER', 'MHIT');
const APP_PASS = env('ORACLE_PASSWORD', '615260');

const CREATE_USER = env('ORACLE_CREATE_USER', 'true').toLowerCase() !== 'false';
const ADMIN_USER = env('ORACLE_ADMIN_USER', 'SYSTEM');
const ADMIN_PASS = env('ORACLE_ADMIN_PASSWORD', '615260');
const QUOTA_TABLESPACE = env('ORACLE_QUOTA_TABLESPACE', 'USERS');

const DDL = [
  `CREATE TABLE STUDENTS (
     STUDENT_PK     NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     STUDENT_ID     VARCHAR2(50),
     NAME           VARCHAR2(200),
     DAY_NAME       VARCHAR2(60),
     TIME_SLOT      VARCHAR2(60),
     SUBJECT        VARCHAR2(150),
     GENDER         VARCHAR2(20),
     CONTACT        VARCHAR2(60)
   )`,
  `CREATE INDEX IX_STUDENTS_SID ON STUDENTS (STUDENT_ID)`,

  `CREATE TABLE CLASSES (
     CLASS_PK       NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     CLASS_NAME     VARCHAR2(200),
     TOTAL_STUDENTS VARCHAR2(20),
     TIME_SLOT      VARCHAR2(60),
     DAY_NAME       VARCHAR2(60),
     SESSION_NAME   VARCHAR2(80),
     ROOM           VARCHAR2(60),
     TRAINER        VARCHAR2(150),
     GENDER         VARCHAR2(20)
   )`,

  `CREATE TABLE TIMETABLE (
     SLOT_PK        NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     SLOT_ID        VARCHAR2(100),
     SUBJECT        VARCHAR2(150),
     SUBJECT_CODE   VARCHAR2(60),
     TRAINER        VARCHAR2(150),
     CLASS_NAME     VARCHAR2(200),
     DAY_NAME       VARCHAR2(60),
     TIME_SLOT      VARCHAR2(60),
     ROOM           VARCHAR2(60),
     STATUS         VARCHAR2(40),
     DELETED_AT     VARCHAR2(40)
   )`,

  `CREATE TABLE STUDY_SESSIONS (
     SESSION_ID     VARCHAR2(100) PRIMARY KEY,
     NAME           VARCHAR2(200),
     DURATION       VARCHAR2(80),
     START_MONTH    VARCHAR2(60),
     END_MONTH      VARCHAR2(60),
     STATUS         VARCHAR2(30)
   )`,

  `CREATE TABLE ATTENDANCE_SESSIONS (
     ATT_ID         VARCHAR2(100) PRIMARY KEY,
     SESSION_DATE   VARCHAR2(30),
     DAY_KEY        VARCHAR2(60),
     BLOCK_NAME     VARCHAR2(60),
     TIME_SLOT      VARCHAR2(60),
     CLASS_NAME     VARCHAR2(200),
     TRAINER        VARCHAR2(150)
   )`,

  `CREATE TABLE ATTENDANCE_RECORDS (
     ATT_ID         VARCHAR2(100),
     STUDENT_ID     VARCHAR2(50),
     STATUS         CHAR(1),
     CONSTRAINT PK_ATT_RECORDS PRIMARY KEY (ATT_ID, STUDENT_ID),
     CONSTRAINT FK_ATT_RECORDS_SESSION FOREIGN KEY (ATT_ID)
        REFERENCES ATTENDANCE_SESSIONS (ATT_ID) ON DELETE CASCADE
   )`,

  `CREATE TABLE TRASH (
     TRASH_PK       NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     ITEM_TYPE      VARCHAR2(30),
     ITEM_NAME      VARCHAR2(300),
     DELETED_AT     VARCHAR2(40),
     SORT_ORDER     NUMBER,
     PAYLOAD        CLOB
   )`
];

async function connect(user, password) {
  return oracledb.getConnection(Object.assign({
    user: user,
    password: password,
    connectString: CONNECT
  }, walletOptions()));
}

async function ensureUser() {
  const conn = await connect(ADMIN_USER, ADMIN_PASS);
  try {
    const exists = await conn.execute(
      `SELECT 1 FROM all_users WHERE username = :u`,
      { u: APP_USER.toUpperCase() }
    );
    if (!exists.rows || exists.rows.length === 0) {
      await conn.execute(`CREATE USER ${APP_USER} IDENTIFIED BY "${APP_PASS}"`);
      await conn.execute(`GRANT CONNECT, RESOURCE TO ${APP_USER}`);
      await conn.execute(`ALTER USER ${APP_USER} QUOTA UNLIMITED ON ${QUOTA_TABLESPACE}`);
      console.log(`Created user ${APP_USER} (quota on ${QUOTA_TABLESPACE}).`);
    } else {
      console.log(`User ${APP_USER} already exists.`);
    }
    await conn.commit();
  } finally {
    await conn.close();
  }
}

async function createTables() {
  const conn = await connect(APP_USER, APP_PASS);
  try {
    for (const ddl of DDL) {
      const objName = (ddl.match(/CREATE (?:TABLE|INDEX)\s+(\w+)/i) || [])[1] || '?';
      try {
        await conn.execute(ddl);
        console.log(`  + ${objName} created`);
      } catch (e) {
        if (e.errorNum === 955) {
          console.log(`  = ${objName} already exists`);
        } else {
          throw e;
        }
      }
    }
    await conn.commit();
  } finally {
    await conn.close();
  }
}

(async () => {
  try {
    console.log(`Target database: ${CONNECT}`);
    if (CREATE_USER) {
      console.log(`Creating/checking schema user ${APP_USER}...`);
      await ensureUser();
    } else {
      console.log(`Skipping user creation; using existing schema ${APP_USER}.`);
    }
    console.log(`Creating tables in schema ${APP_USER}...`);
    await createTables();
    console.log('Database initialization complete.');
  } catch (e) {
    console.error('Init failed:', e.message);
    process.exitCode = 1;
  }
})();
