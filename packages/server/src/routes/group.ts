import { Router } from 'express';
import { requireAuth, requireGroupMember, requireRole } from '../middlewares/auth.js';
import * as ctrl from '../controllers/groupController.js';

const router = Router();

router.use(requireAuth);

/**
 * @swagger
 * /groups:
 *   post:
 *     summary: 그룹 생성
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: 우리 가족 가계부
 *               type:
 *                 type: string
 *                 enum: [SHARED, COMPARE]
 *                 default: SHARED
 *                 description: 공유형(SHARED) 또는 비교형(COMPARE)
 *     responses:
 *       201:
 *         description: 그룹 생성 성공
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
 *                     group:
 *                       $ref: '#/components/schemas/Group'
 *       401:
 *         description: 인증 필요
 */
router.post('/', ctrl.createGroupHandler);

/**
 * @swagger
 * /groups:
 *   get:
 *     summary: 내 그룹 목록 조회
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: 그룹 목록 조회 성공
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
 *                     groups:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Group'
 *       401:
 *         description: 인증 필요
 */
router.get('/', ctrl.listGroupsHandler);

/**
 * @swagger
 * /groups/{id}:
 *   get:
 *     summary: 그룹 상세 조회 (멤버 포함)
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 그룹 상세 조회 성공
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: 접근 권한 없음
 *       404:
 *         description: 그룹 없음
 */
router.get('/:id', ctrl.getGroupHandler);

/**
 * @swagger
 * /groups/{id}:
 *   put:
 *     summary: 그룹 이름 수정 (OWNER 전용)
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: 그룹 수정 성공
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: OWNER만 수정 가능
 *       404:
 *         description: 그룹 없음
 */
router.put('/:id', requireGroupMember(), requireRole(['OWNER']), ctrl.updateGroupHandler);

/**
 * @swagger
 * /groups/{id}:
 *   delete:
 *     summary: 그룹 삭제 (OWNER 전용)
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: 그룹 삭제 성공
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: OWNER만 삭제 가능
 *       404:
 *         description: 그룹 없음
 */
router.delete('/:id', requireGroupMember(), requireRole(['OWNER']), ctrl.deleteGroupHandler);

/**
 * @swagger
 * /groups/{id}/members:
 *   get:
 *     summary: 멤버 목록 조회
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 멤버 목록 조회 성공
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
 *                     members:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/GroupMember'
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: 접근 권한 없음
 */
router.get('/:id/members', requireGroupMember(), ctrl.listMembersHandler);

/**
 * @swagger
 * /groups/{id}/members:
 *   post:
 *     summary: 멤버 초대 (OWNER/ADMIN)
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: friend@example.com
 *     responses:
 *       201:
 *         description: 멤버 초대 성공
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: OWNER/ADMIN만 초대 가능
 *       404:
 *         description: 그룹 또는 사용자 없음
 *       409:
 *         description: 이미 그룹 멤버
 */
router.post(
  '/:id/members',
  requireGroupMember(),
  requireRole(['OWNER', 'ADMIN']),
  ctrl.inviteMemberHandler
);

/**
 * @swagger
 * /groups/{id}/members/{userId}/role:
 *   put:
 *     summary: 멤버 역할 변경 (OWNER 전용)
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role]
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [ADMIN, MEMBER]
 *     responses:
 *       200:
 *         description: 역할 변경 성공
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
 *                     member:
 *                       $ref: '#/components/schemas/GroupMember'
 *       400:
 *         description: 잘못된 역할 값
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: OWNER만 역할 변경 가능
 *       404:
 *         description: 멤버 없음
 */
router.put(
  '/:id/members/:userId/role',
  requireGroupMember(),
  requireRole(['OWNER']),
  ctrl.changeRoleHandler
);

/**
 * @swagger
 * /groups/{id}/members/me:
 *   delete:
 *     summary: 그룹 탈퇴 (본인)
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 그룹 탈퇴 성공
 *       400:
 *         description: OWNER는 소유권 이전 후 탈퇴 가능
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: 접근 권한 없음
 */
router.delete('/:id/members/me', requireGroupMember(), ctrl.leaveGroupHandler);

/**
 * @swagger
 * /groups/{id}/members/me/settings:
 *   put:
 *     summary: 본인 공개 설정 변경 (비교형 전용)
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *             required: [totalVisible]
 *             properties:
 *               totalVisible:
 *                 type: boolean
 *                 description: 월 총 지출 공개 여부 (비교형 전용)
 *     responses:
 *       200:
 *         description: 설정 변경 성공
 *       400:
 *         description: 공유형 그룹에서는 사용 불가
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: 접근 권한 없음
 */
router.put('/:id/members/me/settings', requireGroupMember(), ctrl.updateMemberSettingsHandler);

/**
 * @swagger
 * /groups/{id}/members/{userId}:
 *   delete:
 *     summary: "멤버 강제 퇴장 (OWNER: 전체, ADMIN: MEMBER만)"
 *     tags: [Group]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: 멤버 퇴장 성공
 *       401:
 *         description: 인증 필요
 *       403:
 *         description: OWNER/ADMIN만 퇴장 가능
 *       404:
 *         description: 멤버 없음
 */
router.delete(
  '/:id/members/:userId',
  requireGroupMember(),
  requireRole(['OWNER', 'ADMIN']),
  ctrl.removeMemberHandler
);

export default router;
