
import { ref } from "vue";
import { supabase } from "../lib/supabase";

const STORAGE_KEY = "spk_active_training_batch";

// Membaca ID periode yang sebelumnya dipilih.
function getSavedBatchId() {
  try {
    if (typeof window === "undefined") return null;

    return localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Gagal membaca periode tersimpan:", error);
    return null;
  }
}

// Menyimpan ID periode aktif.
function saveBatchId(batchId) {
  try {
    if (typeof window === "undefined") return;

    if (batchId) {
      localStorage.setItem(STORAGE_KEY, batchId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (error) {
    console.warn("Gagal menyimpan periode aktif:", error);
  }
}

// State bersama seluruh aplikasi.
const batches = ref([]);
const activeBatch = ref(null);
const loadingBatches = ref(false);
const batchError = ref("");

// Pulihkan ID periode dari localStorage.
const savedBatchId = getSavedBatchId();

export function useActiveBatch() {
  // Mengambil seluruh periode dan memulihkan pilihan sebelumnya.
  const fetchActiveBatches = async () => {
    loadingBatches.value = true;
    batchError.value = "";

    try {
      const { data, error } = await supabase
        .from("training_batches")
        .select("id, name, description, created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;

      batches.value = data || [];

      // Jika belum ada periode.
      if (batches.value.length === 0) {
        activeBatch.value = null;
        saveBatchId(null);

        return true;
      }

      // Prioritaskan periode yang sedang aktif.
      const currentBatch = batches.value.find(
        (item) => item.id === activeBatch.value?.id,
      );

      // Jika belum ada periode aktif, coba pulihkan dari localStorage.
      const savedBatch = batches.value.find(
        (item) => item.id === savedBatchId,
      );

      // Jika tidak ditemukan, gunakan periode terbaru.
      activeBatch.value =
        currentBatch || savedBatch || batches.value[0];

      // Simpan kembali ID yang valid.
      saveBatchId(activeBatch.value.id);

      return true;
    } catch (err) {
      console.error("Gagal mengambil periode:", err);
      batchError.value =
        err.message || "Gagal mengambil periode diklat.";

      return false;
    } finally {
      loadingBatches.value = false;
    }
  };

  // Mengubah periode aktif.
  const selectActiveBatch = (batchId) => {
    const selectedBatch = batches.value.find(
      (item) => item.id === batchId,
    );

    if (!selectedBatch) {
      batchError.value = "Periode diklat tidak ditemukan.";
      return false;
    }

    activeBatch.value = selectedBatch;

    // Simpan pilihan agar tetap tersedia setelah refresh.
    saveBatchId(selectedBatch.id);

    batchError.value = "";

    return true;
  };

  return {
    batches,
    activeBatch,
    loadingBatches,
    batchError,
    fetchActiveBatches,
    selectActiveBatch,
  };
}
