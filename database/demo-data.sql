-- Données de démonstration (clients, réservations, paiements, services)
-- Rejouable : supprime d'abord les anciennes données de démo (clients en @demo.tn).
-- Les dates sont relatives à aujourd'hui, le dashboard reste donc cohérent.
SET NAMES utf8mb4;

DROP TEMPORARY TABLE IF EXISTS demo_cust, demo_spec, demo_orders, demo_res;

-- ========== 1. Nettoyage des anciennes données de démo ==========
DELETE p FROM payments p
  JOIN reservations rs ON rs.id = p.reservation_id
  JOIN customers c ON c.id = rs.customer_id
  WHERE c.email LIKE '%@demo.tn';

DELETE x FROM reservation_services x
  JOIN reservations rs ON rs.id = x.reservation_id
  JOIN customers c ON c.id = rs.customer_id
  WHERE c.email LIKE '%@demo.tn';

DELETE rs FROM reservations rs
  JOIN customers c ON c.id = rs.customer_id
  WHERE c.email LIKE '%@demo.tn';

DELETE FROM customers WHERE email LIKE '%@demo.tn';

-- ========== 2. Catalogue de services (ajoutés seulement s'ils n'existent pas) ==========
INSERT INTO services (name, category, price)
SELECT d.name, d.category, d.price
FROM (
  SELECT 'Petit-déjeuner buffet' AS name, 'restaurant' AS category, 18.00 AS price
  UNION ALL SELECT 'Dîner à la carte', 'restaurant', 45.00
  UNION ALL SELECT 'Blanchisserie (par pièce)', 'laundry', 6.00
  UNION ALL SELECT 'Massage relaxant 60 min', 'spa', 90.00
  UNION ALL SELECT 'Accès spa et hammam', 'spa', 35.00
  UNION ALL SELECT 'Room service - plateau repas', 'room_service', 30.00
  UNION ALL SELECT 'Room service - boissons', 'room_service', 12.00
) d
WHERE NOT EXISTS (SELECT 1 FROM services s WHERE s.name = d.name);

-- ========== 3. Clients ==========
CREATE TEMPORARY TABLE demo_cust (
  k INT PRIMARY KEY,
  first_name VARCHAR(80), last_name VARCHAR(80),
  email VARCHAR(150), phone VARCHAR(30), address VARCHAR(255)
) DEFAULT CHARSET=utf8mb4;

INSERT INTO demo_cust VALUES
 (1,'Sami','Trabelsi','sami.trabelsi@demo.tn','+216 98 214 530','Sousse, Tunisie'),
 (2,'Amel','Ben Salah','amel.bensalah@demo.tn','+216 22 345 671','Tunis, Tunisie'),
 (3,'Karim','Jlassi','karim.jlassi@demo.tn','+216 55 128 904','Sfax, Tunisie'),
 (4,'Nour','Gharbi','nour.gharbi@demo.tn','+216 97 662 418','Monastir, Tunisie'),
 (5,'Yassine','Mansouri','yassine.mansouri@demo.tn','+216 29 774 305','Nabeul, Tunisie'),
 (6,'Ines','Khelifi','ines.khelifi@demo.tn','+216 52 936 127','Bizerte, Tunisie'),
 (7,'Amine','Ayari','amine.ayari@demo.tn','+216 93 480 256','Gabès, Tunisie'),
 (8,'Rania','Chaabane','rania.chaabane@demo.tn','+216 24 819 763','Kairouan, Tunisie'),
 (9,'Hichem','Dridi','hichem.dridi@demo.tn','+216 96 305 842','Sousse, Tunisie'),
 (10,'Salma','Bouzid','salma.bouzid@demo.tn','+216 50 427 193','Tunis, Tunisie'),
 (11,'Walid','Hamdi','walid.hamdi@demo.tn','+216 99 561 380','Mahdia, Tunisie'),
 (12,'Fatma','Zouari','fatma.zouari@demo.tn','+216 21 738 654','Sfax, Tunisie'),
 (13,'Marc','Dupont','marc.dupont@demo.tn','+33 6 12 34 56 78','Paris, France'),
 (14,'Sophie','Laurent','sophie.laurent@demo.tn','+33 6 98 76 54 32','Lyon, France'),
 (15,'Ahmed','Belhadj','ahmed.belhadj@demo.tn','+213 550 12 34 56','Alger, Algérie'),
 (16,'Leila','Mejri','leila.mejri@demo.tn','+216 54 290 718','Tozeur, Tunisie'),
 (17,'Oussama','Ben Ali','oussama.benali@demo.tn','+216 28 653 047','Ariana, Tunisie'),
 (18,'Emma','Schneider','emma.schneider@demo.tn','+49 151 2345 6789','Berlin, Allemagne');

INSERT INTO customers (first_name, last_name, email, phone, address)
SELECT first_name, last_name, email, phone, address FROM demo_cust;

-- ========== 4. Réservations ==========
-- cust = n° du client ci-dessus ; room_idx = n° de la chambre (1 = la première créée)
-- in_off / out_off = décalage en jours par rapport à aujourd'hui (négatif = passé)
-- p1 = acompte en % du total (payé à l'arrivée), p2 = % supplémentaire payé au départ
CREATE TEMPORARY TABLE demo_spec (
  cust INT, room_idx INT, in_off INT, out_off INT,
  status VARCHAR(12), p1 INT, p2 INT
) DEFAULT CHARSET=utf8mb4;

INSERT INTO demo_spec VALUES
 -- Juin
 (1,1,-178,-175,'checked_out',30,70),
 (2,2,-170,-166,'checked_out',30,70),
 -- Juillet
 (4,4,-148,-144,'checked_out',30,70),
 (13,1,-140,-133,'checked_out',30,70),
 (14,2,-128,-122,'checked_out',30,70),
 -- Août
 (6,3,-118,-112,'checked_out',30,70),
 (15,6,-115,-109,'checked_out',30,70),
 (7,1,-110,-104,'checked_out',30,70),
 (9,4,-105,-99,'checked_out',30,70),
 (18,5,-100,-93,'checked_out',30,70),
 -- Septembre
 (11,7,-88,-84,'checked_out',30,70),
 (3,1,-85,-81,'checked_out',30,70),
 (12,6,-80,-76,'checked_out',30,70),
 (16,4,-75,-70,'checked_out',30,70),
 -- Octobre
 (17,2,-62,-57,'checked_out',30,70),
 (1,3,-55,-51,'checked_out',30,70),
 (14,7,-50,-44,'checked_out',30,70),
 (15,4,-40,-35,'checked_out',30,70),
 (5,5,-36,-31,'checked_out',30,70),
 -- Novembre
 (6,2,-30,-25,'checked_out',30,70),
 (10,3,-26,-21,'checked_out',30,70),
 (13,7,-24,-18,'checked_out',30,70),
 (12,6,-20,-14,'checked_out',30,70),
 (7,2,-14,-8,'checked_out',30,70),
 (16,3,-12,-7,'checked_out',30,70),
 (8,7,-10,-6,'checked_out',30,70),
 (3,1,-10,-5,'checked_out',30,70),
 (17,6,-9,-4,'checked_out',30,40),
 (14,2,-7,-2,'checked_out',30,70),
 (5,3,-6,-1,'checked_out',30,40),
 (4,4,-5,0,'checked_out',30,0),
 -- Séjours en cours (dont un départ aujourd'hui)
 (9,1,-3,0,'checked_in',50,0),
 (12,2,-1,3,'checked_in',50,0),
 (18,3,0,4,'checked_in',50,0),
 -- Réservations confirmées (dont une arrivée aujourd'hui)
 (10,5,0,3,'confirmed',0,0),
 (13,1,1,5,'confirmed',30,0),
 (16,6,2,6,'confirmed',0,0),
 (1,7,3,8,'confirmed',30,0),
 (15,4,5,9,'confirmed',0,0),
 (6,2,6,10,'confirmed',30,0),
 (17,3,8,12,'confirmed',0,0),
 (3,5,10,14,'confirmed',30,0),
 -- Réservations annulées
 (8,4,-60,-56,'cancelled',0,0),
 (15,6,-100,-97,'cancelled',0,0),
 (7,5,-20,-17,'cancelled',0,0),
 (12,5,-4,-1,'cancelled',0,0),
 (11,7,11,14,'cancelled',0,0);

INSERT INTO reservations (customer_id, room_id, check_in_date, check_out_date, status, total_amount, created_at)
SELECT c.id, rr.id,
       DATE_ADD(CURDATE(), INTERVAL s.in_off DAY),
       DATE_ADD(CURDATE(), INTERVAL s.out_off DAY),
       s.status,
       (s.out_off - s.in_off) * rr.price_per_night,
       TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL LEAST(s.in_off - 5, -1) DAY), '09:00:00')
FROM demo_spec s
JOIN demo_cust dc ON dc.k = s.cust
JOIN customers c ON c.email = dc.email
JOIN (SELECT id, price_per_night, ROW_NUMBER() OVER (ORDER BY id) AS k FROM rooms) rr
  ON rr.k = s.room_idx;

-- Table de correspondance : réservation créée <-> ligne du tableau ci-dessus
CREATE TEMPORARY TABLE demo_res AS
SELECT rs.id AS rid, s.cust, s.in_off, s.out_off, s.p1, s.p2
FROM demo_spec s
JOIN demo_cust dc ON dc.k = s.cust
JOIN customers c ON c.email = dc.email
JOIN (SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS k FROM rooms) rr ON rr.k = s.room_idx
JOIN reservations rs ON rs.customer_id = c.id
                    AND rs.room_id = rr.id
                    AND rs.check_in_date = DATE_ADD(CURDATE(), INTERVAL s.in_off DAY);

-- ========== 5. Services consommés ==========
-- svc : 1 petit-déj, 2 dîner, 3 blanchisserie, 4 massage, 5 spa/hammam, 6 plateau repas, 7 boissons
CREATE TEMPORARY TABLE demo_orders (
  cust INT, in_off INT, svc INT, qty INT, d_off INT
) DEFAULT CHARSET=utf8mb4;

INSERT INTO demo_orders VALUES
 (13,-140,1,4,1),(14,-128,4,1,2),(6,-118,5,2,1),(18,-100,2,2,3),
 (15,-115,3,6,2),(3,-85,1,3,1),(16,-75,4,1,3),(17,-62,2,2,2),
 (14,-50,5,2,2),(6,-30,6,1,1),(10,-26,1,5,1),(13,-24,4,2,3),
 (12,-20,2,2,2),(7,-14,7,3,1),(16,-12,3,4,2),(8,-10,6,2,1),
 (3,-10,4,1,2),(17,-9,2,2,1),(5,-6,1,3,1),(14,-7,5,1,1),
 (4,-5,6,1,2),(9,-3,2,2,1),(12,-1,1,2,0),(18,0,7,2,0);

INSERT INTO reservation_services (reservation_id, service_id, quantity, unit_price, ordered_at)
SELECT d.rid, sv.id, o.qty, sv.price,
       TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL (o.in_off + o.d_off) DAY), '20:00:00')
FROM demo_orders o
JOIN demo_res d ON d.cust = o.cust AND d.in_off = o.in_off
JOIN services sv ON sv.name = ELT(o.svc,
  'Petit-déjeuner buffet', 'Dîner à la carte', 'Blanchisserie (par pièce)',
  'Massage relaxant 60 min', 'Accès spa et hammam',
  'Room service - plateau repas', 'Room service - boissons');

-- ========== 6. Paiements (calculés sur chambre + services) ==========
-- Acomptes
INSERT INTO payments (reservation_id, amount, method, paid_at)
SELECT d.rid, ROUND(t.total * d.p1 / 100, 2), 'card',
       TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL LEAST(d.in_off, -1) DAY), '11:00:00')
FROM demo_res d
JOIN (
  SELECT rs.id,
         rs.total_amount + COALESCE(
           (SELECT SUM(x.quantity * x.unit_price) FROM reservation_services x WHERE x.reservation_id = rs.id), 0) AS total
  FROM reservations rs
) t ON t.id = d.rid
WHERE d.p1 > 0;

-- Paiements au départ
INSERT INTO payments (reservation_id, amount, method, paid_at)
SELECT d.rid,
       ROUND(t.total * (d.p1 + d.p2) / 100, 2) - ROUND(t.total * d.p1 / 100, 2),
       ELT(1 + MOD(d.rid, 3), 'cash', 'card', 'transfer'),
       TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL d.out_off DAY), '12:00:00')
FROM demo_res d
JOIN (
  SELECT rs.id,
         rs.total_amount + COALESCE(
           (SELECT SUM(x.quantity * x.unit_price) FROM reservation_services x WHERE x.reservation_id = rs.id), 0) AS total
  FROM reservations rs
) t ON t.id = d.rid
WHERE d.p2 > 0;

-- ========== 7. États des chambres cohérents avec les séjours ==========
UPDATE rooms r
JOIN (SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS k FROM rooms) x ON x.id = r.id
SET r.status = CASE
  WHEN x.k IN (1, 2, 3) THEN 'occupied'
  WHEN x.k = 4 THEN 'cleaning'
  WHEN x.k = 8 THEN 'maintenance'
  ELSE 'available'
END;

-- Résumé affiché à la fin
SELECT status, COUNT(*) AS nb FROM reservations GROUP BY status;