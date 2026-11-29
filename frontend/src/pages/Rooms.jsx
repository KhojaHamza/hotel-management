import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ROLES } from '../utils/roles'
import { ROOM_STATUS_LABELS } from '../utils/roomConstants'
import { formatPrice } from '../utils/formatters'
import RoomStatusBadge from '../components/RoomStatusBadge'
import PageHeader from '../components/PageHeader'
import { SearchIcon, PlusIcon } from '../components/Icons'
import { deleteRoom, getRooms } from '../services/roomService'

function Rooms() {
  const { hasRole } = useAuth()
  const canManage = hasRole([ROLES.ADMIN, ROLES.MANAGER])
  const canDelete = hasRole([ROLES.ADMIN])

  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    let ignore = false

    getRooms()
      .then((data) => { if (!ignore) setRooms(data) })
      .catch((err) => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })

    return () => { ignore = true }
  }, [])

  const handleDelete = async (room) => {
    if (!window.confirm(`Supprimer la chambre ${room.number} ?`)) return
    setError('')
    try {
      await deleteRoom(room.id)
      setRooms((prev) => prev.filter((r) => r.id !== room.id))
    } catch (err) {
      setError(err.message)
    }
  }

  // Valeur dérivée : calculée à chaque rendu, pas stockée dans un état
  const filteredRooms = rooms.filter(
    (room) =>
      room.number.toLowerCase().includes(search.trim().toLowerCase()) &&
      (statusFilter === '' || room.status === statusFilter)
  )

  return (
    <div>
      <PageHeader
        title="Chambres"
        subtitle={loading ? 'Chargement...' : `${filteredRooms.length} chambre(s) affichée(s) sur ${rooms.length}`}
        action={
          canManage && (
            <Link to="/rooms/new" className="btn btn-primary btn-add">
              <PlusIcon size={18} /> Nouvelle chambre
            </Link>
          )
        }
      />

      <div className="toolbar">
        <div className="search-box">
          <SearchIcon size={18} />
          <input
            className="form-control"
            placeholder="Rechercher par numéro..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Tous les états</option>
          {Object.entries(ROOM_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border" role="status" /></div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Type</th>
                  <th>Capacité</th>
                  <th>Tarif / nuit</th>
                  <th>État</th>
                  {canManage && <th className="text-end">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredRooms.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 6 : 5}>
                      <div className="empty-state">Aucune chambre trouvée.</div>
                    </td>
                  </tr>
                ) : (
                  filteredRooms.map((room) => (
                    <tr key={room.id}>
                      <td><span className="num-pill">{room.number}</span></td>
                      <td>{room.type}</td>
                      <td>{room.capacity} pers.</td>
                      <td className="fw-semibold">{formatPrice(room.pricePerNight)}</td>
                      <td><RoomStatusBadge status={room.status} /></td>
                      {canManage && (
                        <td>
                          <div className="table-actions">
                            <Link to={`/rooms/${room.id}/edit`} className="btn btn-sm btn-outline-primary">
                              Modifier
                            </Link>
                            {canDelete && (<button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(room)}>Supprimer</button>)}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Rooms