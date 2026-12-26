import {getDatabase} from '../../../core/database';
import {parseReport, type Movement, type Report} from './mercadoPago';

export async function reviewReport(text: string): Promise<Report> {
  const report = parseReport(text);
  const database = getDatabase();
  const imported = await database.execute('SELECT source_key FROM finance_imports');
  const keys = new Set(imported.rows.map(row => row.source_key));
  const existing = await database.execute(`SELECT substr(date,1,10) AS day,
      round(amount * 100) * CASE WHEN type='expense' THEN -1 ELSE 1 END AS cents
      FROM finance_transactions WHERE currency='ARS'`);
  const fingerprints = new Set(existing.rows.map(row => `${row.day}:${row.cents}`));
  report.movements = report.movements.filter(movement => {
    if (keys.has(movement.key)) {
      report.duplicates++;
      return false;
    }
    if (fingerprints.has(`${movement.date}:${movement.cents}`)) {
      movement.possibleDuplicate = true;
      movement.review = true;
    }
    return true;
  });
  return report;
}

export function saveMovements(movements: Movement[]) {
  return getDatabase().transaction(async transaction => {
    for (const movement of movements) {
      const result = await transaction.execute(
        `INSERT INTO finance_transactions(title,amount,type,currency,status,date)
          VALUES(?,?,?,'ARS','confirmed',?)`,
        [
          movement.title,
          Math.abs(movement.cents) / 100,
          movement.cents < 0 ? 'expense' : 'income',
          movement.date + ' 12:00:00',
        ],
      );
      if (!result.insertId) throw new Error('No se pudo guardar el movimiento.');
      await transaction.execute(
        'INSERT INTO finance_imports(source_key,transaction_id) VALUES(?,?)',
        [movement.key, result.insertId],
      );
    }
  });
}
