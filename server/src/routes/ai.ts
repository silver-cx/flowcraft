import { Router, Request, Response } from 'express';
import { authMiddleware, getApiKey } from './auth';
import { streamChat } from '../services/deepseek';
import { buildParseFlowMessages } from '../prompts/parse-flow';
import { buildAskBranchesMessages } from '../prompts/ask-branches';
import { buildGenUiMessages } from '../prompts/gen-ui';
import { buildGenFullMessages } from '../prompts/gen-full';

const router = Router();
router.use(authMiddleware);

function setupSSE(res: Response) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
}

function sendSSE(res: Response, event: string, data: any) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

router.post('/parse-flow', async (req: Request, res: Response) => {
  const { input } = req.body;
  if (!input) return res.status(400).json({ error: 'Input required' });

  const apiKey = getApiKey();
  if (!apiKey) return res.status(503).json({ error: 'API key not configured' });

  setupSSE(res);
  const messages = buildParseFlowMessages(input);

  await streamChat(
    apiKey,
    messages,
    (chunk) => sendSSE(res, 'chunk', { content: chunk }),
    (fullContent) => {
      sendSSE(res, 'done', { content: fullContent });
      res.end();
    },
    (error) => {
      sendSSE(res, 'error', { message: error.message });
      res.end();
    }
  );
});

router.post('/ask-branches', async (req: Request, res: Response) => {
  const { flowchart } = req.body;
  if (!flowchart) return res.status(400).json({ error: 'Flowchart data required' });

  const apiKey = getApiKey();
  if (!apiKey) return res.status(503).json({ error: 'API key not configured' });

  setupSSE(res);
  const messages = buildAskBranchesMessages(
    typeof flowchart === 'string' ? flowchart : JSON.stringify(flowchart)
  );

  await streamChat(
    apiKey,
    messages,
    (chunk) => sendSSE(res, 'chunk', { content: chunk }),
    (fullContent) => {
      sendSSE(res, 'done', { content: fullContent });
      res.end();
    },
    (error) => {
      sendSSE(res, 'error', { message: error.message });
      res.end();
    }
  );
});

router.post('/gen-ui', async (req: Request, res: Response) => {
  const { flowchart } = req.body;
  if (!flowchart) return res.status(400).json({ error: 'Flowchart data required' });

  const apiKey = getApiKey();
  if (!apiKey) return res.status(503).json({ error: 'API key not configured' });

  setupSSE(res);
  const messages = buildGenUiMessages(
    typeof flowchart === 'string' ? flowchart : JSON.stringify(flowchart)
  );

  await streamChat(
    apiKey,
    messages,
    (chunk) => sendSSE(res, 'chunk', { content: chunk }),
    (fullContent) => {
      sendSSE(res, 'done', { content: fullContent });
      res.end();
    },
    (error) => {
      sendSSE(res, 'error', { message: error.message });
      res.end();
    }
  );
});

router.post('/generate-full', async (req: Request, res: Response) => {
  const { baseFlow, branchAnswers, uiDescriptions } = req.body;
  if (!baseFlow) return res.status(400).json({ error: 'Base flow required' });

  const apiKey = getApiKey();
  if (!apiKey) return res.status(503).json({ error: 'API key not configured' });

  setupSSE(res);
  const messages = buildGenFullMessages({
    baseFlow: typeof baseFlow === 'string' ? baseFlow : JSON.stringify(baseFlow),
    branchAnswers: branchAnswers || '无补充',
    uiDescriptions: uiDescriptions || '无补充',
  });

  await streamChat(
    apiKey,
    messages,
    (chunk) => sendSSE(res, 'chunk', { content: chunk }),
    (fullContent) => {
      sendSSE(res, 'done', { content: fullContent });
      res.end();
    },
    (error) => {
      sendSSE(res, 'error', { message: error.message });
      res.end();
    },
    { max_tokens: 8192 }
  );
});

export default router;
