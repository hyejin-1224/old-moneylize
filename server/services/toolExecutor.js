import {
  addTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
} from './storage.js';
import { getStats, generateReport } from './stats.js';

export async function executeTool(name, input) {
  switch (name) {
    case 'addTransaction':
      return addTransaction(input);

    case 'getTransactions':
      return getTransactions(input);

    case 'updateTransaction': {
      const { id, ...fields } = input;
      return updateTransaction(id, fields);
    }

    case 'deleteTransaction':
      return deleteTransaction(input.id);

    case 'getStats':
      return getStats(input.month);

    case 'generateReport':
      return generateReport(input.month, input.stats);

    default:
      throw new Error(`알 수 없는 도구: ${name}`);
  }
}
