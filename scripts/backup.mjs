// Copies the database and photos to backups/<time>/. Safe while the app is running.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const data = resolve(process.env.DATA_DIR || 'data');
const source = join(data, 'kitchen.db');
if (!existsSync(source)) {
	console.error(`No database at ${source}`);
	process.exit(1);
}
const to = join(resolve(process.env.BACKUP_DIR || 'backups'), new Date().toISOString().slice(0, 19).replace(/:/g, '-'));
mkdirSync(to, { recursive: true });
const db = new DatabaseSync(source);
db.prepare('VACUUM INTO ?').run(join(to, 'kitchen.db'));
db.close();
if (existsSync(join(data, 'photos'))) cpSync(join(data, 'photos'), join(to, 'photos'), { recursive: true });
console.log(`Backed up to ${to}`);
