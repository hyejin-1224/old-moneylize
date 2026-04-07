import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { requireGroupMember } from '../middlewares/groupMember.js';
import * as ctrl from '../controllers/categoryController.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);
router.use(requireGroupMember);

/**
 * @swagger
 * /groups/{groupId}/categories:
 *   get:
 *     summary: 카테고리 목록 (기본 + 커스텀)
 *     tags: [Category]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [INCOME, EXPENSE]
 *         description: 타입 필터
 *     responses:
 *       200:
 *         description: 카테고리 목록 조회 성공
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: 접근 권한 없음
 */
router.get('/', ctrl.listCategoriesHandler);

/**
 * @swagger
 * /groups/{groupId}/categories:
 *   post:
 *     summary: 커스텀 카테고리 생성
 *     tags: [Category]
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
 *             required: [name, type]
 *             properties:
 *               name:
 *                 type: string
 *                 example: 반려동물
 *               type:
 *                 type: string
 *                 enum: [INCOME, EXPENSE]
 *               icon:
 *                 type: string
 *                 example: 🐶
 *     responses:
 *       201:
 *         description: 카테고리 생성 성공
 *       400:
 *         description: 유효하지 않은 요청
 *       403:
 *         description: 접근 권한 없음
 */
router.post('/', ctrl.createCategoryHandler);

/**
 * @swagger
 * /groups/{groupId}/categories/{categoryId}:
 *   put:
 *     summary: 커스텀 카테고리 수정
 *     tags: [Category]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               icon:
 *                 type: string
 *     responses:
 *       200:
 *         description: 카테고리 수정 성공
 *       403:
 *         description: 기본 카테고리는 수정 불가 또는 접근 권한 없음
 *       404:
 *         description: 카테고리 없음
 */
router.put('/:categoryId', ctrl.updateCategoryHandler);

/**
 * @swagger
 * /groups/{groupId}/categories/{categoryId}:
 *   delete:
 *     summary: 커스텀 카테고리 삭제
 *     tags: [Category]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: 삭제 성공
 *       403:
 *         description: 기본 카테고리는 삭제 불가
 *       404:
 *         description: 카테고리 없음
 *       409:
 *         description: 사용 중인 카테고리 삭제 불가
 */
router.delete('/:categoryId', ctrl.deleteCategoryHandler);

export default router;
