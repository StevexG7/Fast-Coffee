import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '..', 'Db', 'ecommerce.db');
sqlite3.verbose();

export const db = new sqlite3.Database(dbPath);

export function run(dbConn, sql, params = []) {
  return new Promise((resolve, reject) => {
    dbConn.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get(dbConn, sql, params = []) {
  return new Promise((resolve, reject) => {
    dbConn.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

export function all(dbConn, sql, params = []) {
  return new Promise((resolve, reject) => {
    dbConn.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

export function withTransaction(fn) {
  return new Promise((resolve, reject) => {
    db.serialize(async () => {
      try {
        await run(db, 'BEGIN');
        const result = await fn();
        await run(db, 'COMMIT');
        resolve(result);
      } catch (e) {
        try { await run(db, 'ROLLBACK'); } catch {}
        reject(e);
      }
    });
  });
}


