// ألوان حالة الكرين و«آخر تحديث» موحّدة للوضعين الداكن والفاتح
export const availableColor = (isDark: boolean) => (isDark ? '#34D399' : '#059669');
export const busyColor = (isDark: boolean) => (isDark ? '#F87171' : '#DC2626');
export const statusColor = (available: boolean, isDark: boolean) =>
  available ? availableColor(isDark) : busyColor(isDark);
export const lastUpdatedColor = (isDark: boolean) => (isDark ? '#94A3B8' : '#64748B');
