import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ROLES } from '../utils/roles'
import PageHeader from '../components/PageHeader'
import { SearchIcon, PlusIcon } from '../components/Icons'
import { deleteCustomer, getCustomers } from '../services/customerService'

function Customers() {
  const { hasRole } = useAuth()
  const canDelete = hasRole([ROLES.ADMIN, ROLES.MANAGER])

  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let ignore = false

    getCustomers()
      .then((data) => { if (!ignore) setCustomers(data) })
      .catch((err) => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })

    return () => { ignore = true }
  }, [])

  const handleDelete = async (customer) => {
    if (!window.confirm(`Supprimer ${customer.firstName} ${customer.lastName} ?`)) return
    setError('')
    try {
      await deleteCustomer(customer.id)
      setCustomers((prev) => prev.filter((c) => c.id !== customer.id))
    } catch (err) {
      setError(err.message)
    }
  }

  const term = search.trim().toLowerCase()
  const filteredCustomers = customers.filter((c) =>
    `${c.firstName} ${c.lastName}`.toLowerCase().includes(term) ||
    c.email.toLowerCase().includes(term) ||
    c.phone.includes(term)
  )

  const initials = (c) =>
    `${(c.firstName || '').charAt(0)}${(c.lastName || '').charAt(0)}`.toUpperCase()

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle={loading ? 'Chargement...' : `${filteredCustomers.length} client(s) affiché(s) sur ${customers.length}`}
        action={
          <Link to="/customers/new" className="btn btn-primary btn-add">
            <PlusIcon size={18} /> Nouveau client
          </Link>
        }
      />

      <div className="toolbar">
        <div className="search-box">
          <SearchIcon size={18} />
          <input
            className="form-control"
            placeholder="Rechercher par nom, email ou téléphone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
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
                  <th>Client</th>
                  <th>Téléphone</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={3}>
                      <div className="empty-state">Aucun client trouvé.</div>
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="cell-person">
                          <span className="avatar-sm">{initials(customer)}</span>
                          <div>
                            <Link
                              to={`/customers/${customer.id}`}
                              className="fw-semibold text-decoration-none"
                              style={{ color: 'var(--navy-900)' }}
                            >
                              {customer.firstName} {customer.lastName}
                            </Link>
                            <div className="cell-sub">{customer.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{customer.phone}</td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/customers/${customer.id}`} className="btn btn-sm btn-outline-secondary">
                            Voir
                          </Link>
                          <Link to={`/customers/${customer.id}/edit`} className="btn btn-sm btn-outline-primary">
                            Modifier
                          </Link>
                          {canDelete && (
                            <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(customer)}>
                              Supprimer
                            </button>
                          )}
                        </div>
                      </td>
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

export default Customers