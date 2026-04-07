import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { requireGroupMember } from '../middlewares/groupMember.js';
import * as ctrl from '../controllers/chatController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);
router.use(requireGroupMember);

/**
 * @swagger
 * /groups/{groupId}/chat:
 *   post:
 *     summary: 자연어 채팅 (Agent 루프, SSE 스트리밍)
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [message]
 *             properties:
 *               message:
 *                 type: string
 *                 example: "어제 치킨 25000원 먹었어"
 *     responses:
 *       200:
 *         description: SSE 스트림 (tool_start / tool_end / message / done / error 이벤트)
 *         content:
 *           text/event-stream:
 *             schema:
 *               type: string
 *       400:
 *         description: 유효하지 않은 요청
 *       403:
 *         description: 접근 권한 없음
 */
router.post('/', ctrl.sendMessageHandler);

/**
 * @swagger
 * /groups/{groupId}/chat/history:
 *   get:
 *     summary: 챗 히스토리 조회
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: 챗 히스토리 조회 성공
 *       403:
 *         description: 접근 권한 없음
 */
router.get('/history', ctrl.getHistoryHandler);

export default router;
