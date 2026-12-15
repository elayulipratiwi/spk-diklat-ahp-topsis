import { ref, computed } from "vue";
import { supabase } from "../lib/supabase";

export function useCriteria() {
  const criteria = ref([]);
  const loading = ref(false);
  const saving = ref(false);
  const deletingId = ref(null);
  const error = ref(null);

  // Statistik kriteria.
  const totalCriteria = computed(() => criteria.value.length);

  const totalBenefit = computed(
    () => criteria.value.filter((item) => item.attribute === "benefit").length,
  );

  const totalCost = computed(
    () => criteria.value.filter((item) => item.attribute === "cost").length,
  );

  // Mengambil seluruh data kriteria.
  async function fetchCriteria() {
    loading.value = true;
    error.value = null;

    try {
      const { data, error: fetchError } = await supabase
        .from("criteria")
        .select(
          `
          id,
          code,
          name,
          type,
          attribute,
          description,
          sort_order
        `,
        )
        .order("sort_order", { ascending: true });

      if (fetchError) throw fetchError;

      criteria.value = data || [];

      return {
        success: true,
        data: criteria.value,
      };
    } catch (err) {
      error.value = err.message || "Gagal mengambil data kriteria.";

      console.error("Gagal mengambil data kriteria:", err);

      return {
        success: false,
        message: error.value,
      };
    } finally {
      loading.value = false;
    }
  }

  // Menambah atau mengubah data kriteria.
  async function saveCriteria(formData) {
    if (saving.value) {
      return {
        success: false,
        message: "Sedang menyimpan data. Silakan tunggu.",
      };
    }

    saving.value = true;
    error.value = null;

    try {
      const attribute = formData.attribute || formData.type;

      if (!formData.code?.trim()) {
        throw new Error("Kode kriteria wajib diisi.");
      }

      if (!formData.name?.trim()) {
        throw new Error("Nama kriteria wajib diisi.");
      }

      if (!["benefit", "cost"].includes(attribute)) {
        throw new Error("Jenis kriteria harus benefit atau cost.");
      }

      if (!formData.description?.trim()) {
        throw new Error("Deskripsi kriteria wajib diisi.");
      }

      const payload = {
        code: formData.code.trim().toUpperCase(),
        name: formData.name.trim(),
        type: attribute,
        attribute,
        description: formData.description.trim(),
        sort_order: Number(formData.sort_order),
      };

      if (!Number.isInteger(payload.sort_order) || payload.sort_order < 1) {
        throw new Error("Urutan kriteria harus berupa angka positif.");
      }

      let result;

      if (formData.id) {
        result = await supabase
          .from("criteria")
          .update(payload)
          .eq("id", formData.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from("criteria")
          .insert(payload)
          .select()
          .single();
      }

      if (result.error) throw result.error;

      const refreshResult = await fetchCriteria();

      if (!refreshResult.success) {
        // Simpan berhasil meskipun pemuatan ulang daftar gagal.
        if (formData.id) {
          const index = criteria.value.findIndex(
            (item) => item.id === formData.id,
          );

          if (index !== -1) {
            criteria.value[index] = result.data;
          }
        } else {
          criteria.value.push(result.data);
        }

        criteria.value.sort(
          (a, b) => Number(a.sort_order) - Number(b.sort_order),
        );
      }

      return {
        success: true,
        data: result.data,
        refreshSuccess: refreshResult.success,
      };
    } catch (err) {
      let message = err.message || "Gagal menyimpan data kriteria.";

      if (err.code === "23505") {
        message = "Kode atau urutan kriteria sudah digunakan.";
      }

      error.value = message;
      console.error("Gagal menyimpan kriteria:", err);

      return {
        success: false,
        message,
      };
    } finally {
      saving.value = false;
    }
  }

  // Menghapus kriteria beserta data terkait melalui ON DELETE CASCADE.
  async function deleteCriteria(id) {
    if (deletingId.value) {
      return {
        success: false,
        message: "Sedang menghapus kriteria lain. Silakan tunggu.",
      };
    }

    deletingId.value = id;
    error.value = null;

    try {
      const { data, error: deleteError } = await supabase
        .from("criteria")
        .delete()
        .eq("id", id)
        .select("id");

      if (deleteError) throw deleteError;

      if (!data || data.length === 0) {
        throw new Error("Kriteria tidak ditemukan atau sudah dihapus.");
      }

      // Hapus dari tampilan secara langsung.
      criteria.value = criteria.value.filter((item) => item.id !== id);

      // Muat ulang untuk memastikan data dan statistik sesuai database.
      const refreshResult = await fetchCriteria();

      return {
        success: true,
        refreshSuccess: refreshResult.success,
        refreshMessage: refreshResult.success
          ? null
          : "Data berhasil dihapus, tetapi daftar belum dapat dimuat ulang. Silakan muat ulang halaman.",
      };
    } catch (err) {
      error.value = err.message || "Gagal menghapus data kriteria.";

      console.error("Gagal menghapus kriteria:", err);

      return {
        success: false,
        message: error.value,
      };
    } finally {
      deletingId.value = null;
    }
  }

  return {
    criteria,
    loading,
    saving,
    deletingId,
    error,
    totalCriteria,
    totalBenefit,
    totalCost,
    fetchCriteria,
    saveCriteria,
    deleteCriteria,
  };
}
