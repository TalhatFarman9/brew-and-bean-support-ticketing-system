// Must match the values the Laravel API accepts.
export const CATEGORIES = [
  { value: 'order_issue', label: 'Order issue' },
  { value: 'payment_billing', label: 'Payment or billing' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'product_quality', label: 'Product quality' },
  { value: 'subscription', label: 'Subscription' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'account', label: 'Account' },
  { value: 'other', label: 'Other' },
]

// Customers can pick low, normal or high. "Urgent" is set by our staff.
export const PRIORITIES = [
  { value: 'low', label: 'Low: no rush' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High: it is blocking me' },
]

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]))

export const PRIORITY_LABELS = { low: 'Low', normal: 'Normal', high: 'High', urgent: 'Urgent' }

export const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'waiting_on_customer', label: 'Waiting for your reply' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

export const STATUS_LABELS = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]))
