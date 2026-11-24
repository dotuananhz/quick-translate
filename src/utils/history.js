import Database from '@tauri-apps/plugin-sql';

const CREATE =
    'CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, ' +
    'source TEXT NOT NULL, target TEXT NOT NULL, service TEXT NOT NULL, result TEXT NOT NULL, timestamp INTEGER NOT NULL)';
let opening = null;

function open() {
    opening ??= Database.load('sqlite:history.db').then(async (db) => {
        await db.execute(CREATE);
        return db;
    });
    return opening;
}

export const PAGE_SIZE = 20;

export async function addHistory(text, source, target, result) {
    const db = await open();
    await db.execute(
        'INSERT INTO history (text, source, target, service, result, timestamp) VALUES ($1, $2, $3, $4, $5, $6)',
        [text, source, target, 'gemini', result, Date.now()]
    );
}

export async function countHistory() {
    const db = await open();
    return (await db.select('SELECT COUNT(*) AS count FROM history'))[0].count;
}

export async function listHistory(page) {
    const db = await open();
    return db.select('SELECT * FROM history ORDER BY id DESC LIMIT $1 OFFSET $2', [PAGE_SIZE, PAGE_SIZE * (page - 1)]);
}

export async function updateHistory({ id, text, result }) {
    const db = await open();
    await db.execute('UPDATE history SET text=$1, result=$2 WHERE id=$3', [text, result, id]);
}

export async function clearHistory() {
    const db = await open();
    await db.execute('DELETE FROM history');
    await db.execute('VACUUM');
}
