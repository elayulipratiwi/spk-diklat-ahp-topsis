<script setup>
import { reactive, watch } from "vue";

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  criteria: {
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
  id: null,
  code: "",
  name: "",
  attribute: "benefit",
  description: "",
  sort_order: 1,
});

// Mengisi form saat modal dibuka atau data berubah
watch(
  () => [props.open, props.criteria],
  () => {
    if (props.open) {
      if (props.criteria) {
        Object.assign(form, {
          id: props.criteria.id,
          code: props.criteria.code || "",
          name: props.criteria.name || "",
          attribute:
            props.criteria.attribute || props.criteria.type || "benefit",
          description: props.criteria.description || "",
          sort_order: props.criteria.sort_order || 1,
        });
      } else {
        resetForm();
      }
    }
  },
  { immediate: true },
);

function resetForm() {
  Object.assign(form, {
    id: null,
    code: "",
    name: "",
    attribute: "benefit",
    description: "",
    sort_order: 1,
  });
}

function handleSubmit() {
  emit("submit", {
    ...form,
    sort_order: Number(form.sort_order),
  });
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-overlay" @click.self="emit('close')">
      <div class="modal-container">
        <div class="modal-header">
          <div>
            <h2>{{ criteria ? "Edit Kriteria" : "Tambah Kriteria" }}</h2>
            <p>Lengkapi informasi kriteria penilaian.</p>
          </div>

          <button type="button" class="close-button" @click="emit('close')">
            &times;
          </button>
        </div>

        <form @submit.prevent="handleSubmit">
          <div class="modal-body">
            <div class="form-group">
              <label for="code">Kode Kriteria</label>
              <input
                id="code"
                v-model="form.code"
                type="text"
                placeholder="Contoh: C9"
                required
                maxlength="10"
              />
            </div>

            <div class="form-group">
              <label for="name">Nama Kriteria</label>
              <input
                id="name"
                v-model="form.name"
                type="text"
                placeholder="Masukkan nama kriteria"
                required
                maxlength="100"
              />
            </div>

            <div class="form-group">
              <label for="attribute">Jenis Atribut</label>
              <select id="attribute" v-model="form.attribute" required>
                <option value="benefit">Benefit</option>
                <option value="cost">Cost</option>
              </select>
              <small>
                Benefit berarti semakin tinggi semakin baik. Cost berarti
                semakin rendah semakin baik.
              </small>
            </div>

            <div class="form-group">
              <label for="description">Deskripsi</label>
              <textarea
                id="description"
                v-model="form.description"
                rows="3"
                placeholder="Jelaskan kriteria penilaian"
                required
              ></textarea>
            </div>

            <div class="form-group">
              <label for="sort_order">Urutan Kriteria</label>
              <input
                id="sort_order"
                v-model.number="form.sort_order"
                type="number"
                min="1"
                step="1"
                required
              />
            </div>
          </div>

          <div class="modal-footer">
            <button
              type="button"
              class="btn-cancel"
              :disabled="saving"
              @click="emit('close')"
            >
              Batal
            </button>

            <button type="submit" class="btn-submit" :disabled="saving">
              {{ saving ? "Menyimpan..." : "Simpan Kriteria" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.55);
}

.modal-container {
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  background: white;
  border-radius: 14px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 22px 24px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h2 {
  margin: 0;
  font-size: 20px;
  color: #111827;
}

.modal-header p {
  margin: 6px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.close-button {
  border: none;
  background: transparent;
  font-size: 28px;
  color: #6b7280;
  cursor: pointer;
}

.modal-body {
  padding: 22px 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-bottom: 17px;
}

.form-group label {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 11px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  outline: none;
  font: inherit;
  font-size: 14px;
  color: #111827;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
}

.form-group textarea {
  resize: vertical;
}

.form-group small {
  font-size: 12px;
  color: #6b7280;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid #e5e7eb;
}

.modal-footer button {
  padding: 10px 17px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.modal-footer button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-cancel {
  background: white;
  border: 1px solid #d1d5db;
  color: #374151;
}

.btn-submit {
  background: #2563eb;
  border: 1px solid #2563eb;
  color: white;
}

@media (max-width: 480px) {
  .modal-overlay {
    padding: 12px;
  }

  .modal-header,
  .modal-body {
    padding: 18px;
  }

  .modal-footer {
    padding: 14px 18px;
  }
}
</style>
