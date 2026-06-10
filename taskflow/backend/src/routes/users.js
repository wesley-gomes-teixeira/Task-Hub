const express = require('express');
const db = require('../database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/me', async (req, res) => {
  const user = await db.getAsync(
    'SELECT id, name, email, role, cargo, created_at FROM users WHERE id = ?',
    [req.user.id]
  );
  res.json(user);
});

router.get('/search', async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ error: 'Parâmetro email obrigatório' });

  const user = await db.getAsync(
    'SELECT id, name, email, role, cargo FROM users WHERE email = ?',
    [email]
  );
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

  res.json(user);
});

module.exports = router;
