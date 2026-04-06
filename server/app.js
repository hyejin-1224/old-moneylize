import express from 'express';
import cors from 'cors';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import chatRouter from './routes/chat.js';
import dashboardRouter from './routes/dashboard.js';
import backupRouter from './routes/backup.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Monelyze API',
      version: '1.0.0',
      description: 'LLM 기반 ReAct Agent 가계부 API',
    },
    servers: [{ url: 'http://localhost:3000' }],
    tags: [
      { name: 'Chat', description: '자연어 채팅 (ReAct Agent)' },
      { name: 'Dashboard', description: '대시보드 데이터 조회' },
      { name: 'Backup', description: '내보내기/가져오기' },
    ],
  },
  apis: ['./routes/*.js'],
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api/chat', chatRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api', backupRouter);

app.use((req, res) => {
  res.status(404).json({ success: false, error: '엔드포인트를 찾을 수 없습니다.' });
});

export default app;
