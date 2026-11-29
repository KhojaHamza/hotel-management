import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { ROLES, ROLE_LABELS } from '../utils/roles'
import { formatDate } from '../utils/formatters'
import PageHeader from '../components/PageHeader'
import { PlusIcon } from '../components/Icons'
import { getUsers, createUser, updateUser, deleteUser } from '../services/userService'

const ROLE_BADGE = { admin: 'warning', manager: 'primary', receptionist: 'secondary' }
const EMPTY_FORM = { fullName: '', email: '', role: ROLES.RECEPTIONIST, password: '' }

function validate(values, isEdit) {
  const errors = {}
  if (!values.fullName.trim()) errors.fullName = 'Le nom est obligatoire'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Email invalide'
  if (!isEdit && values.password.length < 6) {
    errors.password = 'Le mot de passe doit contenir au moins 6 caractères'
  }
  if (isEdit && values.password && values.password.length < 6) {
    errors.password = 'Le mot de passe doit contenir au moins 6 caractères'
  }
  return errors
}

function Users() {
  const { user } = useAuth()

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // panel : null (fermé) | { mode: 'create' } | { mode: 'edit', id }
  const [panel, setPanel] = useState(null)
  const [values, setValues] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let ignore = false
    getUsers()
      .then((data) => { if (!ignore) setUsers(data) })
      .catch((err) => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [])

  const isSelf = (u) =>
    Boolean(user) && (u.id === user.id || (user.email && u.email === user.email))

  const isEdit = panel?.mode === 'edit'
  const editedUser = isEdit ? users.find((u) => u.id === panel.id) : null
  const editingSelf = editedUser ? isSelf(editedUser) : false

  function openCreate() {
    setPanel({ mode: 'create' })
    setValues(EMPTY_FORM)
    setErrors({})
    setError('')
    setSuccess('')
  }

  function openEdit(u) {
    setPanel({ mode: 'edit', id: u.id })
    setValues({ fullName: u.fullName, email: u.email, role: u.role, password: '' })
    setErrors({})
    setError('')
    setSuccess('')
  }

  function closePanel() {
    setPanel(null)
    setErrors({})
  }

  function handleChange(e) {
    const { name, value } = e.target
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validate(values, isEdit)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const data = {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        role: values.role,
        password: values.password,
      }
      if (isEdit) {
        await updateUser(panel.id, data)
        setSuccess('Compte mis à jour')
      } else {
        await createUser(data)
        setSuccess('Compte créé')
      }
      setUsers(await getUsers())
      closePanel()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(u) {
    if (!window.confirm(`Supprimer le compte de ${u.fullName} ?`)) return
    setError('')
    setSuccess('')
    try {
      await deleteUser(u.id)
      setUsers((prev) => prev.filter((x) => x.id !== u.id))
      setSuccess('Compte supprimé')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <PageHeader
        title="Utilisateurs"
        subtitle={loading ? 'Chargement...' : `${users.length} compte(s) du personnel`}
        action={
          !panel && (
            <button className="btn btn-primary btn-add" onClick={openCreate}>
              <PlusIcon size={18} /> Nouvel utilisateur
            </button>
          )
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {panel && (
        <div className="card mb-4">
          <div className="card-header">
            {isEdit ? `Modifier ${editedUser ? editedUser.fullName : 'le compte'}` : 'Nouveau compte'}
          </div>
          <div className="card-body p-4">
            <form onSubmit={handleSubmit} noValidate>
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="fullName" className="form-label">Nom complet</label>
                  <input
                    id="fullName"
                    name="fullName"
                    className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
                    value={values.fullName}
                    onChange={handleChange}
                  />
                  <div className="invalid-feedback">{errors.fullName}</div>
                </div>

                <div className="col-md-6">
                  <label htmlFor="email" className="form-label">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    value={values.email}
                    onChange={handleChange}
                  />
                  <div className="invalid-feedback">{errors.email}</div>
                </div>

                <div className="col-md-6">
                  <label htmlFor="role" className="form-label">Rôle</label>
                  <select
                    id="role"
                    name="role"
                    className="form-select"
                    value={values.role}
                    onChange={handleChange}
                    disabled={editingSelf}
                  >
                    {Object.values(ROLES).map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                  {editingSelf && (
                    <div className="form-text">Vous ne pouvez pas modifier votre propre rôle.</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label htmlFor="password" className="form-label">
                    {isEdit ? 'Nouveau mot de passe (facultatif)' : 'Mot de passe'}
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                    value={values.password}
                    onChange={handleChange}
                    placeholder={isEdit ? 'Laisser vide pour ne pas le changer' : '6 caractères minimum'}
                  />
                  <div className="invalid-feedback">{errors.password}</div>
                </div>
              </div>

              <div className="mt-4 d-flex gap-2">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Enregistrement...' : isEdit ? 'Enregistrer les modifications' : 'Créer le compte'}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border" role="status" /></div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Rôle</th>
                  <th>Créé le</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="4"><div className="empty-state">Aucun utilisateur.</div></td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="cell-person">
                          <span className="avatar-sm">{u.fullName.charAt(0).toUpperCase()}</span>
                          <div>
                            <div className="fw-semibold">
                              {u.fullName}{' '}
                              {isSelf(u) && <span className="badge text-bg-dark">Vous</span>}
                            </div>
                            <div className="cell-sub">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge text-bg-${ROLE_BADGE[u.role] || 'secondary'}`}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(u)}>
                            Modifier
                          </button>
                          {!isSelf(u) && (
                            <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(u)}>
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

export default Users