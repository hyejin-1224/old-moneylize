import { Router } from 'express';
import { getStats } from '../services/stats.js';
import { getTransactions } from '../services/storage.js';

const router = Router();

/**
 * @swagger
 * /api/dashboard/{month}:
 *   get:
 *     summary: 대시보드 데이터 조회
 *     tags: [Dashboard]
 *     parameters:
 *       - in: path
 *         name: month
 *         required: true
 *         schema:
 *           type: string
 *         example: "25/04"
 *         description: 조회할 월 (YY/MM 형식)
 *     responses:
 *       200:
 *         description: 대시보드 데이터
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     month:
 *                       type: string
 *                     totalIncome:
 *                       type: number
 *                     totalExpense:
 *                       type: number
 *                     balance:
 *                       type: number
 *                     categoryStats:
 *                       type: array
 *                     transactions:
 *                       type: array
 *       400:
 *         description: 잘못된 month 형식
 *       500:
 *         description: 서버 오류
 */
router.get('/:month', async (req, res) => {
  try {
    const { month } = req.params;
    if (!/^\d{2}\/\d{2}$/.test(month)) {
      return res.status(400).json({ success: false, error: 'month 형식이 올바르지 않습니다. (YY/MM)' });
    }

    const [stats, transactions] = await Promise.all([
      getStats(month),
      getTransactions({ month }),
    ]);

    res.json({
      success: true,
      data: {
        month: stats.month,
        totalIncome: stats.totalIncome,
        totalExpense: stats.totalExpense,
        balance: stats.balance,
        categoryStats: stats.categoryStats,
        prevMonthComparison: stats.prevMonth,
        transactions,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
