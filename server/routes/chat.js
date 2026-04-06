import { Router } from 'express';
import { runAgent } from '../services/agent.js';

const router = Router();

/**
 * @swagger
 * /api/chat:
 *   post:
 *     summary: 자연어 채팅 (Agent 루프)
 *     tags: [Chat]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 example: "어제 치킨 25000원 먹었어"
 *               maxRounds:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 20
 *                 description: "Agent 최대 라운드 수 (기본값: 환경변수 AGENT_MAX_ROUNDS, 미설정 시 10)"
 *                 example: 5
 *     responses:
 *       200:
 *         description: Agent 처리 완료
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     reply:
 *                       type: string
 *                     toolsUsed:
 *                       type: array
 *                       items:
 *                         type: string
 *                     usage:
 *                       type: object
 *                       properties:
 *                         rounds:
 *                           type: integer
 *                         maxRounds:
 *                           type: integer
 *                         inputTokens:
 *                           type: integer
 *                         outputTokens:
 *                           type: integer
 *                         totalTokens:
 *                           type: integer
 *       400:
 *         description: 요청 본문 오류
 *       500:
 *         description: 서버 오류
 */
router.post('/', async (req, res) => {
  try {
    const { message, maxRounds } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, error: 'message 필드가 필요합니다.' });
    }

    if (maxRounds !== undefined) {
      if (!Number.isInteger(maxRounds) || maxRounds < 1 || maxRounds > 20) {
        return res.status(400).json({
          success: false,
          error: 'maxRounds는 1~20 사이의 정수여야 합니다.',
        });
      }
    }

    const result = await runAgent(message.trim(), { maxRounds });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
