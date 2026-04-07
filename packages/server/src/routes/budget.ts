import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { requireGroupMember } from '../middlewares/groupMember.js';
import * as ctrl from '../controllers/budgetController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);
router.use(requireGroupMember);

/**
 * @swagger
 * /groups/{groupId}/budgets/status:
 *   get:
 *     summary: 예산 대비 지출 현황
 *     tags: [Budget]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           example: 2026
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           example: 4
 *     responses:
 *       200:
 *         description: 예산 현황 조회 성공
 */
router.get('/status', ctrl.getBudgetStatusHandler);

/**
 * @swagger
 * /groups/{groupId}/budgets:
 *   get:
 *     summary: 예산 목록 조회
 *     tags: [Budget]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: 예산 목록 조회 성공
 */
router.get('/', ctrl.listBudgetsHandler);

/**
 * @swagger
 * /groups/{groupId}/budgets:
 *   post:
 *     summary: 예산 설정 (upsert)
 *     tags: [Budget]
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
 *             required: [year, month, amount]
 *             properties:
 *               year:
 *                 type: integer
 *                 example: 2026
 *               month:
 *                 type: integer
 *                 example: 4
 *               categoryId:
 *                 type: string
 *                 nullable: true
 *                 description: null이면 전체 예산
 *               amount:
 *                 type: integer
 *                 example: 500000
 *     responses:
 *       201:
 *         description: 예산 설정 성공
 */
router.post('/', ctrl.upsertBudgetHandler);

/**
 * @swagger
 * /groups/{groupId}/budgets/copy-prev:
 *   post:
 *     summary: 이전 달 예산 복사
 *     tags: [Budget]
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
 *             required: [year, month]
 *             properties:
 *               year:
 *                 type: integer
 *               month:
 *                 type: integer
 *     responses:
 *       200:
 *         description: 이전 달 예산 복사 성공
 */
router.post('/copy-prev', ctrl.copyPrevMonthHandler);

/**
 * @swagger
 * /groups/{groupId}/budgets/{id}:
 *   put:
 *     summary: 예산 수정
 *     tags: [Budget]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount:
 *                 type: integer
 *     responses:
 *       200:
 *         description: 예산 수정 성공
 *       404:
 *         description: 예산 없음
 */
router.put('/:id', ctrl.updateBudgetHandler);

/**
 * @swagger
 * /groups/{groupId}/budgets/{id}:
 *   delete:
 *     summary: 예산 삭제
 *     tags: [Budget]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: 예산 삭제 성공
 *       404:
 *         description: 예산 없음
 */
router.delete('/:id', ctrl.deleteBudgetHandler);

export default router;
