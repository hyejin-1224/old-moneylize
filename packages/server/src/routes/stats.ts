import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { requireGroupMember } from '../middlewares/groupMember.js';
import * as ctrl from '../controllers/statsController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);
router.use(requireGroupMember);

/**
 * @swagger
 * /groups/{groupId}/stats/monthly:
 *   get:
 *     summary: 월별 수입/지출 요약
 *     tags: [Statistics]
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
 *         description: 월별 요약 조회 성공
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
 *                     year:
 *                       type: integer
 *                     month:
 *                       type: integer
 *                     income:
 *                       type: integer
 *                     expense:
 *                       type: integer
 *                     balance:
 *                       type: integer
 *                     transactionCount:
 *                       type: integer
 */
router.get('/monthly', ctrl.monthlySummaryHandler);

/**
 * @swagger
 * /groups/{groupId}/stats/category:
 *   get:
 *     summary: 카테고리별 집계
 *     tags: [Statistics]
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
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [INCOME, EXPENSE]
 *           default: EXPENSE
 *     responses:
 *       200:
 *         description: 카테고리별 집계 성공
 */
router.get('/category', ctrl.categoryStatsHandler);

/**
 * @swagger
 * /groups/{groupId}/stats/trend:
 *   get:
 *     summary: 월간 수입/지출 추이
 *     tags: [Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: months
 *         schema:
 *           type: integer
 *           default: 6
 *           minimum: 1
 *           maximum: 24
 *     responses:
 *       200:
 *         description: 추이 데이터 조회 성공
 */
router.get('/trend', ctrl.trendHandler);

/**
 * @swagger
 * /groups/{groupId}/stats/members:
 *   get:
 *     summary: 멤버별 지출 비교
 *     tags: [Statistics]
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
 *         description: 멤버별 지출 조회 성공
 */
router.get('/members', ctrl.memberStatsHandler);

/**
 * @swagger
 * /groups/{groupId}/stats/compare:
 *   get:
 *     summary: 비교형 그룹 — 멤버별 카테고리 지출 비교
 *     tags: [Statistics]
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
 *         description: 비교 통계 조회 성공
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
 *                       example: "2026-04"
 *                     members:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           user:
 *                             type: object
 *                           totalExpense:
 *                             type: integer
 *                             nullable: true
 *                           totalVisible:
 *                             type: boolean
 *                           byCategory:
 *                             type: array
 *                     groupAverage:
 *                       type: object
 */
router.get('/compare', ctrl.compareStatsHandler);

export default router;
