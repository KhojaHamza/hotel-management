const pool = require('../config/db');

const STATUSES = ['available', 'occupied', 'cleaning', 'maintenance'];

const fail = (res, e) => {
  console.error(e);
  if (e.code === 'ER_DUP_ENTRY')
    return res.status(409).json({ message: 'Ce numéro de chambre existe déjà' });
  if (e.code === 'ER_ROW_IS_REFERENCED_2')
    return res.status(409).json({ message: 'Chambre liée à des réservations, suppression impossible' });
  res.status(500).json({ message: e.message || 'Erreur serveur' });
};

exports.getAll = async (req, res) => {
  try {
    const { status, type } = req.query;
    let sql = 'SELECT * FROM rooms WHERE 1=1';
    const p = [];
    if (status) { sql += ' AND status = ?'; p.push(status); }
    if (type) { sql += ' AND type = ?'; p.push(type); }
    sql += ' ORDER BY number';
    const [rows] = await pool.query(sql, p);
    res.json(rows);
  } catch (e) { fail(res, e); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: 'Chambre introuvable' });
    res.json(rows[0]);
  } catch (e) { fail(res, e); }
};

exports.create = async (req, res) => {
  try {
    const { number, type, capacity, price_per_night, status = 'available' } = req.body;
    if (!number || !type || !capacity || price_per_night === undefined)
      return res.status(400).json({ message: 'number, type, capacity et price_per_night sont requis' });
    if (!STATUSES.includes(status))
      return res.status(400).json({ message: 'Statut invalide' });
    const [r] = await pool.query(
      'INSERT INTO rooms (number, type, capacity, price_per_night, status) VALUES (?,?,?,?,?)',
      [number, type, capacity, price_per_night, status]
    );
    res.status(201).json({ id: r.insertId, number, type, capacity, price_per_night, status });
  } catch (e) { fail(res, e); }
};

exports.update = async (req, res) => {
  try {
    const { number, type, capacity, price_per_night, status } = req.body;
    if (status && !STATUSES.includes(status))
      return res.status(400).json({ message: 'Statut invalide' });
    const [r] = await pool.query(
      `UPDATE rooms SET
         number = COALESCE(?, number),
         type = COALESCE(?, type),
         capacity = COALESCE(?, capacity),
         price_per_night = COALESCE(?, price_per_night),
         status = COALESCE(?, status)
       WHERE id = ?`,
      [number ?? null, type ?? null, capacity ?? null, price_per_night ?? null, status ?? null, req.params.id]
    );
    if (!r.affectedRows) return res.status(404).json({ message: 'Chambre introuvable' });
    res.json({ message: 'Chambre mise à jour' });
  } catch (e) { fail(res, e); }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status))
      return res.status(400).json({ message: 'Statut invalide' });
    const [r] = await pool.query('UPDATE rooms SET status = ? WHERE id = ?', [status, req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Chambre introuvable' });
    res.json({ message: 'Statut mis à jour', status });
  } catch (e) { fail(res, e); }
};

exports.remove = async (req, res) => {
  try {
    const [r] = await pool.query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Chambre introuvable' });
    res.json({ message: 'Chambre supprimée' });
  } catch (e) { fail(res, e); }
};

// Chambres libres sur une période : GET /api/rooms/available?check_in=YYYY-MM-DD&check_out=YYYY-MM-DD
exports.available = async (req, res) => {
  try {
    const { check_in, check_out } = req.query;
    if (!check_in || !check_out)
      return res.status(400).json({ message: 'check_in et check_out sont requis' });
    if (new Date(check_out) <= new Date(check_in))
      return res.status(400).json({ message: 'Dates invalides' });
    const [rows] = await pool.query(
      `SELECT * FROM rooms r
       WHERE r.status <> 'maintenance'
         AND r.id NOT IN (
           SELECT room_id FROM reservations
           WHERE status IN ('confirmed','checked_in')
             AND check_in_date < ? AND check_out_date > ?
         )
       ORDER BY r.number`,
      [check_out, check_in]
    );
    res.json(rows);
  } catch (e) { fail(res, e); }
};