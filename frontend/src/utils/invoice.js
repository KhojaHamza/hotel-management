import { jsPDF } from 'jspdf'
import { RESERVATION_STATUS_LABELS } from './reservationConstants'
import { PAYMENT_METHOD_LABELS } from './paymentConstants'

export function generateInvoice({ reservation, customer, room, orders, services, payments, totals }) {
  const doc = new jsPDF()
  let y = 20

  const nextLine = (gap = 7) => {
    y += gap
    if (y > 275) {
      doc.addPage()
      y = 20
    }
  }
  const row = (left, right, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.text(left, 14, y)
    if (right !== undefined) doc.text(right, 196, y, { align: 'right' })
    nextLine()
  }

  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text('Facture - Hotel Manager', 14, y)
  nextLine(10)

  doc.setFontSize(11)
  row(`Facture n° ${reservation.id}`, new Date().toLocaleDateString('fr-FR'))
  row(`Client : ${customer ? `${customer.firstName} ${customer.lastName}` : '-'}`)
  row(`Chambre : ${room ? `${room.number} (${room.type})` : '-'}`)
  row(`Séjour : du ${reservation.checkInDate} au ${reservation.checkOutDate}`)
  row(`Statut : ${RESERVATION_STATUS_LABELS[reservation.status]}`)
  nextLine(4)

  row('Détail', 'Montant', true)
  row('Hébergement', `${reservation.totalAmount} DT`)
  orders.forEach((o) => {
    const service = services.find((s) => s.id === o.serviceId)
    row(`${service ? service.name : 'Service'} x ${o.quantity}`, `${o.unitPrice * o.quantity} DT`)
  })
  nextLine(4)

  row('Total dû', `${totals.total} DT`, true)
  row('Déjà payé', `${totals.paid} DT`)
  row('Solde restant', `${totals.balance} DT`, true)

  if (payments.length > 0) {
    nextLine(4)
    row('Paiements', undefined, true)
    payments.forEach((p) => {
      row(
        `${new Date(p.paidAt).toLocaleDateString('fr-FR')} - ${PAYMENT_METHOD_LABELS[p.method]}`,
        `${p.amount} DT`
      )
    })
  }

  doc.save(`facture-reservation-${reservation.id}.pdf`)
}