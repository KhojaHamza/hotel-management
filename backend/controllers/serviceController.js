const pool = require('../config/db');

const CATEGORIES = ['restaurant', 'laundry', 'spa', 'room_service'];

const fail = (res, e) => {
  console.error(e);
  if (e.code === 'ER_ROW_IS_REFERENCED_2')
    return res.status(409).json({ message: 'Service déjà commandé par des clients, suppression impossible' });
  res.status(500).json({ message: e.message || 'Erreur serveur' });
};

/* ---------- Catalogue des services ---------- */

// GET /api/services?category=spa
exports.getAll = async (req, res) => {
  try {
    const { category } = req.query;
    let sql = 'SELECT * FROM services';
    const p = [];
    if (category) { sql += ' WHERE category = ?'; p.push(category); }
    sql += ' ORDER BY category, name';
    const [rows] = await pool.query(sql, p);
    res.json(rows);
  } catch (e) { fail(res, e); }
};

exports.create = async (req, res) => {
  try {
    const { name, category, price } = req.body;
    if (!name || !CATEGORIES.includes(category) || price === undefined || Number(price) < 0)
      return res.status(400).json({
        message: `name, price (>= 0) et category (${CATEGORIES.join(', ')}) sont requis`,
      });
    const [r] = await pool.query(
      'INSERT INTO services (name, category, price) VALUES (?,?,?)',
      [name, category, price]
    );
    res.status(201).json({ id: r.insertId, name, category, price });
  } catch (e) { fail(res, e); }
};

exports.update = async (req, res) => {
  try {
    const { name, category, price } = req.body;
    if (category && !CATEGORIES.includes(category))
      return res.status(400).json({ message: 'Catégorie invalide' });
    if (price !== undefined && Number(price) < 0)
      return res.status(400).json({ message: 'Prix invalide' });
    const [r] = await pool.query(
      `UPDATE services SET
         name = COALESCE(?, name),
         category = COALESCE(?, category),
         price = COALESCE(?, price)
       WHERE id = ?`,
      [name ?? null, category ?? null, price ?? null, req.params.id]
    );
    if (!r.affectedRows) return res.status(404).json({ message: 'Service introuvable' });
    res.json({ message: 'Service mis à jour' });
  } catch (e) { fail(res, e); }
};

exports.remove = async (req, res) => {
  try {
    const [r] = await pool.query('DELETE FROM services WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Service introuvable' });
    res.json({ message: 'Service supprimé' });
  } catch (e) { fail(res, e); }
};

/* ---------- Services consommés pendant le séjour ---------- */

// POST /api/services/orders  { reservation_id, service_id, quantity }
exports.order = async (req, res) => {
  try {
    const { reservation_id, service_id } = req.body;
    const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);
    if (!reservation_id || !service_id || !Number.isInteger(quantity) || quantity < 1)
      return res.status(400).json({ message: 'reservation_id, service_id et quantity (entier >= 1) sont requis' });

    const [[rs]] = await pool.query('SELECT id, status FROM reservations WHERE id = ?', [reservation_id]);
    if (!rs) return res.status(404).json({ message: 'Réservation introuvable' });
    if (rs.status !== 'checked_in')
      return res.status(409).json({ message: 'Les services ne peuvent être ajoutés que pendant le séjour (réservation checked_in)' });

    const [[sv]] = await pool.query('SELECT * FROM services WHERE id = ?', [service_id]);
    if (!sv) return res.status(404).json({ message: 'Service introuvable' });

    const [r] = await pool.query(
      'INSERT INTO reservation_services (reservation_id, service_id, quantity, unit_price) VALUES (?,?,?,?)',
      [reservation_id, service_id, quantity, sv.price]
    );
    res.status(201).json({
      id: r.insertId, reservation_id, service_id, service_name: sv.name,
      quantity, unit_price: Number(sv.price), line_total: quantity * Number(sv.price),
    });
  } catch (e) { fail(res, e); }
};

// GET /api/services/reservation/:reservationId
exports.byReservation = async (req, res) => {
  try {
    const [lines] = await pool.query(
      `SELECT rsv.id, rsv.service_id, s.name AS service_name, s.category,
              rsv.quantity, rsv.unit_price,
              (rsv.quantity * rsv.unit_price) AS line_total, rsv.ordered_at
       FROM reservation_services rsv
       JOIN services s ON s.id = rsv.service_id
       WHERE rsv.reservation_id = ?
       ORDER BY rsv.ordered_at`,
      [req.params.reservationId]
    );
    const total = lines.reduce((sum, l) => sum + Number(l.line_total), 0);
    res.json({ reservation_id: Number(req.params.reservationId), services: lines, services_total: total });
  } catch (e) { fail(res, e); }
};

// DELETE /api/services/orders/:lineId
exports.removeOrder = async (req, res) => {
  try {
    const [[line]] = await pool.query(
      `SELECT rsv.id, rs.status FROM reservation_services rsv
       JOIN reservations rs ON rs.id = rsv.reservation_id
       WHERE rsv.id = ?`,
      [req.params.lineId]
    );
    if (!line) return res.status(404).json({ message: 'Ligne de service introuvable' });
    if (line.status !== 'checked_in')
      return res.status(409).json({ message: 'Modification impossible : le séjour est terminé' });
    await pool.query('DELETE FROM reservation_services WHERE id = ?', [req.params.lineId]);
    res.json({ message: 'Service retiré' });
  } catch (e) { fail(res, e); }
};