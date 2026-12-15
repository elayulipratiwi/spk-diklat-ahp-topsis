
<script setup>
import { ref, watch } from 'vue'
import { X, UserPlus, Save } from 'lucide-vue-next'

const props = defineProps({
  open: Boolean,
  participant: {
    type: Object,
    default: null
  },
  saving: Boolean
})

const emit = defineEmits(['close', 'submit'])

const form = ref({
  code: '',
  name: ''
})

const validationError = ref('')

watch(
  () => [props.open, props.participant],
  () => {
    if (props.open) {
      form.value = {
        code: props.participant?.code || '',
        name: props.participant?.name || ''
      }

      validationError.value = ''
    }
  },
  { immediate: true }
)

const submitForm = () => {
  validationError.value = ''

  const code = form.value.code.trim()
  const name = form.value.name.trim()

  if (!code || !name) {
    validationError.value = 'Semua kolom wajib diisi.'
    return
  }

  if (code.length > 20) {
    validationError.value = 'Kode maksimal 20 karakter.'
    return
  }

  if (name.length > 150) {
    validationError.value = 'Nama maksimal 150 karakter.'
    return
  }

  emit('submit', { code, name })
}
</script>

<template>
  <div
    v-if="open"
    class="modal-overlay"
    @click.self="emit('close')"
  >
    <div class="modal-container">

      <div class="modal-header">
        <div class="modal-title">
          <div class="modal-icon">
            <UserPlus :size="20" />
          </div>

          <div>
            <h3>
              {{ participant ? 'Edit Peserta' : 'Tambah Peserta' }}
            </h3>

            <p>
              Lengkapi informasi peserta diklat.
            </p>
          </div>
        </div>

        <button
          class="close-button"
          @click="emit('close')"
        >
          <X :size="19" />
        </button>
      </div>

      <form @submit.prevent="submitForm">

        <div class="modal-body">

          <div v-if="validationError" class="form-error">
            {{ validationError }}
          </div>

          <div class="form-group">
            <label for="participant-code">
              Kode Peserta <span>*</span>
            </label>

            <input
              id="participant-code"
              v-model="form.code"
              type="text"
              maxlength="20"
              placeholder="Contoh: A031"
              required
            />

            <small>
              Kode peserta harus unik dalam satu periode diklat.
            </small>
          </div>

          <div class="form-group">
            <label for="participant-name">
              Nama Peserta <span>*</span>
            </label>

            <input
              id="participant-name"
              v-model="form.name"
              type="text"
              maxlength="150"
              placeholder="Masukkan nama lengkap peserta"
              required
            />
          </div>

        </div>

        <div class="modal-footer">
          <button
            type="button"
            class="btn-cancel"
            @click="emit('close')"
          >
            Batal
          </button>

          <button
            type="submit"
            class="btn-save"
            :disabled="saving"
          >
            <Save :size="15" />

            {{ saving ? 'Menyimpan...' : 'Simpan Data' }}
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
  z-index: 200;
  background: rgba(15, 23, 42, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.modal-container {
  background: white;
  width: 100%;
  max-width: 480px;
  border-radius: 13px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.15);
}

.modal-header {
  padding: 22px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border);
}

.modal-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.modal-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: var(--primary-light);
  color: var(--primary);
}

.modal-title h3 {
  margin: 0;
  font-size: 14px;
}

.modal-title p {
  margin: 6px 0 0;
  font-size: 10px;
  color: var(--text-secondary);
}

.close-button {
  border: none;
  background: transparent;
  color: #8992a4;
}

.modal-body {
  padding: 22px;
}

.form-group {
  margin-bottom: 19px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-group label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  margin-bottom: 9px;
}

.form-group label span {
  color: #e05260;
}

.form-group input {
  width: 100%;
  height: 42px;
  border: 1px solid #e3e7ef;
  border-radius: 7px;
  outline: none;
  padding: 0 12px;
  font-size: 12px;
}

.form-group input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(49, 87, 213, 0.08);
}

.form-group small {
  display: block;
  color: #929bad;
  font-size: 10px;
  margin-top: 7px;
}

.form-error {
  padding: 10px;
  margin-bottom: 16px;
  border-radius: 6px;
  background: #fff0f0;
  color: #c13e4b;
  font-size: 11px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 22px;
  border-top: 1px solid var(--border);
}

.btn-cancel,
.btn-save {
  height: 38px;
  padding: 0 15px;
  border-radius: 7px;
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.btn-cancel {
  background: white;
  border: 1px solid #e2e6ee;
  color: #69758a;
}

.btn-save {
  background: var(--primary);
  color: white;
  border: none;
}

.btn-save:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>
