const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const VALID_ROLES  = ['owner', 'member', 'stakeholder'];
const VALID_CARGOS = [
  'Desenvolvedor Frontend', 'Desenvolvedor Backend', 'Desenvolvedor Full Stack',
  'Designer UX/UI', 'QA / Analista de Testes', 'DevOps / Infraestrutura',
  'Analista de Sistemas', 'Product Manager', 'Scrum Master', 'Tech Lead'
];

router.post('/register', async (req, res) => {
  const { name, email, password, role, cargo } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'Campos obrigatórios ausentes' });

  const hash     = bcrypt.hashSync(password, 10);
  const userRole = VALID_ROLES.includes(role) ? role : 'member';
  const userCargo = userRole === 'stakeholder' ? null : (VALID_CARGOS.includes(cargo) ? cargo : null);

  try {
    const result = await db.runAsync(
      'INSERT INTO users (name, email, password, role, cargo) VALUES (?, ?, ?, ?, ?)',
      [name, email, hash, userRole, userCargo]
    );
    res.status(201).json({ id: result.lastInsertRowid, name, email, role: userRole, cargo: userCargo });
  } catch (e) {
    if (e.message.includes('UNIQUE'))
      return res.status(409).json({ error: 'E-mail já cadastrado' });
    res.status(500).json({ error: 'Erro interno' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await db.getAsync('SELECT * FROM users WHERE email = ?', [email]);

  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(401).json({ error: 'Credenciais inválidas' });

  const payload = { id: user.id, name: user.name, email: user.email, role: user.role, cargo: user.cargo };
  const token   = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

  res.json({ token, user: payload });
});

module.exports = router;
