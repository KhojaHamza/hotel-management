const pool = require('../config/db');

const fail = (res, e) => {
  console.error(e);
  res.status(500).json({ message: e.message || 'Erreur serveur' });
};

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s));

const BASE_SELECT = `
  SELECT rs.*,
         CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
         r.number AS room_number, r.type AS room_type
  FROM reservations rs
  JOIN customers c ON c.id = rs.customer_id
  JOIN rooms r ON r.id = rs.room_id`;

// GET /api/reservations?status=confirmed
exports.getAll = async (req, res) => {
  try {
    const { status } = req.query;
    let sql = BASE_SELECT;
    const p = [];
    if (status) { sql += ' WHERE rs.status = ?'; p.push(status); }
    sql += ' ORDER BY rs.check_in_date DESC';
    const [rows] = await pool.query(sql, p);
    res.json(rows);
  } catch (e) { fail(res, e); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(BASE_SELECT + ' WHERE rs.id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ message: 'Réservation introuvable' });
    res.json(rows[0]);
  } catch (e) { fail(res, e); }
};

// POST /api/reservations  { customer_id, room_id, check_in_date, check_out_date }
exports.create = async (req, res) => {
  try {
    const { customer_id, room_id, check_in_date, check_out_date } = req.body;
    if (!customer_id || !room_id || !isDate(check_in_date) || !isDate(check_out_date))
      return res.status(400).json({
        message: 'customer_id, room_id, check_in_date et check_out_date (YYYY-MM-DD) sont requis',
      });

    const nights = Math.round((new Date(check_out_date) - new Date(check_in_date)) / 86400000);
    if (nights < 1)
      return res.status(400).json({ message: 'La date de départ doit être après la date d\'arrivée' });

    const [[customer]] = await pool.query('SELECT id FROM customers WHERE id = ?', [customer_id]);
    if (!customer) return res.status(404).json({ message: 'Client introuvable' });

    const [[room]] = await pool.query('SELECT * FROM rooms WHERE id = ?', [room_id]);
    if (!room) return res.status(404).json({ message: 'Chambre introuvable' });
    if (room.status === 'maintenance')
      return res.status(409).json({ message: 'Chambre en maintenance' });

    const [conflict] = await pool.query(
      `SELECT id FROM reservations
       WHERE room_id = ? AND status IN ('confirmed','checked_in')
         AND check_in_date < ? AND check_out_date > ?`,
      [room_id, check_out_date, check_in_date]
    );
    if (conflict.length)
      return res.status(409).json({ message: 'Chambre déjà réservée sur cette période' });

    const total_amount = nights * Number(room.price_per_night);
    const [r] = await pool.query(
      `INSERT INTO reservations (customer_id, room_id, check_in_date, check_out_date, status, total_amount)
       VALUES (?,?,?,?, 'confirmed', ?)`,
      [customer_id, room_id, check_in_date, check_out_date, total_amount]
    );
    res.status(201).json({
      id: r.insertId, customer_id, room_id, check_in_date, check_out_date,
      status: 'confirmed', nights, total_amount,
    });
  } catch (e) { fail(res, e); }
};

// PATCH /api/reservations/:id/cancel
exports.cancel = async (req, res) => {
  try {
    const [[rs]] = await pool.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
    if (!rs) return res.status(404).json({ message: 'Réservation introuvable' });
    if (rs.status !== 'confirmed')
      return res.status(409).json({ message: 'Seule une réservation confirmée peut être annulée' });
    await pool.query("UPDATE reservations SET status = 'cancelled' WHERE id = ?", [rs.id]);
    res.json({ message: 'Réservation annulée', status: 'cancelled' });
  } catch (e) { fail(res, e); }
};