'use client';

import Swal, { type SweetAlertIcon } from 'sweetalert2';

export type SwalVariant = 'primary' | 'success' | 'warning' | 'danger';

const VARIANT_COLORS: Record<SwalVariant, string> = {
  primary: '#058fd3',
  success: '#059669',
  warning: '#d97706',
  danger: '#dc2626',
};

export interface SwalConfirmOptions {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  icon?: SweetAlertIcon;
  variant?: SwalVariant;
}

export async function swalConfirm({
  title,
  text,
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  icon = 'question',
  variant = 'primary',
}: SwalConfirmOptions): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: VARIANT_COLORS[variant],
    cancelButtonColor: '#64748b',
    reverseButtons: true,
    focusCancel: variant === 'danger',
  });
  return result.isConfirmed;
}

export function swalSuccess(message: string, title = 'Berhasil') {
  return Swal.fire({
    title,
    text: message,
    icon: 'success',
    confirmButtonText: 'Tutup',
    confirmButtonColor: VARIANT_COLORS.success,
  });
}

export function swalError(message: string, title = 'Terjadi Kesalahan') {
  return Swal.fire({
    title,
    text: message,
    icon: 'error',
    confirmButtonText: 'Mengerti',
    confirmButtonColor: VARIANT_COLORS.danger,
  });
}

export function swalInfo(message: string, title = 'Informasi') {
  return Swal.fire({
    title,
    text: message,
    icon: 'info',
    confirmButtonText: 'Tutup',
    confirmButtonColor: VARIANT_COLORS.primary,
  });
}

export function swalWarning(message: string, title = 'Perhatian') {
  return Swal.fire({
    title,
    text: message,
    icon: 'warning',
    confirmButtonText: 'Mengerti',
    confirmButtonColor: VARIANT_COLORS.warning,
  });
}

export interface SwalPromptOptions {
  title: string;
  inputLabel?: string;
  inputValue?: string;
  inputPlaceholder?: string;
  confirmText?: string;
  cancelText?: string;
}

export async function swalPrompt({
  title,
  inputLabel,
  inputValue = '',
  inputPlaceholder = '',
  confirmText = 'Simpan',
  cancelText = 'Batal',
}: SwalPromptOptions): Promise<string | null> {
  const result = await Swal.fire({
    title,
    input: 'text',
    inputLabel,
    inputValue,
    inputPlaceholder,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: VARIANT_COLORS.primary,
    cancelButtonColor: '#64748b',
    reverseButtons: true,
  });
  if (!result.isConfirmed) return null;
  return typeof result.value === 'string' ? result.value : '';
}

const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3200,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.onmouseenter = Swal.stopTimer;
    toast.onmouseleave = Swal.resumeTimer;
  },
});

export function swalToast(message: string, icon: SweetAlertIcon = 'success') {
  return Toast.fire({
    icon,
    title: message,
  });
}
