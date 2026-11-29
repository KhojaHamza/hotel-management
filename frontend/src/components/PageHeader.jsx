function PageHeader({ title, subtitle, action }) {
  return (
    <div className="page-head-row">
      <div>
        <h2 className="page-title">{title}</h2>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export default PageHeader