import { ref } from "vue";
import { supabase } from "../lib/supabase";
import { useActiveBatch } from "./useActiveBatch";

export function useTrainingBatches() {
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");

  const { batches, activeBatch, fetchActiveBatches, selectActiveBatch } =
    useActiveBatch();

  const fetchBatches = async () => {
    loading.value = true;
    error.value = "";

    try {
      const success = await fetchActiveBatches();

      if (!success) {
        throw new Error("Gagal mengambil data periode.");
      }

      return true;
    } catch (err) {
      console.error("Gagal mengambil periode:", err);
      error.value = err.message || "Gagal mengambil data periode.";
      return false;
    } finally {
      loading.value = false;
    }
  };

  const createBatch = async (form) => {
    saving.value = true;
    error.value = "";

    try {
      const name = form.name?.trim();
      const description = form.description?.trim() || null;

      if (!name) {
        throw new Error("Nama periode wajib diisi.");
      }

      const { error: insertError } = await supabase
        .from("training_batches")
        .insert({
          name,
          description,
        });

      if (insertError) throw insertError;

      await fetchBatches();

      return true;
    } catch (err) {
      console.error("Gagal menambahkan periode:", err);
      error.value = err.message || "Gagal menambahkan periode.";
      return false;
    } finally {
      saving.value = false;
    }
  };

  const updateBatch = async (id, form) => {
    saving.value = true;
    error.value = "";

    try {
      const name = form.name?.trim();
      const description = form.description?.trim() || null;

      if (!id) {
        throw new Error("ID periode tidak ditemukan.");
      }

      if (!name) {
        throw new Error("Nama periode wajib diisi.");
      }

      const { error: updateError } = await supabase
        .from("training_batches")
        .update({
          name,
          description,
        })
        .eq("id", id);

      if (updateError) throw updateError;

      await fetchBatches();

      return true;
    } catch (err) {
      console.error("Gagal mengubah periode:", err);
      error.value = err.message || "Gagal mengubah periode.";
      return false;
    } finally {
      saving.value = false;
    }
  };

  return {
    batches,
    activeBatch,
    loading,
    saving,
    error,
    fetchBatches,
    createBatch,
    updateBatch,
    selectActiveBatch,
  };
}
