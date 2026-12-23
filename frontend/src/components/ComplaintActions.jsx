import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Trash2 } from 'lucide-react'
import { DeleteDialog } from './ui'
import { useRefresh } from '../hooks/useData'
import api from '../services/api'
import { getErrorMessage } from '../utils/errorHandler'
import { priorities, statuses, priorityTone, statusTone } from '../constants/complaints'
export function Controls({ item, admins }) {
  const refresh = useRefresh()
  const update = useMutation({
    mutationFn: ({ field, value }) =>
      api.put(
        '/admin/complaints/' + item._id + '/' + field,
        field === 'assign' ? { adminId: value } : { [field]: value },
      ),
    onSuccess: () => {
      toast.success('Complaint updated')
      return refresh()
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  })
  function fieldSelect(field, options, current = item[field]) {
    const value = update.isPending && update.variables.field === field ? update.variables.value : current
    const tone =
      field === 'status' ? statusTone[value] : field === 'priority' ? priorityTone[value] : undefined
    return (
      <select
        className={tone}
        value={value}
        disabled={update.isPending}
        onChange={(e) => update.mutate({ field, value: e.target.value })}
      >
        {options}
      </select>
    )
  }
  return (
    <>
      <label className="field">
        Status
        {fieldSelect(
          'status',
          statuses.map((s) => <option key={s}>{s}</option>),
        )}
      </label>
      <label className="field">
        Priority
        {fieldSelect(
          'priority',
          priorities.map((p) => <option key={p}>{p}</option>),
        )}
      </label>
      {admins && (
        <label className="field">
          Assigned to
          {fieldSelect(
            'assign',
            <>
              <option disabled value="">
                Select an admin
              </option>
              {admins.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </>,
            item.assignedAdmin?._id || item.assignedAdmin || '',
          )}
        </label>
      )}
    </>
  )
}
export function DeleteAction({ item, admin, afterDelete, compact }) {
  const [confirm, setConfirm] = useState(false)
  const refresh = useRefresh()
  const remove = useMutation({
    mutationFn: () => api.delete((admin ? '/admin' : '') + '/complaints/' + item._id),
    onSuccess: () => {
      toast.success('Complaint deleted')
      setConfirm(false)
      afterDelete?.()
      refresh()
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  })
  return (
    <>
      <button
        className={(compact ? 'icon-btn' : 'btn secondary') + ' danger-text'}
        onClick={() => setConfirm(true)}
        aria-label={'Delete ' + item.title}
      >
        <Trash2 />
        {!compact && 'Delete'}
      </button>
      {confirm && (
        <DeleteDialog
          title={item.title}
          busy={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setConfirm(false)}
        />
      )}
    </>
  )
}
