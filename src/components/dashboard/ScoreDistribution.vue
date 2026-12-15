
<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  },
  total: {
    type: Number,
    default: 0
  }
})

const maxValue = computed(() =>
  Math.max(...props.data.map(item => item.total), 1)
)

const percentage = (value) => {
  if (!props.total) return 0
  return ((value / props.total) * 100).toFixed(1)
}
</script>

<template>
  <section class="card distribution-card">
    <div class="card-header">
      <div>
        <h3>Distribusi Penilaian</h3>
        <p>Frekuensi skor seluruh kriteria</p>
      </div>

      <span class="chart-total">
        {{ total }} Penilaian
      </span>
    </div>

    <div class="chart-body">
      <div
        v-for="item in data"
        :key="item.score"
        class="chart-row"
      >
        <div class="score-label">
          Skor {{ item.score }}
        </div>

        <div class="bar-track">
          <div
            class="bar-fill"
            :style="{
              width: `${(item.total / maxValue) * 100}%`
            }"
          ></div>
        </div>

        <div class="bar-number">
          {{ item.total }}
        </div>

        <div class="bar-percent">
          {{ percentage(item.total) }}%
        </div>
      </div>
    </div>

    <div class="chart-footer">
      <span>Skala terendah: 1</span>
      <span>Skala tertinggi: 5</span>
    </div>
  </section>
</template>

<style scoped>
.distribution-card {
  overflow: hidden;
}

.chart-total {
  padding: 7px 10px;
  background: #f5f7fc;
  border-radius: 6px;
  font-size: 10px;
  color: #758096;
}

.chart-body {
  padding: 25px 22px;
}

.chart-row {
  display: grid;
  grid-template-columns: 65px 1fr 30px 48px;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.chart-row:last-child {
  margin-bottom: 0;
}

.score-label {
  color: #6f7b91;
  font-size: 11px;
}

.bar-track {
  height: 10px;
  background: #f0f2f7;
  border-radius: 10px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: #4165dc;
  border-radius: 10px;
  transition: width 0.5s ease;
}

.bar-number {
  font-size: 11px;
  font-weight: 600;
  text-align: right;
}

.bar-percent {
  font-size: 10px;
  text-align: right;
  color: #9ba3b2;
}

.chart-footer {
  padding: 15px 22px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #9ba3b2;
}

@media (max-width: 420px) {
  .chart-row {
    grid-template-columns: 55px 1fr 25px;
    gap: 8px;
  }

  .bar-percent {
    display: none;
  }
}
</style>
