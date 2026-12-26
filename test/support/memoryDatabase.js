const {DatabaseSync} = require('node:sqlite');

export function memoryDatabase() {
  const connection = new DatabaseSync(':memory:');
  const executeSync = (statement, params = []) => {
    const rows = connection.prepare(statement).all(...params);
    const metadata = connection
      .prepare('SELECT last_insert_rowid() AS insertId, changes() AS rowsAffected')
      .get();
    return {rows, ...metadata};
  };

  const database = {
    executeSync,
    execute: async (statement, params) => executeSync(statement, params),
    transaction: async callback => {
      connection.exec('BEGIN');
      try {
        await callback({execute: executeSync});
        connection.exec('COMMIT');
      } catch (error) {
        connection.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => undefined,
  };
  return {connection, database};
}
