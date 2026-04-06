import { Router } from 'express';
import { getAllTransactions, mergeTransactions } from '../services/storage.js';

const router = Router();

/**
 * @swagger
 * /api/export:
 *   get:
 *     summary: 전체 거래 내역 JSON 내보내기
 *     tags: [Backup]
 *     responses:
 *       200:
 *         description: JSON 파일 다운로드
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 exportedAt:
 *                   type: string
 *                 transactions:
 *                   type: array
 *       500:
 *         description: 서버 오류
 */
router.get('/export', async (req, res) => {
  try {
    const transactions = await getAllTransactions();
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="monelyze-export-${today}.json"`);
    res.json({ exportedAt: new Date().toISOString(), transactions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * @swagger
 * /api/import:
 *   post:
 *     summary: JSON 가져오기 (기존 데이터에 병합)
 *     tags: [Backup]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - transactions
 *             properties:
 *               transactions:
 *                 type: array
 *     responses:
 *       200:
 *         description: 가져오기 완료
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
 *                     imported:
 *                       type: number
 *                     skipped:
 *                       type: number
 *                     total:
 *                       type: number
 *       400:
 *         description: 요청 본문 오류
 *       500:
 *         description: 서버 오류
 */
router.post('/import', async (req, res) => {
  try {
    const body = req.body;
    const incoming = body?.transactions ?? (Array.isArray(body) ? body : null);

    if (!Array.isArray(incoming)) {
      return res.status(400).json({
        success: false,
        error: 'transactions 배열이 필요합니다.',
      });
    }

    const result = await mergeTransactions(incoming);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
