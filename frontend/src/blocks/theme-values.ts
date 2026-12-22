import type { SlotTheme } from "./types";

export const slotTheme: SlotTheme = {
  AuthForm: {
    error: "text-[12px] text-red-600",
    field: "flex flex-col gap-[6px]",
    form: "flex flex-col gap-[12px]",
    input:
      "h-[40px] w-full px-[10px] text-[15px] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] border border-[var(--brand-border)] rounded-[3px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    label: "text-[12px] text-[var(--brand-fg-muted)]",
    link: "text-[13px] text-[var(--brand-primary)] underline underline-offset-2 transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:text-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    notice: "text-[12px] text-[var(--brand-fg-muted)] mt-[8px]",
    root: "w-full max-w-[400px] mx-auto p-[24px] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[3px] shadow-[rgba(16,41,45,0.08)_0px_1px_2px_0px] font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    sso: "flex flex-col gap-[8px] mt-[12px] pt-[12px] border-t border-[var(--brand-border)]",
    ssoButton:
      "h-[40px] w-full px-[12px] text-[13px] rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-fg)] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    submit:
      "h-[40px] w-full px-[12px] text-[15px] rounded-[3px] bg-[var(--brand-primary)] text-[var(--brand-bg)] shadow-[rgba(255,255,255,0.08)_0px_1px_0px_0px_inset] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:bg-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    title:
      "text-[32px] leading-tight text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)] mb-[12px]",
  },
  DataForm: {
    actions:
      "col-span-full flex items-center justify-end gap-[8px] pt-[12px] border-t border-[var(--brand-border)]",
    checkbox:
      "h-[16px] w-[16px] rounded-[3px] border border-[var(--brand-border)] bg-[var(--brand-bg)] accent-[var(--brand-primary)] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    error: "text-[12px] text-red-600",
    field: "flex flex-col gap-[6px]",
    input:
      "h-[40px] w-full px-[10px] text-[15px] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] border border-[var(--brand-border)] rounded-[3px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    label: "text-[12px] text-[var(--brand-fg-muted)]",
    notice: "col-span-full text-[12px] text-[var(--brand-fg-muted)]",
    root: "w-full max-w-[1200px] mx-auto p-[24px] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[3px] shadow-[rgba(16,41,45,0.08)_0px_1px_2px_0px] grid grid-cols-1 md:grid-cols-2 gap-[12px] font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    select:
      "h-[40px] w-full px-[10px] text-[15px] bg-[var(--brand-bg)] text-[var(--brand-fg)] border border-[var(--brand-border)] rounded-[3px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    submit:
      "h-[40px] px-[24px] text-[15px] rounded-full bg-[var(--brand-primary)] text-[var(--brand-bg)] shadow-[rgba(255,255,255,0.08)_0px_1px_0px_0px_inset] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:bg-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    textarea:
      "w-full min-h-[96px] p-[10px] text-[15px] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] border border-[var(--brand-border)] rounded-[3px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
  },
  DataList: {
    action:
      "h-[32px] px-[12px] text-[12px] rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-primary)] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    badge:
      "inline-flex items-center px-[8px] py-[6px] text-[11px] rounded-full bg-[var(--brand-accent)] text-[var(--brand-bg)]",
    empty:
      "p-[24px] text-center text-[13px] text-[var(--brand-fg-muted)] border border-[var(--brand-border)] rounded-[3px]",
    error: "p-[12px] text-[13px] text-red-600",
    image: "h-[40px] w-[40px] shrink-0 rounded-[3px] object-cover bg-[var(--brand-hover)]",
    item: "flex items-start gap-[10px] p-[12px] bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-[3px] shadow-[rgba(16,41,45,0.08)_0px_1px_2px_0px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    itemMeta: "text-[11px] text-[var(--brand-fg-muted)]",
    itemSubtitle: "text-[13px] text-[var(--brand-fg-muted)]",
    itemTitle: "text-[15px] text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)]",
    list: "grid grid-cols-1 md:grid-cols-3 gap-[12px]",
    root: "w-full max-w-[1200px] mx-auto flex flex-col gap-[12px] font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    search:
      "h-[40px] w-full max-w-[280px] px-[10px] text-[13px] bg-[var(--brand-surface)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] border border-[var(--brand-border)] rounded-[3px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    skeleton:
      "h-[64px] rounded-[3px] bg-[var(--brand-hover)] animate-pulse motion-reduce:animate-none",
  },
  DataTable: {
    cell: "px-[12px] py-[10px] text-[13px] text-[var(--brand-fg)] align-middle",
    empty: "px-[12px] py-[24px] text-center text-[13px] text-[var(--brand-fg-muted)]",
    error: "px-[12px] py-[12px] text-[13px] text-red-600",
    filter:
      "h-[32px] px-[10px] text-[13px] bg-[var(--brand-bg)] text-[var(--brand-fg)] border border-[var(--brand-border)] rounded-[3px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    head: "bg-[var(--brand-bg)] border-b border-[var(--brand-border)]",
    headCell:
      "px-[12px] py-[8px] text-left text-[11px] uppercase tracking-wide text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-heading)]",
    pageButton:
      "h-[32px] min-w-[32px] px-[10px] text-[12px] rounded-[3px] border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-fg)] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    pagination:
      "flex items-center justify-end gap-[6px] p-[12px] border-t border-[var(--brand-border)]",
    root: "w-full max-w-[1200px] mx-auto bg-[var(--brand-surface)] text-[var(--brand-fg)] border border-[var(--brand-border)] rounded-[3px] shadow-[rgba(16,41,45,0.08)_0px_1px_2px_0px] font-[family-name:var(--brand-font-body)]",
    row: "border-b border-[var(--brand-border)] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    search:
      "h-[32px] w-full max-w-[280px] px-[10px] text-[13px] bg-[var(--brand-bg)] text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] border border-[var(--brand-border)] rounded-[3px] transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    skeleton:
      "h-[12px] my-[8px] mx-[12px] rounded-[3px] bg-[var(--brand-hover)] animate-pulse motion-reduce:animate-none",
    table: "w-full border-collapse text-[13px]",
    toolbar: "flex flex-wrap items-center gap-[8px] p-[12px] border-b border-[var(--brand-border)]",
  },
};
