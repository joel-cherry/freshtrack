import { useState } from 'react';
import { itemsApi } from '../api/items';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUS_MESSAGES = {
  consumed: (name) => `Nice! "${name}" marked as used.`,
  discarded: (name) => `"${name}" marked as thrown away.`,
  active: (name) => `"${name}" is back in your pantry.`,
};

/**
 * Status changes and deletion shared by the dashboard, pantry and history pages.
 * Calls `onChanged` after any successful change so the page can refetch.
 */
export function useItemActions(onChanged) {
  const toast = useToast();
  const [pendingDelete, setPendingDelete] = useState(null);

  const setStatus = async (item, status, { undoable = true } = {}) => {
    try {
      await itemsApi.setStatus(item.id, status);
      onChanged();
      toast.show(STATUS_MESSAGES[status](item.name), {
        action: undoable && status !== 'active'
          ? { label: 'Undo', onClick: () => setStatus(item, 'active', { undoable: false }) }
          : undefined,
      });
    } catch (err) {
      toast.show(err.message, { type: 'error' });
    }
  };

  const confirmDelete = async () => {
    try {
      await itemsApi.remove(pendingDelete.id);
      toast.show(`"${pendingDelete.name}" deleted.`);
      setPendingDelete(null);
      onChanged();
    } catch (err) {
      toast.show(err.message, { type: 'error' });
      setPendingDelete(null);
    }
  };

  const deleteDialog = pendingDelete && (
    <ConfirmDialog
      title="Delete item?"
      message={`"${pendingDelete.name}" will be removed permanently and won't count towards your waste stats.`}
      onConfirm={confirmDelete}
      onCancel={() => setPendingDelete(null)}
    />
  );

  return {
    consume: (item) => setStatus(item, 'consumed'),
    discard: (item) => setStatus(item, 'discarded'),
    restore: (item) => setStatus(item, 'active', { undoable: false }),
    requestDelete: setPendingDelete,
    deleteDialog,
  };
}
