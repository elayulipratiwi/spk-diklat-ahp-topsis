import Swal from "sweetalert2";

export function useAlert() {
  // Notifikasi berhasil
  const showSuccess = (message, title = "Berhasil!") => {
    return Swal.fire({
      icon: "success",
      title,
      text: message,

      timer: 2500,
      timerProgressBar: true,

      showConfirmButton: false,
      showCloseButton: false,

      allowOutsideClick: true,
      allowEscapeKey: true,

      heightAuto: false,
    });
  };

  // Notifikasi gagal
  const showError = (message, title = "Terjadi Kesalahan!") => {
    return Swal.fire({
      icon: "error",
      title,
      text: message,

      showConfirmButton: true,
      confirmButtonText: "Tutup",

      showCloseButton: true,

      allowOutsideClick: true,
      allowEscapeKey: true,

      heightAuto: false,
    });
  };

  // Notifikasi peringatan
  const showWarning = (message, title = "Perhatian!") => {
    return Swal.fire({
      icon: "warning",
      title,
      text: message,

      confirmButtonText: "Mengerti",
      showConfirmButton: true,
      showCloseButton: true,

      heightAuto: false,
    });
  };

  return {
    showSuccess,
    showError,
    showWarning,
  };
}
