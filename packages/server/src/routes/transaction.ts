import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { requireGroupMember } from '../middlewares/groupMember.js';
import * as ctrl from '../controllers/transactionController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);
router.use(requireGroupMember);

/**
 * @swagger
 * /groups/{groupId}/transactions:
 *   post:
 *     summary: 거래 등록
 *     tags: [Transaction]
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
 *             required: [type, amount, categoryId, date]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [INCOME, EXPENSE]
 *               amount:
 *                 type: integer
 *                 minimum: 1
 *                 example: 15000
 *               categoryId:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-04-06"
 *               memo:
 *                 type: string
 *                 example: 점심 김치찌개
 *     responses:
 *       201:
 *         description: 거래 등록 성공
 *       400:
 *         description: 유효하지 않은 요청
 *       403:
 *         description: 접근 권한 없음
 */
router.post('/', ctrl.createTransactionHandler);

/**
 * @swagger
 * /groups/{groupId}/transactions:
 *   get:
 *     summary: 거래 목록 조회 (필터/페이지네이션)
 *     tags: [Transaction]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [INCOME, EXPENSE]
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: 거래 목록 조회 성공
 *       403:
 *         description: 접근 권한 없음
 */
router.get('/', ctrl.listTransactionsHandler);

/**
 * @swagger
 * /groups/{groupId}/transactions/{transactionId}:
 *   get:
 *     summary: 거래 상세 조회
 *     tags: [Transaction]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: transactionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 거래 상세 조회 성공
 *       403:
 *         description: 접근 권한 없음
 *       404:
 *         description: 거래 없음
 */
router.get('/:transactionId', ctrl.getTransactionHandler);

/**
 * @swagger
 * /groups/{groupId}/transactions/{transactionId}:
 *   put:
 *     summary: 거래 수정
 *     tags: [Transaction]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: transactionId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [INCOME, EXPENSE]
 *               amount:
 *                 type: integer
 *                 minimum: 1
 *               categoryId:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               memo:
 *                 type: string
 *     responses:
 *       200:
 *         description: 거래 수정 성공
 *       400:
 *         description: 유효하지 않은 요청
 *       403:
 *         description: 접근 권한 없음
 *       404:
 *         description: 거래 없음
 */
router.put('/:transactionId', ctrl.updateTransactionHandler);

/**
 * @swagger
 * /groups/{groupId}/transactions/{transactionId}:
 *   delete:
 *     summary: 거래 삭제
 *     tags: [Transaction]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: transactionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: 거래 삭제 성공
 *       403:
 *         description: 접근 권한 없음
 *       404:
 *         description: 거래 없음
 */
router.delete('/:transactionId', ctrl.deleteTransactionHandler);

export default router;
