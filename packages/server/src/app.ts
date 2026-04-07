import express from 'express';
import cors from 'cors';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import authRouter from './routes/auth.js';
import groupRouter from './routes/group.js';
import categoryRouter from './routes/category.js';
import transactionRouter from './routes/transaction.js';
import budgetRouter from './routes/budget.js';
import statsRouter from './routes/stats.js';
import chatRouter from './routes/chat.js';

const app = express();

app.use(cors());
app.use(express.json());

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Monelyze API',
      version: '1.0.0',
      description: 'LLM 기반 지능형 챗봇 가계부 API',
    },
    servers: [{ url: '/api/v1' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            name: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        TokenPair: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
        GroupMember: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            groupId: { type: 'string' },
            userId: { type: 'string' },
            role: { type: 'string', enum: ['OWNER', 'ADMIN', 'MEMBER'] },
            joinedAt: { type: 'string', format: 'date-time' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        Group: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            ownerId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            members: {
              type: 'array',
              items: { $ref: '#/components/schemas/GroupMember' },
            },
          },
        },
        Category: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            type: { type: 'string', enum: ['INCOME', 'EXPENSE'] },
            icon: { type: 'string' },
            isDefault: { type: 'boolean' },
            groupId: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Transaction: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            type: { type: 'string', enum: ['INCOME', 'EXPENSE'] },
            amount: { type: 'integer' },
            category: { $ref: '#/components/schemas/Category' },
            user: { $ref: '#/components/schemas/User' },
            groupId: { type: 'string' },
            date: { type: 'string', format: 'date' },
            memo: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/groups', groupRouter);
app.use('/api/v1/groups/:groupId/categories', categoryRouter);
app.use('/api/v1/groups/:groupId/transactions', transactionRouter);
app.use('/api/v1/groups/:groupId/budgets', budgetRouter);
app.use('/api/v1/groups/:groupId/stats', statsRouter);
app.use('/api/v1/groups/:groupId/chat', chatRouter);

export default app;
