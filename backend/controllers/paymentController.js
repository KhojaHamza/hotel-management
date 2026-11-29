const pool = require('../config/db');

const METHODS = ['cash', 'card', 'transfer'];
const round2 = (n) => Math.round(Number(n) * 100) / 100;

const fail = (res, e) => {
  console.error(e);
  res.status(500).json({ message: e.message || 'Erreur serveur' });
};

// Construit la facture d'une réservation (db = pool ou connexion de transaction)
async function buildInvoice(db, reservationId) {
  const [[rs]] = await db.query(
    `SELECT rs.id, rs.status, rs.check_in_date, rs.check_out_date, rs.total_amount,
            DATEDIFF(rs.check_out_date, rs.check_in_date) AS nights,
            CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
            r.number AS room_number, r.price_per_night
     FROM reservations rs
     JOIN customers c ON c.id = rs.customer_id
     JOIN rooms r ON r.id = rs.room_id
     WHERE rs.id = ?`,
    [reservationId]
  );
  if (!rs) return null;

  const [services] = await db.query(
    `SELECT s.name AS service_name, s.category, rsv.quantity, rsv.unit_price,
            (rsv.quantity * rsv.unit_price) AS line_total, rsv.ordered_at
     FROM reservation_services rsv
     JOIN services s ON s.id = rsv.service_id
     WHERE rsv.reservation_id = ?
     ORDER BY rsv.ordered_at`,
    [reservationId]
  );
  const [payments] = await db.query(
    'SELECT id, amount, method, paid_at FROM payments WHERE reservation_id = ? ORDER BY paid_at',
    [reservationId]
  );

  const room_total = round2(rs.total_amount);
  const services_total = round2(services.reduce((s, l) => s + Number(l.line_total), 0));
  const total = round2(room_total + services_total);
  const paid = round2(payments.reduce((s, p) => s + Number(p.amount), 0));
  const balance_due = round2(total - paid);

  return {
    reservation_id: rs.id,
    status: rs.status,
    customer_name: rs.customer_name,
    room_number: rs.room_number,
    check_in_date: rs.check_in_date,
    check_out_date: rs.check_out_date,
    nights: rs.nights,
    price_per_night: Number(rs.price_per_night),
    room_total,
    services,
    services_total,
    total,
    payments,
    paid,
    balance_due,
    fully_paid: balance_due <= 0,
  };
}

// GET /api/payments/invoice/:reservationId
exports.invoice = async (req, res) => {
  try {
    const inv = await buildInvoice(pool, req.params.reservationId);
    if (!inv) return res.status(404).json({ message: 'Réservation introuvable' });
    res.json(inv);
  } catch (e) { fail(res, e); }
};

// POST /api/payments  { reservation_id, amount, method }
exports.pay = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { reservation_id, method } = req.body;
    const amount = round2(req.body.amount);
    if (!reservation_id || !(amount > 0) || !METHODS.includes(method)) {
      return res.status(400).json({
        message: `reservation_id, amount (> 0) et method (${METHODS.join(', ')}) sont requis`,
      });
    }

    await conn.beginTransaction();
    const [[lock]] = await conn.query('SELECT id FROM reservations WHERE id = ? FOR UPDATE', [reservation_id]);
    if (!lock) {
      await conn.rollback();
      return res.status(404).json({ message: 'Réservation introuvable' });
    }

    const inv = await buildInvoice(conn, reservation_id);
    if (inv.status === 'cancelled') {
      await conn.rollback();
      return res.status(409).json({ message: 'Réservation annulée : paiement impossible' });
    }
    if (amount > inv.balance_due) {
      await conn.rollback();
      return res.status(409).json({
        message: `Montant supérieur au solde restant (${inv.balance_due})`,
        balance_due: inv.balance_due,
      });
    }

    const [r] = await conn.query(
      'INSERT INTO payments (reservation_id, amount, method) VALUES (?,?,?)',
      [reservation_id, amount, method]
    );
    await conn.commit();

    const balance_due = round2(inv.balance_due - amount);
    res.status(201).json({
      id: r.insertId, reservation_id, amount, method,
      total: inv.total, paid: round2(inv.paid + amount), balance_due, fully_paid: balance_due <= 0,
    });
  } catch (e) {
    await conn.rollback();
    fail(res, e);
  } finally {
    conn.release();
  }
};

// GET /api/payments?reservation_id=1
exports.history = async (req, res) => {
  try {
    const { reservation_id } = req.query;
    let sql = `SELECT p.*, CONCAT(c.first_name, ' ', c.last_name) AS customer_name, r.number AS room_number
               FROM payments p
               JOIN reservations rs ON rs.id = p.reservation_id
               JOIN customers c ON c.id = rs.customer_id
               JOIN rooms r ON r.id = rs.room_id`;
    const p = [];
    if (reservation_id) { sql += ' WHERE p.reservation_id = ?'; p.push(reservation_id); }
    sql += ' ORDER BY p.paid_at DESC';
    const [rows] = await pool.query(sql, p);
    res.json(rows);
  } catch (e) { fail(res, e); }
};