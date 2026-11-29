const pool = require('../config/db');

const fail = (res, e) => {
  console.error(e);
  res.status(500).json({ message: e.message || 'Erreur serveur' });
};

const BASE_SELECT = `
  SELECT rs.*,
         CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
         r.number AS room_number
  FROM reservations rs
  JOIN customers c ON c.id = rs.customer_id
  JOIN rooms r ON r.id = rs.room_id`;

// PATCH /api/reservations/:id/checkin
exports.checkIn = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[rs]] = await conn.query('SELECT * FROM reservations WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!rs) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation introuvable' });
    }
    if (rs.status !== 'confirmed') {
      await conn.rollback();
      return res.status(409).json({ message: `Check-in impossible : réservation ${rs.status}` });
    }
    const [[room]] = await conn.query('SELECT * FROM rooms WHERE id = ? FOR UPDATE', [rs.room_id]);
    if (!room || room.status !== 'available') {
      await conn.rollback();
      return res.status(409).json({ message: `Chambre non disponible (statut : ${room ? room.status : 'inconnu'})` });
    }
    await conn.query("UPDATE reservations SET status = 'checked_in' WHERE id = ?", [rs.id]);
    await conn.query("UPDATE rooms SET status = 'occupied' WHERE id = ?", [rs.room_id]);
    await conn.commit();
    res.json({ message: 'Check-in effectué', reservation_status: 'checked_in', room_status: 'occupied' });
  } catch (e) {
    await conn.rollback();
    fail(res, e);
  } finally {
    conn.release();
  }
};

// PATCH /api/reservations/:id/checkout
exports.checkOut = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[rs]] = await conn.query('SELECT * FROM reservations WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!rs) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation introuvable' });
    }
    if (rs.status !== 'checked_in') {
      await conn.rollback();
      return res.status(409).json({ message: `Check-out impossible : réservation ${rs.status}` });
    }
    await conn.query("UPDATE reservations SET status = 'checked_out' WHERE id = ?", [rs.id]);
    await conn.query("UPDATE rooms SET status = 'cleaning' WHERE id = ?", [rs.room_id]);

    // Solde restant : chambre + services consommés - paiements déjà reçus
    const [[sv]] = await conn.query(
      'SELECT COALESCE(SUM(quantity * unit_price), 0) AS total FROM reservation_services WHERE reservation_id = ?',
      [rs.id]
    );
    const [[pay]] = await conn.query(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE reservation_id = ?',
      [rs.id]
    );
    await conn.commit();

    const total = Number(rs.total_amount) + Number(sv.total);
    res.json({
      message: 'Check-out effectué',
      reservation_status: 'checked_out',
      room_status: 'cleaning',
      room_total: Number(rs.total_amount),
      services_total: Number(sv.total),
      paid: Number(pay.total),
      balance_due: total - Number(pay.total),
    });
  } catch (e) {
    await conn.rollback();
    fail(res, e);
  } finally {
    conn.release();
  }
};

// GET /api/reservations/current : clients actuellement dans l'hôtel
exports.current = async (req, res) => {
  try {
    const [rows] = await pool.query(BASE_SELECT + " WHERE rs.status = 'checked_in' ORDER BY rs.check_out_date");
    res.json(rows);
  } catch (e) { fail(res, e); }
};

// GET /api/reservations/arrivals : arrivées prévues aujourd'hui
exports.arrivals = async (req, res) => {
  try {
    const [rows] = await pool.query(BASE_SELECT + " WHERE rs.status = 'confirmed' AND rs.check_in_date = CURDATE()");
    res.json(rows);
  } catch (e) { fail(res, e); }
};

// GET /api/reservations/departures : départs prévus aujourd'hui
exports.departures = async (req, res) => {
  try {
    const [rows] = await pool.query(BASE_SELECT + " WHERE rs.status = 'checked_in' AND rs.check_out_date = CURDATE()");
    res.json(rows);
  } catch (e) { fail(res, e); }
};