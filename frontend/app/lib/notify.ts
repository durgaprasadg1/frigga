import toast from "react-hot-toast";

export const notify = {
  success: (message: string) =>
    toast.success(message, { style: { background: "var(--returned-fill)", color: "var(--returned-text)" } }),
  error: (message: string) =>
    toast.error(message, { style: { background: "var(--overdue-fill)", color: "var(--overdue-text)" } }),
  info: (message: string) =>
    toast(message, { style: { background: "var(--gadget-fill)", color: "var(--gadget-text)" } }),
  warning: (message: string) =>
    toast(message, { style: { background: "var(--warning-fill)", color: "var(--warning-text)" } }),
};
