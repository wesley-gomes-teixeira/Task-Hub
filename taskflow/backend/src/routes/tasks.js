const express = require('express');
const db = require('../database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

async function checkMember(projectId, userId) {
  return db.getAsync(
    'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?',
    [projectId, userId]
  );
}

router.get('/project/:projectId', async (req, res) => {
  try {
    if (!await checkMember(req.params.projectId, req.user.id))
      return res.status(403).json({ error: 'Acesso negado' });

    const tasks = await db.allAsync(`
      SELECT t.*, u.name as assigned_name
      FROM tasks t LEFT JOIN users u ON t.assigned_to = u.id
      WHERE t.project_id = ?
      ORDER BY t.created_at ASC
    `, [req.params.projectId]);

    res.json(tasks);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao listar tarefas' });
  }
});

router.post('/project/:projectId', async (req, res) => {
  try {
    const member = await checkMember(req.params.projectId, req.user.id);
    if (!member) return res.status(403).json({ error: 'Acesso negado' });

    const project = await db.getAsync('SELECT * FROM projects WHERE id = ?', [req.params.projectId]);
    if (!project) return res.status(404).json({ error: 'Projeto não encontrado' });

    if (project.owner_id !== req.user.id && member.role !== 'owner')
      return res.status(403).json({ error: 'Apenas gerentes podem criar tarefas' });

    const { title, description, priority, assigned_to } = req.body;
    if (!title) return res.status(400).json({ error: 'Título obrigatório' });

    const result = await db.runAsync(`
      INSERT INTO tasks (title, description, status, priority, project_id, assigned_to, created_by)
      VALUES (?, ?, 'todo', ?, ?, ?, ?)
    `, [title, description || '', priority || 'medium', req.params.projectId, assigned_to || null, req.user.id]);

    const task = await db.getAsync(
      'SELECT t.*, u.name as assigned_name FROM tasks t LEFT JOIN users u ON t.assigned_to = u.id WHERE t.id = ?',
      [result.lastInsertRowid]
    );
    res.status(201).json(task);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao criar tarefa' });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const task = await db.getAsync('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) return res.status(404).json({ error: 'Tarefa não encontrada' });

    const member = await checkMember(task.project_id, req.user.id);
    if (!member) return res.status(403).json({ error: 'Acesso negado' });

    const project = await db.getAsync('SELECT * FROM projects WHERE id = ?', [task.project_id]);
    const isOwner    = project.owner_id === req.user.id || member.role === 'owner';
    const isAssignee = task.assigned_to === req.user.id;

    if (!isOwner && !isAssignee)
      return res.status(403).json({ error: 'Apenas o responsável ou gerente pode mover esta tarefa' });

    const { status } = req.body;
    if (!['todo', 'in_progress', 'done'].includes(status))
      return res.status(400).json({ error: 'Status inválido' });

    await db.runAsync('UPDATE tasks SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ ...task, status });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao atualizar status' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const task = await db.getAsync('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) return res.status(404).json({ error: 'Tarefa não encontrada' });

    const member = await checkMember(task.project_id, req.user.id);
    if (!member) return res.status(403).json({ error: 'Acesso negado' });

    const project = await db.getAsync('SELECT * FROM projects WHERE id = ?', [task.project_id]);
    if (project.owner_id !== req.user.id && member.role !== 'owner')
      return res.status(403).json({ error: 'Apenas gerentes podem editar tarefas' });

    const { title, description, priority, assigned_to } = req.body;
    await db.runAsync(
      'UPDATE tasks SET title = ?, description = ?, priority = ?, assigned_to = ? WHERE id = ?',
      [title || task.title, description ?? task.description, priority || task.priority, assigned_to ?? task.assigned_to, req.params.id]
    );

    const updated = await db.getAsync(
      'SELECT t.*, u.name as assigned_name FROM tasks t LEFT JOIN users u ON t.assigned_to = u.id WHERE t.id = ?',
      [req.params.id]
    );
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao editar tarefa' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const task = await db.getAsync('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task) return res.status(404).json({ error: 'Tarefa não encontrada' });

    const project = await db.getAsync('SELECT * FROM projects WHERE id = ?', [task.project_id]);
    if (project.owner_id !== req.user.id)
      return res.status(403).json({ error: 'Apenas gerentes podem excluir tarefas' });

    await db.runAsync('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ message: 'Tarefa excluída' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao excluir tarefa' });
  }
});

module.exports = router;
