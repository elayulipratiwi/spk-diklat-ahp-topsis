
<script setup>
defineProps({
  title: String,
  value: [String, Number],
  description: String,
  icon: {
    type: [Object, Function],
    required: true,
  },
  color: {
    type: String,
    default: "blue",
  },
});
</script>

<template>
  <div class="stat-card">
    <div class="stat-top">
      <span class="stat-title">{{ title }}</span>

      <div class="stat-icon" :class="color">
        <component :is="icon" :size="20" />
      </div>
    </div>

    <div class="stat-value">
      {{ value }}
    </div>

    <div class="stat-description">
      {{ description }}
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  background: white;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px;
  min-width: 0;
}

.stat-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.stat-title {
  font-size: 12px;
  color: #7d879b;
  font-weight: 500;
}

.stat-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: grid;
  place-items: center;
}

.stat-icon.blue {
  background: #edf2ff;
  color: #3157d5;
}

.stat-icon.green {
  background: #e9f8f0;
  color: #16a36a;
}

.stat-icon.orange {
  background: #fff4e6;
  color: #e69a35;
}

.stat-icon.purple {
  background: #f2edff;
  color: #8757d9;
}

.stat-value {
  font-size: 29px;
  font-weight: 700;
  margin-top: 16px;
  letter-spacing: -1px;
  color: #172033;
}

.stat-description {
  font-size: 10px;
  color: #9ba3b2;
  margin-top: 7px;
}
</style>
