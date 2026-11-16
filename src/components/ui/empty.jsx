export function EmptyState({ title, description, action, icon }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      {icon ? (
        <div className="mb-4 h-10 w-10 flex items-center justify-center rounded-full bg-surface-container text-outline border border-outline-variant">
          {icon}
        </div>
      ) : null}
      <div className="font-headline-sm text-on-surface">{title}</div>
      {description ? (
        <div className="mt-1.5 font-body-sm text-outline max-w-xs">{description}</div>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
