import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { getDb } from '../db';
import { authMiddleware } from './auth';

const router = Router();
router.use(authMiddleware);

function getOwner(req: Request): string {
  return (req as any).user?.nickname || '';
}

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const owner = getOwner(req);
  const projects = db.prepare(
    'SELECT id, title, description, phase, owner, created_at, updated_at FROM projects WHERE owner = ? ORDER BY updated_at DESC'
  ).all(owner);
  res.json({ projects });
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json({ project });
});

router.post('/', (req: Request, res: Response) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });

  const db = getDb();
  const id = randomUUID();
  const owner = getOwner(req);
  db.prepare(
    'INSERT INTO projects (id, title, description, owner) VALUES (?, ?, ?, ?)'
  ).run(id, title, description || '', owner);

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.status(201).json({ project });
});

router.put('/:id', (req: Request, res: Response) => {
  const { title, description, flowchart_data, branch_answers, phase, raw_input } = req.body;
  const db = getDb();

  const existing = db.prepare('SELECT id FROM projects WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  const updates: string[] = [];
  const values: any[] = [];

  if (title !== undefined) { updates.push('title = ?'); values.push(title); }
  if (description !== undefined) { updates.push('description = ?'); values.push(description); }
  if (flowchart_data !== undefined) { updates.push('flowchart_data = ?'); values.push(typeof flowchart_data === 'string' ? flowchart_data : JSON.stringify(flowchart_data)); }
  if (branch_answers !== undefined) { updates.push('branch_answers = ?'); values.push(typeof branch_answers === 'string' ? branch_answers : JSON.stringify(branch_answers)); }
  if (phase !== undefined) { updates.push('phase = ?'); values.push(phase); }
  if (raw_input !== undefined) { updates.push('raw_input = ?'); values.push(raw_input); }

  if (updates.length > 0) {
    updates.push("updated_at = datetime('now')");
    values.push(req.params.id);
    db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  }

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  res.json({ project });
});

router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Project not found' });
  res.json({ success: true });
});

export default router;
