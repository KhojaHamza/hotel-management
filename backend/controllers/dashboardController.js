const pool = require('../config/db');

const round2 = (n) => Math.round(Number(n) * 100) / 100;

const fail = (res, e) => {
  console.error(e);
  res.status(500).json({ message: e.message || 'Erreur serveur' });
};

// GET /api/dashboard
exports.stats = async (req, res) => {
  try {
    // Chambres par statut
    const [roomRows] = await pool.query('SELECT status, COUNT(*) AS n FROM rooms GROUP BY status');
    const rooms = { total: 0, available: 0, occupied: 0, cleaning: 0, maintenance: 0 };
    for (const r of roomRows) {
      rooms[r.status] = Number(r.n);
      rooms.total += Number(r.n);
    }
    const sellable = rooms.total - rooms.maintenance;
    const occupancy_rate = sellable > 0 ? Math.round((rooms.occupied / sellable) * 100) : 0;

    // Mouvements du jour
    const [[arr]] = await pool.query(
      "SELECT COUNT(*) AS n FROM reservations WHERE status = 'confirmed' AND check_in_date = CURDATE()"
    );
    const [[dep]] = await pool.query(
      "SELECT COUNT(*) AS n FROM reservations WHERE status = 'checked_in' AND check_out_date = CURDATE()"
    );
    const [[inHouse]] = await pool.query(
      "SELECT COUNT(*) AS n FROM reservations WHERE status = 'checked_in'"
    );

    // Revenus (somme des paiements encaissés)
    const [[today]] = await pool.query(
      'SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE DATE(paid_at) = CURDATE()'
    );
    const [[month]] = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS n FROM payments
       WHERE YEAR(paid_at) = YEAR(CURDATE()) AND MONTH(paid_at) = MONTH(CURDATE())`
    );
    const [byMethod] = await pool.query(
      `SELECT method, COALESCE(SUM(amount), 0) AS total FROM payments
       WHERE YEAR(paid_at) = YEAR(CURDATE()) AND MONTH(paid_at) = MONTH(CURDATE())
       GROUP BY method`
    );

    // Soldes impayés (séjours en cours ou terminés)
    const [open] = await pool.query(
      `SELECT rs.id AS reservation_id, rs.status,
              CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
              r.number AS room_number,
              (rs.total_amount + COALESCE(
                 (SELECT SUM(quantity * unit_price) FROM reservation_services WHERE reservation_id = rs.id), 0)) AS total,
              COALESCE((SELECT SUM(amount) FROM payments WHERE reservation_id = rs.id), 0) AS paid
       FROM reservations rs
       JOIN customers c ON c.id = rs.customer_id
       JOIN rooms r ON r.id = rs.room_id
       WHERE rs.status IN ('checked_in', 'checked_out')`
    );
    const unpaid = open
      .map((o) => ({ ...o, total: round2(o.total), paid: round2(o.paid), balance_due: round2(o.total - o.paid) }))
      .filter((o) => o.balance_due > 0)
      .sort((a, b) => b.balance_due - a.balance_due);

    res.json({
      rooms,
      occupancy_rate,
      arrivals_today: Number(arr.n),
      departures_today: Number(dep.n),
      guests_in_house: Number(inHouse.n),
      revenue: {
        today: round2(today.n),
        month: round2(month.n),
        by_method_month: byMethod.map((m) => ({ method: m.method, total: round2(m.total) })),
      },
      unpaid: {
        count: unpaid.length,
        total: round2(unpaid.reduce((s, u) => s + u.balance_due, 0)),
        reservations: unpaid.slice(0, 10),
      },
    });
  } catch (e) { fail(res, e); }
};