const pool = require('../config/db');

const fail = (res, e) => {
  console.error(e);
  if (e.code === 'ER_DUP_ENTRY')
    return res.status(409).json({ message: 'Un client avec cet email existe déjà' });
  if (e.code === 'ER_ROW_IS_REFERENCED_2')
    return res.status(409).json({ message: 'Client lié à des réservations, suppression impossible' });
  res.status(500).json({ message: e.message || 'Erreur serveur' });
};

// GET /api/customers?search=ali
exports.getAll = async (req, res) => {
  try {
    const q = `%${req.query.search || ''}%`;
    const [rows] = await pool.query(
      `SELECT * FROM customers
       WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone LIKE ?
       ORDER BY last_name, first_name`,
      [q, q, q, q]
    );
    res.json(rows);
  } catch (e) { fail(res, e); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: 'Client introuvable' });
    res.json(rows[0]);
  } catch (e) { fail(res, e); }
};

// Historique des réservations d'un client
exports.reservations = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT rs.*, r.number AS room_number
       FROM reservations rs
       JOIN rooms r ON r.id = rs.room_id
       WHERE rs.customer_id = ?
       ORDER BY rs.check_in_date DESC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (e) { fail(res, e); }
};

exports.create = async (req, res) => {
  try {
    const { first_name, last_name, email, phone, address } = req.body;
    if (!first_name || !last_name)
      return res.status(400).json({ message: 'first_name et last_name sont requis' });
    const [r] = await pool.query(
      'INSERT INTO customers (first_name, last_name, email, phone, address) VALUES (?,?,?,?,?)',
      [first_name, last_name, email || null, phone || null, address || null]
    );
    res.status(201).json({ id: r.insertId, first_name, last_name, email, phone, address });
  } catch (e) { fail(res, e); }
};

exports.update = async (req, res) => {
  try {
    const { first_name, last_name, email, phone, address } = req.body;
    const [r] = await pool.query(
      `UPDATE customers SET
         first_name = COALESCE(?, first_name),
         last_name = COALESCE(?, last_name),
         email = COALESCE(?, email),
         phone = COALESCE(?, phone),
         address = COALESCE(?, address)
       WHERE id = ?`,
      [first_name ?? null, last_name ?? null, email ?? null, phone ?? null, address ?? null, req.params.id]
    );
    if (!r.affectedRows) return res.status(404).json({ message: 'Client introuvable' });
    res.json({ message: 'Client mis à jour' });
  } catch (e) { fail(res, e); }
};

exports.remove = async (req, res) => {
  try {
    const [r] = await pool.query('DELETE FROM customers WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Client introuvable' });
    res.json({ message: 'Client supprimé' });
  } catch (e) { fail(res, e); }
};