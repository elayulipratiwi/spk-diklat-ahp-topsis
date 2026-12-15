
<script setup>
import { reactive, watch } from "vue";
import { X } from "lucide-vue-next";

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  batch: {
    type: Object,
    default: null,
  },
  saving: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["close", "submit"]);

const form = reactive({
  name: "",
  description: "",
});

watch(
  () => [props.open, props.batch],
  () => {
    if (!props.open) return;

    form.name = props.batch?.name || "";
    form.description = props.batch?.description || "";
  },
  { immediate: true },
);

const handleSubmit = () => {
  if (!form.name.trim()) return;

  emit("submit", {
    name: form.name.trim(),
    description: form.description.trim(),
  });
};
</script>

<template>
  <div v-if="open" class="modal-overlay" @click.self="emit('close')">
    <div class="modal-card">
      <div class="modal-header">
        <div>
          <h2>{{ batch ? "Edit Periode" : "Tambah Periode" }}</h2>
          <p>
            {{ batch ? "Ubah informasi periode pelatihan." : "Masukkan informasi periode pelatihan baru." }}
          </p>
        </div>

        <button
          type="button"
          class="close-button"
          :disabled="saving"
          @click="emit('close')"
        >
          <X :size="19" />
        </button>
      </div>

      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <label for="batch-name">Nama Periode <span>*</span></label>
          <input
            id="batch-name"
            v-model="form.name"
            type="text"
            placeholder="Contoh: Diklat Angkatan 2026"
            maxlength="100"
            required
            autofocus
          />
        </div>

        <div class="form-group">
          <label for="batch-description">Deskripsi</label>
          <textarea
            id="batch-description"
            v-model="form.description"
            rows="4"
            placeholder="Keterangan tambahan periode (opsional)"
          ></textarea>
        </div>

        <div class="modal-actions">
          <button
            type="button"
            class="btn-cancel"
            :disabled="saving"
            @click="emit('close')"
          >
            Batal
          </button>

          <button
            type="submit"
            class="btn-submit"
            :disabled="saving || !form.name.trim()"
          >
            {{ saving ? "Menyimpan..." : batch ? "Simpan Perubahan" : "Tambah Periode" }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(15, 23, 42, 0.48);
}

.modal-card {
  width: 100%;
  max-width: 480px;
  background: white;
  border-radius: 13px;
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.2);
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 22px 23px;
  border-bottom: 1px solid var(--border);
}

.modal-header h2 {
  margin: 0;
  font-size: 17px;
  color: #253047;
}

.modal-header p {
  margin: 6px 0 0;
  color: #929bad;
  font-size: 11px;
}

.close-button {
  border: 0;
  background: transparent;
  color: #8490a3;
  cursor: pointer;
  padding: 3px;
}

form {
  padding: 22px 23px;
}

.form-group {
  margin-bottom: 18px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #465168;
}

.form-group label span {
  color: #e05252;
}

.form-group input,
.form-group textarea {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 11px 12px;
  border: 1px solid #e3e7ef;
  border-radius: 7px;
  background: white;
  color: #253047;
  font: inherit;
  font-size: 12px;
  outline: none;
  resize: vertical;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: var(--primary);
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: #aab1bf;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  padding-top: 8px;
}

.modal-actions button {
  min-height: 37px;
  padding: 0 15px;
  border-radius: 7px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancel {
  border: 1px solid #e3e7ef;
  background: white;
  color: #68738a;
}

.btn-submit {
  border: 1px solid var(--primary);
  background: var(--primary);
  color: white;
}

.modal-actions button:disabled,
.close-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
