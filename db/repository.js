'use strict';

const { getConnection } = require('./pool');

const s = (v) => (v === undefined ? null : v);

function classifyTrash(item) {
  if (item && item.type === 'class') return 'class';
  if (item && item.subjectCode !== undefined) return 'timetable';
  return 'student';
}

const READERS = {
  students: async (conn) => {
    const r = await conn.execute(
      `SELECT STUDENT_ID, NAME, DAY_NAME, TIME_SLOT, SUBJECT, GENDER, CONTACT
         FROM STUDENTS ORDER BY STUDENT_PK`);
    return r.rows.map((x) => ({
      name: x.NAME, id: x.STUDENT_ID, day: x.DAY_NAME, time: x.TIME_SLOT,
      subject: x.SUBJECT, gender: x.GENDER, contact: x.CONTACT
    }));
  },

  classes: async (conn) => {
    const r = await conn.execute(
      `SELECT CLASS_NAME, TOTAL_STUDENTS, TIME_SLOT, DAY_NAME, SESSION_NAME, ROOM, TRAINER, GENDER
         FROM CLASSES ORDER BY CLASS_PK`);
    return r.rows.map((x) => ({
      name: x.CLASS_NAME, totalStudents: x.TOTAL_STUDENTS, time: x.TIME_SLOT,
      day: x.DAY_NAME, session: x.SESSION_NAME, room: x.ROOM,
      trainer: x.TRAINER, gender: x.GENDER
    }));
  },

  timetable: async (conn) => {
    const r = await conn.execute(
      `SELECT SLOT_ID, SUBJECT, SUBJECT_CODE, TRAINER, CLASS_NAME, DAY_NAME,
              TIME_SLOT, ROOM, STATUS, DELETED_AT
         FROM TIMETABLE ORDER BY SLOT_PK`);
    return r.rows.map((x) => {
      const o = {
        id: x.SLOT_ID, subject: x.SUBJECT, subjectCode: x.SUBJECT_CODE,
        trainer: x.TRAINER, 'class': x.CLASS_NAME, day: x.DAY_NAME,
        time: x.TIME_SLOT, room: x.ROOM, status: x.STATUS
      };
      if (x.DELETED_AT) o.deletedAt = x.DELETED_AT;
      return o;
    });
  },

  studySessions: async (conn) => {
    const r = await conn.execute(
      `SELECT SESSION_ID, NAME, DURATION, START_MONTH, END_MONTH, STATUS
         FROM STUDY_SESSIONS ORDER BY SESSION_ID`);
    return r.rows.map((x) => ({
      id: x.SESSION_ID, name: x.NAME, duration: x.DURATION,
      startMonth: x.START_MONTH, endMonth: x.END_MONTH, status: x.STATUS
    }));
  },

  attendanceSessions: async (conn) => {
    const sess = await conn.execute(
      `SELECT ATT_ID, SESSION_DATE, DAY_KEY, BLOCK_NAME, TIME_SLOT, CLASS_NAME, TRAINER
         FROM ATTENDANCE_SESSIONS ORDER BY ATT_ID`);
    const recs = await conn.execute(
      `SELECT ATT_ID, STUDENT_ID, STATUS FROM ATTENDANCE_RECORDS`);
    const bySession = {};
    for (const r of recs.rows) {
      (bySession[r.ATT_ID] = bySession[r.ATT_ID] || {})[r.STUDENT_ID] = r.STATUS;
    }
    return sess.rows.map((x) => ({
      id: x.ATT_ID, date: x.SESSION_DATE, day: x.DAY_KEY, block: x.BLOCK_NAME,
      time: x.TIME_SLOT, 'class': x.CLASS_NAME, trainer: x.TRAINER,
      records: bySession[x.ATT_ID] || {}
    }));
  },

  trash: async (conn) => {
    const r = await conn.execute(
      `SELECT PAYLOAD FROM TRASH ORDER BY SORT_ORDER, TRASH_PK`);
    return r.rows.map((x) => {
      try { return JSON.parse(x.PAYLOAD); } catch (e) { return null; }
    }).filter((x) => x !== null);
  }
};

const WRITERS = {
  students: async (conn, arr) => {
    await conn.execute(`DELETE FROM STUDENTS`);
    const rows = arr.map((x) => [
      s(x.id), s(x.name), s(x.day), s(x.time), s(x.subject), s(x.gender), s(x.contact)
    ]);
    if (rows.length) {
      await conn.executeMany(
        `INSERT INTO STUDENTS (STUDENT_ID, NAME, DAY_NAME, TIME_SLOT, SUBJECT, GENDER, CONTACT)
         VALUES (:1, :2, :3, :4, :5, :6, :7)`, rows);
    }
  },

  classes: async (conn, arr) => {
    await conn.execute(`DELETE FROM CLASSES`);
    const rows = arr.map((x) => [
      s(x.name), s(x.totalStudents), s(x.time), s(x.day), s(x.session),
      s(x.room), s(x.trainer), s(x.gender)
    ]);
    if (rows.length) {
      await conn.executeMany(
        `INSERT INTO CLASSES (CLASS_NAME, TOTAL_STUDENTS, TIME_SLOT, DAY_NAME, SESSION_NAME, ROOM, TRAINER, GENDER)
         VALUES (:1, :2, :3, :4, :5, :6, :7, :8)`, rows);
    }
  },

  timetable: async (conn, arr) => {
    await conn.execute(`DELETE FROM TIMETABLE`);
    const rows = arr.map((x) => [
      s(x.id), s(x.subject), s(x.subjectCode), s(x.trainer), s(x['class']),
      s(x.day), s(x.time), s(x.room), s(x.status), s(x.deletedAt)
    ]);
    if (rows.length) {
      await conn.executeMany(
        `INSERT INTO TIMETABLE (SLOT_ID, SUBJECT, SUBJECT_CODE, TRAINER, CLASS_NAME, DAY_NAME, TIME_SLOT, ROOM, STATUS, DELETED_AT)
         VALUES (:1, :2, :3, :4, :5, :6, :7, :8, :9, :10)`, rows);
    }
  },

  studySessions: async (conn, arr) => {
    await conn.execute(`DELETE FROM STUDY_SESSIONS`);
    const rows = arr.map((x) => [
      s(x.id), s(x.name), s(x.duration), s(x.startMonth), s(x.endMonth), s(x.status)
    ]);
    if (rows.length) {
      await conn.executeMany(
        `INSERT INTO STUDY_SESSIONS (SESSION_ID, NAME, DURATION, START_MONTH, END_MONTH, STATUS)
         VALUES (:1, :2, :3, :4, :5, :6)`, rows);
    }
  },

  attendanceSessions: async (conn, arr) => {
    await conn.execute(`DELETE FROM ATTENDANCE_RECORDS`);
    await conn.execute(`DELETE FROM ATTENDANCE_SESSIONS`);
    const sessRows = arr.map((x) => [
      s(x.id), s(x.date), s(x.day), s(x.block), s(x.time), s(x['class']), s(x.trainer)
    ]);
    if (sessRows.length) {
      await conn.executeMany(
        `INSERT INTO ATTENDANCE_SESSIONS (ATT_ID, SESSION_DATE, DAY_KEY, BLOCK_NAME, TIME_SLOT, CLASS_NAME, TRAINER)
         VALUES (:1, :2, :3, :4, :5, :6, :7)`, sessRows);
    }
    const recRows = [];
    for (const x of arr) {
      const records = x.records || {};
      for (const sid of Object.keys(records)) {
        recRows.push([s(x.id), s(sid), s(records[sid])]);
      }
    }
    if (recRows.length) {
      await conn.executeMany(
        `INSERT INTO ATTENDANCE_RECORDS (ATT_ID, STUDENT_ID, STATUS)
         VALUES (:1, :2, :3)`, recRows);
    }
  },

  trash: async (conn, arr) => {
    await conn.execute(`DELETE FROM TRASH`);
    const rows = arr.map((item, i) => [
      classifyTrash(item),
      s(item.name || item.subject || ''),
      s(item.deletedAt),
      i,
      JSON.stringify(item === undefined ? null : item)
    ]);
    if (rows.length) {
      await conn.executeMany(
        `INSERT INTO TRASH (ITEM_TYPE, ITEM_NAME, DELETED_AT, SORT_ORDER, PAYLOAD)
         VALUES (:1, :2, :3, :4, :5)`, rows);
    }
  }
};

async function getAll() {
  const conn = await getConnection();
  try {
    const out = {};
    for (const key of Object.keys(READERS)) {
      out[key] = await READERS[key](conn);
    }
    return out;
  } finally {
    await conn.close();
  }
}

async function getOne(resource) {
  if (!READERS[resource]) throw new Error('Unknown resource: ' + resource);
  const conn = await getConnection();
  try {
    return await READERS[resource](conn);
  } finally {
    await conn.close();
  }
}

async function replaceResource(resource, arr) {
  if (!WRITERS[resource]) throw new Error('Unknown resource: ' + resource);
  if (!Array.isArray(arr)) throw new Error('Body must be a JSON array');
  const conn = await getConnection();
  try {
    await WRITERS[resource](conn, arr);
    await conn.commit();
    return arr.length;
  } catch (e) {
    try { await conn.rollback(); } catch (e2) { /* ignore */ }
    throw e;
  } finally {
    await conn.close();
  }
}

module.exports = { getAll, getOne, replaceResource, RESOURCES: Object.keys(READERS) };
