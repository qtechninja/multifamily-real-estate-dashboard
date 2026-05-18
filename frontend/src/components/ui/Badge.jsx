export default function Badge({ variant = 'primary', children }) {
  const variants = {
    primary: 'badge-primary',
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
  };
  return <span className={variants[variant] || 'badge-primary'}>{children}</span>;
}
