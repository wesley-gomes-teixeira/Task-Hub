const express = require('express');
const db = require('../database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const projects = await db.allAsync(`
      SELECT p.*, u.name as owner_name
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      JOIN project_members pm ON pm.project_id = p.id
      WHERE pm.user_id = ?
      ORDER BY p.created_at DESC
    `, [req.user.id]);
    res.json(projects);
  } catch (e) {
    res.status(500).json({ error: 'Erro ao listar projetos' });
  }
});

router.post('/', async (req, res) => {
  if (req.user.role !== 'owner')
    return res.status(403).json({ error: 'Apenas gerentes podem criar projetos' });

  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Nome obrigatório' });

  try {
    const result = await db.runAsync(
      'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)',
      [name, description || '', req.user.id]
    );
    await db.runAsync(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [result.lastInsertRowid, req.user.id, 'owner']
    );
    res.status(201).json({ id: result.lastInsertRowid, name, description, owner_id: req.user.id });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao criar projeto' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const project = await db.getAsync(`
      SELECT p.*, u.name as owner_name
      FROM projects p JOIN users u ON p.owner_id = u.id
      WHERE p.id = ?
    `, [req.params.id]);

    if (!project) return res.status(404).json({ error: 'Projeto não encontrado' });

    const member = await db.getAsync(
      'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!member) return res.status(403).json({ error: 'Acesso negado' });

    const members = await db.allAsync(`
      SELECT u.id, u.name, u.email, u.role, u.cargo, pm.role as project_role
      FROM project_members pm JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = ?
    `, [req.params.id]);

    res.json({ ...project, members });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao carregar projeto' });
  }
});

router.post('/:id/members', async (req, res) => {
  try {
    const { email, role } = req.body;
    const project = await db.getAsync(
      'SELECT * FROM projects WHERE id = ? AND owner_id = ?',
      [req.params.id, req.user.id]
    );
    if (!project) return res.status(403).json({ error: 'Apenas o dono pode adicionar membros' });

    const user = await db.getAsync('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

    await db.runAsync(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [req.params.id, user.id, role || 'member']
    );
    res.status(201).json({ message: 'Membro adicionado', user: { id: user.id, name: user.name, email: user.email } });
  } catch (e) {
    if (e.message && e.message.includes('UNIQUE'))
      return res.status(409).json({ error: 'Usuário já é membro' });
    res.status(500).json({ error: 'Erro ao adicionar membro' });
  }
});

router.delete('/:id/members/:userId', async (req, res) => {
  try {
    const project = await db.getAsync(
      'SELECT * FROM projects WHERE id = ? AND owner_id = ?',
      [req.params.id, req.user.id]
    );
    if (!project) return res.status(403).json({ error: 'Apenas o dono pode remover membros' });

    await db.runAsync(
      'DELETE FROM project_members WHERE project_id = ? AND user_id = ?',
      [req.params.id, req.params.userId]
    );
    res.json({ message: 'Membro removido' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao remover membro' });
  }
});

module.exports = router;
