/** A labelled form field with an optional hint and its own error message. `as` can be "input", "textarea" or "select". */
export default function Field({ label, name, error, hint, as = 'input', children, ...props }) {
  const id = `field-${name}`
  const Control = as

  let describedBy
  if (error) describedBy = `${id}-error`
  else if (hint) describedBy = `${id}-hint`

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-700">
        {label}
      </label>
      <Control
        id={id}
        name={name}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        className={`mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-base shadow-sm focus:outline-none focus:ring-2 ${
          error ? 'border-red-500 focus:ring-red-200' : 'border-stone-300 focus:ring-amber-300'
        }`}
        {...props}
      >
        {children}
      </Control>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-sm text-stone-500">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
