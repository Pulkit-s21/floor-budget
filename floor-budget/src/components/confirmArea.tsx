export function ConfirmSection({
  loading,
  confirmationId,
  confirmDelete,
}: {
  loading: boolean
  confirmationId: string | null
  confirmDelete: (confirmed: boolean) => void
}) {
  return (
    <>
      {confirmationId && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
          <p className="mr-auto text-sm font-medium">Confirm this deletion?</p>
          <button
            type="button"
            disabled={loading}
            onClick={() => confirmDelete(true)}
            className="rounded-lg bg-bad px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Confirm
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => confirmDelete(false)}
            className="rounded-lg border border-line px-4 py-2 text-sm disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      )}
    </>
  )
}
