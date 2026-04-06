import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_PATH = join(__dirname, '../data/data.json');

async function ensureDataFile() {
  const dir = dirname(DATA_PATH);
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }
  if (!existsSync(DATA_PATH)) {
    await writeFile(DATA_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
}

async function readAll() {
  await ensureDataFile();
  const raw = await readFile(DATA_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function writeAll(transactions) {
  await writeFile(DATA_PATH, JSON.stringify(transactions, null, 2), 'utf-8');
}

export async function addTransaction({ date, type, category, amount, memo = '' }) {
  const transactions = await readAll();
  const newItem = {
    id: uuidv4(),
    date,
    type,
    category,
    amount,
    memo: memo.slice(0, 100),
  };
  transactions.push(newItem);
  await writeAll(transactions);
  return newItem;
}

export async function getTransactions({ month, type } = {}) {
  const transactions = await readAll();
  return transactions.filter((t) => {
    if (month && !t.date.startsWith(month)) return false;
    if (type && t.type !== type) return false;
    return true;
  });
}

export async function updateTransaction(id, fields) {
  const transactions = await readAll();
  const idx = transactions.findIndex((t) => t.id === id);
  if (idx === -1) throw new Error(`거래 ID를 찾을 수 없습니다: ${id}`);

  const ALLOWED = ['date', 'type', 'category', 'amount', 'memo'];
  ALLOWED.forEach((key) => {
    if (fields[key] !== undefined) {
      transactions[idx][key] = key === 'memo'
        ? String(fields[key]).slice(0, 100)
        : fields[key];
    }
  });

  await writeAll(transactions);
  return transactions[idx];
}

export async function deleteTransaction(id) {
  const transactions = await readAll();
  const idx = transactions.findIndex((t) => t.id === id);
  if (idx === -1) throw new Error(`거래 ID를 찾을 수 없습니다: ${id}`);

  const [deleted] = transactions.splice(idx, 1);
  await writeAll(transactions);
  return deleted;
}

export async function getAllTransactions() {
  return readAll();
}

export async function mergeTransactions(incoming) {
  const existing = await readAll();
  const existingIds = new Set(existing.map((t) => t.id));

  let imported = 0;
  let skipped = 0;

  for (const t of incoming) {
    if (existingIds.has(t.id)) {
      skipped++;
    } else {
      existing.push({ ...t, id: t.id || uuidv4() });
      imported++;
    }
  }

  await writeAll(existing);
  return { imported, skipped, total: existing.length };
}
