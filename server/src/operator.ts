import { backup, DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { createDatabase } from './db.js';

const [action, email, role, org, district, village, specialty, reference] = process.argv.slice(2);
const path = process.env.DB_PATH;
if (!path || !existsSync(path)) throw Error('Set DB_PATH to an existing database');
const db = createDatabase(path);
try {
  if (action === 'backup') {
    if (!email || existsSync(email)) throw Error('Choose a new backup destination');
    await backup(db, email);
    const copy = new DatabaseSync(email, { readOnly: true });
    if (
      copy.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok' ||
      copy.prepare('PRAGMA foreign_key_check').all().length
    )
      throw Error('Backup integrity check failed');
    copy.close();
    console.log('Backup verified');
  } else if (action === 'applications') {
    console.table(
      db
        .prepare(
          "SELECT name,email,application,village,district FROM users WHERE application<>'' AND approved=0 AND is_demo=0",
        )
        .all(),
    );
  } else {
    const account = db
      .prepare('SELECT * FROM users WHERE email=? AND is_demo=0')
      .get(email?.toLowerCase() || '');
    if (!account || email.endsWith('@guest.cropsos.in')) throw Error('Registered account required');
    if (
      action !== 'revoke' &&
      (action !== 'approve' ||
        !['expert', 'admin', 'volunteer', 'farmer'].includes(role) ||
        ![org, district, village, specialty, reference].every((x) => x?.trim()))
    )
      throw Error('Supply role, organisation, district, village, specialty and verification reference');
    db.exec('BEGIN IMMEDIATE');
    if (action === 'revoke' || role !== account.role || account.organisation !== org) {
      db.prepare('DELETE FROM assignments WHERE user_id=?').run(account.id);
      db.prepare('UPDATE experts SET available=0 WHERE account_id=?').run(account.id);
    }
    if (action === 'revoke') {
      db.prepare("UPDATE users SET approved=0,role='farmer',organisation='' WHERE id=?").run(account.id);
    } else {
      db.prepare('UPDATE users SET approved=1,role=?,organisation=?,district=?,village=? WHERE id=?').run(
        role,
        org,
        district,
        village,
        account.id,
      );
      db.prepare('INSERT OR IGNORE INTO assignments VALUES (?,?,?,?)').run(
        account.id,
        district,
        village,
        org,
      );
      if (role === 'expert')
        db.prepare(
          `INSERT INTO experts (account_id,name,designation,organization,district,specialty_crops,phone,is_demo)
       VALUES (?,?,'Agricultural adviser',?,?,?,'',0)
       ON CONFLICT(account_id) DO UPDATE SET organization=excluded.organization,district=excluded.district,specialty_crops=excluded.specialty_crops,available=1`,
        ).run(account.id, account.name, org, district, specialty);
    }
    db.prepare(
      "INSERT INTO audit_logs(actor_user_id,actor_role,action,entity_type,entity_id,details) VALUES(?, 'operator',?,'account',?,?)",
    ).run(
      account.id,
      action,
      account.id,
      action === 'approve' ? [role, org, district, village, reference].join(' / ') : 'Access revoked',
    );
    db.exec('COMMIT');
  }
} finally {
  db.close();
}
