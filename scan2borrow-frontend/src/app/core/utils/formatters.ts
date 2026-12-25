const STATUS_CLASSES: Record<string, string> = {
  Borrowed: 'primary',
  Overdue: 'danger',
  Pending: 'warning text-dark',
  Returned: 'success',
};

export function formatDate(value: string | number | Date | null | undefined): string {
  if (!value) return '';

  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? String(value)
    : date.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
}

export function formatPeso(value: string | number | null | undefined): string {
  return '\u20B1' + Number(value ?? 0).toFixed(2);
}

export function statusClass(status: string | null | undefined): string {
  return (status && STATUS_CLASSES[status]) || 'secondary';
}
