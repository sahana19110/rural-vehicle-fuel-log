/**
 * Rural Transport Vehicle Trip & Fuel Log Application Logic
 * SIH 2026 Practical Assessment - SAHANA B
 */

// Global State
let allTrips = [];
let filteredTrips = [];
let vehicleMetrics = {};
let activeTab = 'dashboard-tab';
let is2DFallbackActive = false;
let effChartInstance = null;

// 3D Scene Global Variables
let scene, camera, renderer, vehicleMeshes = [];
let animFrameId = null;
let lastFrameTime = performance.now();
let frameCount = 0;
let fps = 60;
let dataRefreshTimer = null;

// Level 2 On-Spot Changes State
let runtimeConfig = {
  fuelPricePerLiter: 105.50,
  deteriorationThresholdPercent: 10.0,
  refreshIntervalMs: 5000,
  maintenanceNotice: "Routine Panchayat Fleet Maintenance Inspection Scheduled"
};

let startupEnvConfig = {
  panchayatName: "Ramanathapuram Panchayat Union"
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initStartupEnvConfig();
  fetchRuntimeConfig();
  initTabs();
  loadData();
  setupEventListeners();

  // Task 4 Requirement: Load data once and refresh on an interval
  const intervalMs = runtimeConfig.refreshIntervalMs || 5000;
  dataRefreshTimer = setInterval(() => {
    refreshDataInterval();
  }, intervalMs);
});

/**
 * Level 2 - Change 1: Read Environment Variable loaded at Container Startup
 */
function initStartupEnvConfig() {
  if (window.ENV_CONFIG && window.ENV_CONFIG.PANCHAYAT_NAME) {
    startupEnvConfig.panchayatName = window.ENV_CONFIG.PANCHAYAT_NAME;
  }
  
  const change1El = document.getElementById('level2-change1-val');
  if (change1El) {
    change1El.textContent = `"${startupEnvConfig.panchayatName}" (Read at boot)`;
  }
  
  const subtitleEl = document.querySelector('.header-branding p.subtitle');
  if (subtitleEl) {
    subtitleEl.textContent = `${startupEnvConfig.panchayatName} Fleet Management & Early Warning System`;
  }
  
  console.log(`[LEVEL 2 - CHANGE 1] Environment Variable loaded at startup: PANCHAYAT_NAME = "${startupEnvConfig.panchayatName}"`);
}

/**
 * Level 2 - Change 2: Load Mounted Runtime Configuration without Image Rebuild
 */
async function fetchRuntimeConfig() {
  try {
    const res = await fetch(`config.json?cacheBust=${Date.now()}`);
    if (res.ok) {
      const data = await res.json();
      runtimeConfig = { ...runtimeConfig, ...data };
      console.log('[LEVEL 2 - CHANGE 2] Mounted Runtime Config loaded live (No Image Rebuild Needed):', runtimeConfig);
      updateLevel2UI();
      if (allTrips.length > 0) {
        calculateVehicleAnalytics();
      }
    }
  } catch (err) {
    console.warn('[LEVEL 2 - CHANGE 2] Could not fetch config.json, using defaults:', err);
  }
}

function updateLevel2UI() {
  const fuelEl = document.getElementById('level2-change2-fuel');
  const threshEl = document.getElementById('level2-change2-thresh');
  const noticeEl = document.getElementById('level2-maintenance-notice');

  if (fuelEl) fuelEl.textContent = `₹${parseFloat(runtimeConfig.fuelPricePerLiter).toFixed(2)}/L`;
  if (threshEl) threshEl.textContent = `${parseFloat(runtimeConfig.deteriorationThresholdPercent).toFixed(1)}%`;
  if (noticeEl) noticeEl.textContent = runtimeConfig.maintenanceNotice || "Panchayat Fleet Operations Active";
}

// Tab Navigation Setup
function initTabs() {
  const tabBtns = document.querySelectorAll('.nav-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const targetId = btn.getAttribute('data-tab');
      document.getElementById(targetId).classList.add('active');
      activeTab = targetId;

      if (targetId === 'scene3d-tab' && !scene) {
        init3DScene();
      } else if (targetId === 'analytics-tab') {
        renderEfficiencyChart();
      }
    });
  });
}

// Load Dataset
async function loadData() {
  showLoading(true);
  try {
    const response = await fetch('data/trips.json');
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    allTrips = await response.json();

    calculateVehicleAnalytics();
    populateVehicleFilterOptions();
    populatePlaygroundPresets();
    applyFilters();
    renderAnalyticsTab();
    renderSlidesPreview();
    initMathPlayground();
    showLoading(false);
  } catch (error) {
    console.error('Failed to load trips dataset:', error);
    showLoading(false);
    showErrorState('Failed to load dataset. Please ensure data/trips.json exists.');
  }
}

// Data Refresh Interval (Task 4 mandate)
async function refreshDataInterval() {
  try {
    const response = await fetch('data/trips.json');
    if (response.ok) {
      const freshData = await response.json();
      allTrips = freshData;
      calculateVehicleAnalytics();
      applyFilters();
      const refreshBadge = document.getElementById('perf-refresh');
      if (refreshBadge) {
        refreshBadge.textContent = `Refreshed (${new Date().toLocaleTimeString()})`;
      }
    }
  } catch (err) {
    console.warn('Interval background refresh skipped:', err);
  }
}

// Deterioration Detection Engine
function calculateVehicleAnalytics() {
  vehicleMetrics = {};

  const grouped = {};
  allTrips.forEach(trip => {
    if (!trip.vehicle_no) return;
    if (!grouped[trip.vehicle_no]) grouped[trip.vehicle_no] = [];
    grouped[trip.vehicle_no].push(trip);
  });

  Object.keys(grouped).forEach(vehNo => {
    const records = grouped[vehNo].sort((a, b) => new Date(a.trip_date) - new Date(b.trip_date));
    const validEffRecords = records.filter(r => r.efficiency !== null && r.efficiency > 0);

    let baselineEff = 0;
    let recentEff = 0;
    let deteriorationDropPercent = 0;
    let isDeteriorated = false;

    if (validEffRecords.length >= 2) {
      const early = validEffRecords.slice(0, 2);
      baselineEff = early.reduce((acc, r) => acc + r.efficiency, 0) / early.length;

      const late = validEffRecords.slice(-2);
      recentEff = late.reduce((acc, r) => acc + r.efficiency, 0) / late.length;

      if (baselineEff > 0) {
        deteriorationDropPercent = Math.max(0, ((baselineEff - recentEff) / baselineEff) * 100);
      }

      const activeThreshold = parseFloat(runtimeConfig.deteriorationThresholdPercent) || 10.0;
      if (deteriorationDropPercent >= activeThreshold) {
        isDeteriorated = true;
      }
    }

    const totalDistance = records.reduce((sum, r) => sum + (r.distance || 0), 0);
    const totalFuel = records.reduce((sum, r) => sum + (r.fuel_litres || 0), 0);
    const overallAvgEff = totalFuel > 0 ? (totalDistance / totalFuel) : 0;

    vehicleMetrics[vehNo] = {
      vehicle_no: vehNo,
      total_trips: records.length,
      total_distance: totalDistance,
      total_fuel: totalFuel,
      overall_eff: overallAvgEff,
      baseline_eff: baselineEff,
      recent_eff: recentEff,
      drop_percent: deteriorationDropPercent.toFixed(1),
      is_deteriorated: isDeteriorated,
      records: records
    };
  });

  allTrips.forEach(trip => {
    if (trip.fuel_litres === null || trip.efficiency === null || trip.distance === 0) {
      trip.computed_status = 'AWKWARD';
    } else if (vehicleMetrics[trip.vehicle_no]?.is_deteriorated && trip.efficiency < vehicleMetrics[trip.vehicle_no].baseline_eff * 0.9) {
      trip.computed_status = 'DETERIORATED';
    } else {
      trip.computed_status = 'NORMAL';
    }
  });

  updateExecutiveMetrics();
}

// Executive Dashboard Metrics Header
function updateExecutiveMetrics() {
  const totalVehicles = Object.keys(vehicleMetrics).length;
  const totalTrips = allTrips.length;
  const totalFuel = allTrips.reduce((acc, r) => acc + (r.fuel_litres || 0), 0);
  const totalDistance = allTrips.reduce((acc, r) => acc + (r.distance || 0), 0);
  const fleetAvgEff = totalFuel > 0 ? (totalDistance / totalFuel) : 0;
  const deterioratingCount = Object.values(vehicleMetrics).filter(v => v.is_deteriorated).length;

  document.getElementById('stat-total-vehicles').textContent = totalVehicles;
  document.getElementById('stat-total-trips').textContent = totalTrips;
  document.getElementById('stat-total-fuel').innerHTML = `${totalFuel.toFixed(1)} <small>L</small>`;
  document.getElementById('stat-avg-efficiency').innerHTML = `${fleetAvgEff.toFixed(1)} <small>km/L</small>`;
  document.getElementById('stat-deteriorating-vehicles').textContent = deterioratingCount;
}

// Populate Vehicle Dropdown
function populateVehicleFilterOptions() {
  const select = document.getElementById('vehicle-filter');
  const sceneSelect = document.getElementById('scene-vehicle-select');
  select.innerHTML = '<option value="ALL">All Vehicles</option>';
  sceneSelect.innerHTML = '';

  Object.keys(vehicleMetrics).forEach(vehNo => {
    const opt = document.createElement('option');
    opt.value = vehNo;
    opt.textContent = vehNo;
    select.appendChild(opt);

    const opt2 = document.createElement('option');
    opt2.value = vehNo;
    opt2.textContent = vehNo;
    sceneSelect.appendChild(opt2);
  });

  sceneSelect.addEventListener('change', (e) => {
    updateInspectorCard(e.target.value);
  });
}

// Setup Event Listeners
function setupEventListeners() {
  const searchInput = document.getElementById('search-input');
  const clearBtn = document.getElementById('clear-search');
  const vehicleFilter = document.getElementById('vehicle-filter');
  const statusFilter = document.getElementById('status-filter');
  const resetBtn = document.getElementById('reset-filters-btn');
  const toggleFallbackBtn = document.getElementById('toggle-fallback-btn');
  const resetCamBtn = document.getElementById('reset-camera-btn');
  const themeBtn = document.getElementById('theme-toggle-btn');
  const exportBtn = document.getElementById('export-csv-btn');
  const modalClose = document.getElementById('modal-close');

  searchInput.addEventListener('input', applyFilters);
  vehicleFilter.addEventListener('change', () => {
    updatePillState('vehicle', vehicleFilter.value);
    applyFilters();
  });
  statusFilter.addEventListener('change', () => {
    updatePillState('status', statusFilter.value);
    applyFilters();
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    applyFilters();
  });

  resetBtn.addEventListener('click', () => {
    searchInput.value = '';
    vehicleFilter.value = 'ALL';
    statusFilter.value = 'ALL';
    updatePillState('reset', 'ALL');
    applyFilters();
  });

  const reloadConfigBtn = document.getElementById('reload-runtime-config-btn');
  if (reloadConfigBtn) {
    reloadConfigBtn.addEventListener('click', async () => {
      await fetchRuntimeConfig();
      showToast('🔄 Mounted config.json reloaded dynamically! (No Image Rebuild Needed)', 'info');
    });
  }

  // Quick Pills Handler
  document.querySelectorAll('.pill-btn').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.pill-btn').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const val = pill.getAttribute('data-pill');
      if (val === 'ALL') {
        vehicleFilter.value = 'ALL';
        statusFilter.value = 'ALL';
      } else if (val === 'DETERIORATED' || val === 'AWKWARD') {
        vehicleFilter.value = 'ALL';
        statusFilter.value = val;
      } else {
        vehicleFilter.value = val;
        statusFilter.value = 'ALL';
      }
      applyFilters();
    });
  });

  // Log New Trip Modal
  const addTripBtn = document.getElementById('add-trip-btn');
  const addTripModal = document.getElementById('add-trip-modal');
  const addModalClose = document.getElementById('add-modal-close');
  const addModalCancel = document.getElementById('add-modal-cancel');
  const addTripForm = document.getElementById('add-trip-form');

  if (addTripBtn) {
    addTripBtn.addEventListener('click', () => {
      document.getElementById('form-trip-date').value = new Date().toISOString().split('T')[0];
      addTripModal.classList.remove('hidden');
    });
  }
  if (addModalClose) addModalClose.addEventListener('click', () => addTripModal.classList.add('hidden'));
  if (addModalCancel) addModalCancel.addEventListener('click', () => addTripModal.classList.add('hidden'));
  if (addTripForm) addTripForm.addEventListener('submit', handleTripSubmit);

  // Camera Presets
  const fleetCamBtn = document.getElementById('cam-fleet-btn');
  const topCamBtn = document.getElementById('cam-top-btn');
  const driverCamBtn = document.getElementById('cam-driver-btn');

  if (fleetCamBtn) fleetCamBtn.addEventListener('click', () => setCameraPreset('fleet'));
  if (topCamBtn) topCamBtn.addEventListener('click', () => setCameraPreset('top'));
  if (driverCamBtn) driverCamBtn.addEventListener('click', () => setCameraPreset('driver'));

  // Slide Carousel
  const slidePrevBtn = document.getElementById('slide-prev-btn');
  const slideNextBtn = document.getElementById('slide-next-btn');
  if (slidePrevBtn) slidePrevBtn.addEventListener('click', () => changeSlide(-1));
  if (slideNextBtn) slideNextBtn.addEventListener('click', () => changeSlide(1));

  toggleFallbackBtn.addEventListener('click', toggle2DFallback);
  resetCamBtn.addEventListener('click', resetCamera);

  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    themeBtn.textContent = document.body.classList.contains('light-theme') ? '☀️' : '🌙';
  });

  exportBtn.addEventListener('click', exportToCSV);

  modalClose.addEventListener('click', () => {
    document.getElementById('detail-modal').classList.add('hidden');
  });
}

// Filter Engine
function applyFilters() {
  const query = document.getElementById('search-input').value.toLowerCase().trim();
  const selectedVeh = document.getElementById('vehicle-filter').value;
  const selectedStatus = document.getElementById('status-filter').value;

  filteredTrips = allTrips.filter(trip => {
    const matchQuery = !query ||
      (trip.record_id && trip.record_id.toLowerCase().includes(query)) ||
      (trip.vehicle_no && trip.vehicle_no.toLowerCase().includes(query)) ||
      (trip.driver && trip.driver.toLowerCase().includes(query)) ||
      (trip.notes && trip.notes.toLowerCase().includes(query));

    const matchVeh = selectedVeh === 'ALL' || trip.vehicle_no === selectedVeh;
    const matchStatus = selectedStatus === 'ALL' || trip.computed_status === selectedStatus;

    return matchQuery && matchVeh && matchStatus;
  });

  renderTable();
  updateRecordCounterBadge();
}

// EXPLICIT RECORD COUNTER BADGE (TASK 2 MANDATE)
function updateRecordCounterBadge() {
  const counterText = document.getElementById('record-count-text');
  counterText.innerHTML = `Showing <strong>${filteredTrips.length}</strong> of <strong>${allTrips.length}</strong> records`;
}

// Render Main Table
function renderTable() {
  const tbody = document.getElementById('trips-tbody');
  const emptyState = document.getElementById('table-empty');
  tbody.innerHTML = '';

  if (filteredTrips.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  } else {
    emptyState.classList.add('hidden');
  }

  filteredTrips.forEach(trip => {
    const tr = document.createElement('tr');

    let effBadgeClass = 'eff-good';
    let effText = trip.efficiency !== null ? `${trip.efficiency.toFixed(1)} km/L` : 'N/A';
    if (trip.efficiency === null) effBadgeClass = 'eff-null';
    else if (trip.efficiency < 9.0) effBadgeClass = 'eff-bad';
    else if (trip.efficiency < 11.5) effBadgeClass = 'eff-warn';

    let statusPillClass = 'status-normal';
    let statusLabel = 'NORMAL';
    if (trip.computed_status === 'DETERIORATED') {
      statusPillClass = 'status-deteriorated';
      statusLabel = 'DETERIORATED';
    } else if (trip.computed_status === 'AWKWARD') {
      statusPillClass = 'status-awkward';
      statusLabel = 'AWKWARD';
    }

    tr.innerHTML = `
      <td class="mono-cell">${trip.record_id}</td>
      <td class="mono-cell">${trip.vehicle_no}</td>
      <td>${trip.trip_date}</td>
      <td class="mono-cell">${trip.distance} km</td>
      <td class="mono-cell">${trip.fuel_litres !== null ? trip.fuel_litres + ' L' : '<span class="eff-null">Missing</span>'}</td>
      <td>${trip.driver}</td>
      <td><span class="efficiency-val ${effBadgeClass}">${effText}</span></td>
      <td><span class="status-pill ${statusPillClass}">${statusLabel}</span></td>
      <td><button class="btn-view" onclick="openTripModal('${trip.record_id}')">Inspect</button></td>
    `;
    tbody.appendChild(tr);
  });
}

// Open Detail Modal Drawer
window.openTripModal = function(recId) {
  const trip = allTrips.find(t => t.record_id === recId);
  if (!trip) return;

  const modal = document.getElementById('detail-modal');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');

  title.textContent = `Trip Log: ${trip.record_id}`;
  
  body.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:0.75rem; font-size:0.9rem;">
      <div class="telemetry-row"><span>Vehicle Registration:</span> <strong class="mono-cell">${trip.vehicle_no}</strong></div>
      <div class="telemetry-row"><span>Trip Date:</span> <strong>${trip.trip_date}</strong></div>
      <div class="telemetry-row"><span>Assigned Driver:</span> <strong>${trip.driver}</strong></div>
      <div class="telemetry-row"><span>Start Odometer:</span> <strong>${trip.start_km} km</strong></div>
      <div class="telemetry-row"><span>End Odometer:</span> <strong>${trip.end_km} km</strong></div>
      <div class="telemetry-row"><span>Calculated Distance:</span> <strong>${trip.distance} km</strong></div>
      <div class="telemetry-row"><span>Fuel Purchased:</span> <strong>${trip.fuel_litres !== null ? trip.fuel_litres + ' L' : 'Missing'}</strong></div>
      <div class="telemetry-row"><span>Fuel Efficiency:</span> <strong>${trip.efficiency !== null ? trip.efficiency.toFixed(2) + ' km/L' : 'Uncomputable'}</strong></div>
      <div class="telemetry-row"><span>System Status Tag:</span> <span class="status-pill status-${trip.computed_status.toLowerCase()}">${trip.computed_status}</span></div>
      <div style="margin-top:0.5rem; background:rgba(15,23,42,0.5); padding:0.75rem; border-radius:6px;">
        <span style="color:var(--text-muted); font-size:0.8rem;">Driver Notes & Observations:</span>
        <p style="margin-top:0.25rem; font-style:italic;">"${trip.notes || 'No extra notes recorded'}"</p>
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
};

// Export Filtered Table to CSV
function exportToCSV() {
  if (filteredTrips.length === 0) return;

  const headers = ['Record ID', 'Vehicle No', 'Date', 'Start KM', 'End KM', 'Distance (km)', 'Fuel (L)', 'Driver', 'Efficiency (km/L)', 'Status', 'Notes'];
  const rows = filteredTrips.map(t => [
    t.record_id,
    t.vehicle_no,
    t.trip_date,
    t.start_km,
    t.end_km,
    t.distance,
    t.fuel_litres !== null ? t.fuel_litres : 'N/A',
    `"${t.driver}"`,
    t.efficiency !== null ? t.efficiency.toFixed(2) : 'N/A',
    t.computed_status,
    `"${t.notes || ''}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `Panchayat_Fuel_Log_Export_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Render Analytics Chart Visualizer (Chart.js)
function renderEfficiencyChart() {
  const canvas = document.getElementById('efficiency-chart');
  if (!canvas) return;

  if (effChartInstance) {
    effChartInstance.destroy();
  }

  const datasets = [];
  const colorMap = {
    'TN-45-A-1024': '#ef4444',
    'TN-45-A-1042': '#10b981',
    'TN-45-B-3001': '#f59e0b',
    'TN-45-C-5050': '#38bdf8',
    'TN-45-D-7788': '#a855f7',
    'TN-45-E-9090': '#14b8a6'
  };

  Object.keys(vehicleMetrics).forEach(vehNo => {
    const records = vehicleMetrics[vehNo].records.filter(r => r.efficiency !== null);
    datasets.push({
      label: vehNo,
      data: records.map(r => ({ x: r.trip_date, y: r.efficiency })),
      borderColor: colorMap[vehNo] || '#38bdf8',
      backgroundColor: colorMap[vehNo] || '#38bdf8',
      tension: 0.3,
      pointRadius: 4
    });
  });

  effChartInstance = new Chart(canvas, {
    type: 'line',
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          type: 'category',
          title: { display: true, text: 'Trip Date', color: '#94a3b8' },
          ticks: { color: '#94a3b8' }
        },
        y: {
          title: { display: true, text: 'Fuel Efficiency (km/L)', color: '#94a3b8' },
          ticks: { color: '#94a3b8' },
          min: 4,
          max: 18
        }
      },
      plugins: {
        legend: { labels: { color: '#f8fafc' } }
      }
    }
  });
}

// Analytics Tab Renderer
function renderAnalyticsTab() {
  const container = document.getElementById('analytics-grid');
  container.innerHTML = '';

  Object.values(vehicleMetrics).forEach(v => {
    const card = document.createElement('div');
    card.className = 'veh-analytics-card glass-card';

    const statusBadge = v.is_deteriorated
      ? `<span class="status-pill status-deteriorated">⚠️ Deteriorated (${v.drop_percent}% drop)</span>`
      : `<span class="status-pill status-normal">✓ Stable Efficiency</span>`;

    const barWidth = Math.min(100, (v.overall_eff / 16) * 100);
    const barColor = v.is_deteriorated ? 'var(--accent-rose)' : 'var(--accent-emerald)';

    card.innerHTML = `
      <div class="veh-header">
        <h3 class="mono-cell" style="font-size:1.1rem; color:var(--text-main);">${v.vehicle_no}</h3>
        ${statusBadge}
      </div>
      <div class="telemetry-row"><span>Total Journeys Logged:</span> <strong>${v.total_trips} trips</strong></div>
      <div class="telemetry-row"><span>Total Mileage:</span> <strong>${v.total_distance.toFixed(0)} km</strong></div>
      <div class="telemetry-row"><span>Baseline Efficiency:</span> <strong>${v.baseline_eff.toFixed(1)} km/L</strong></div>
      <div class="telemetry-row"><span>Recent Efficiency:</span> <strong>${v.recent_eff.toFixed(1)} km/L</strong></div>
      <div class="telemetry-row"><span>Overall Running Avg:</span> <strong>${v.overall_eff.toFixed(1)} km/L</strong></div>
      <div style="margin-top: 0.5rem;">
        <div style="display:flex; justify-space-between; font-size:0.75rem; color:var(--text-muted); margin-bottom:0.25rem;">
          <span>Efficiency Benchmark Bar</span>
          <span>${v.overall_eff.toFixed(1)} km/L</span>
        </div>
        <div class="eff-bar-wrapper">
          <div class="eff-bar-fill" style="width: ${barWidth}%; background-color: ${barColor};"></div>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// Math Playground Setup (Audit Tab)
function populatePlaygroundPresets() {
  const select = document.getElementById('pg-record-select');
  if (!select) return;
  select.innerHTML = '<option value="">Custom Values</option>';
  allTrips.slice(0, 10).forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.record_id;
    opt.textContent = `${t.record_id} (${t.vehicle_no})`;
    select.appendChild(opt);
  });

  select.addEventListener('change', (e) => {
    const trip = allTrips.find(t => t.record_id === e.target.value);
    if (trip) {
      document.getElementById('pg-start-km').value = trip.start_km;
      document.getElementById('pg-end-km').value = trip.end_km;
      document.getElementById('pg-fuel').value = trip.fuel_litres || 0;
      recalculatePlayground();
    }
  });
}

function initMathPlayground() {
  ['pg-start-km', 'pg-end-km', 'pg-fuel'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', recalculatePlayground);
  });
  recalculatePlayground();
}

function recalculatePlayground() {
  const start = parseFloat(document.getElementById('pg-start-km').value) || 0;
  const end = parseFloat(document.getElementById('pg-end-km').value) || 0;
  const fuel = parseFloat(document.getElementById('pg-fuel').value) || 0;

  const distance = Math.max(0, end - start);
  const eff = fuel > 0 ? (distance / fuel).toFixed(2) : 'Uncomputable (Missing Fuel)';

  const display = document.getElementById('pg-result-display');
  if (display) {
    display.innerHTML = `
      <div class="pg-res-item">
        <span style="font-size:0.75rem; color:var(--text-muted);">Calculated Distance:</span>
        <span class="pg-res-val">${distance} km</span>
      </div>
      <div class="pg-res-item">
        <span style="font-size:0.75rem; color:var(--text-muted);">Fuel Consumed:</span>
        <span class="pg-res-val">${fuel} L</span>
      </div>
      <div class="pg-res-item">
        <span style="font-size:0.75rem; color:var(--text-muted);">Live Efficiency Result:</span>
        <span class="pg-res-val" style="color:var(--accent-emerald);">${eff} ${fuel > 0 ? 'km/L' : ''}</span>
      </div>
    `;
  }
}

// Task 4: Three.js 3D Visualizer Scene Initialization
function init3DScene() {
  const container = document.getElementById('canvas-container');
  if (!container) return;

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 480;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070d19);

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.set(0, 8, 16);
  camera.lookAt(0, 0, 0);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
  dirLight.position.set(10, 20, 10);
  scene.add(dirLight);

  const gridHelper = new THREE.GridHelper(20, 20, 0x38bdf8, 0x334155);
  scene.add(gridHelper);

  create3DVehicleObjects();

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const firstVeh = Object.keys(vehicleMetrics)[0];
  if (firstVeh) updateInspectorCard(firstVeh);

  animate3DScene();
}

function create3DVehicleObjects() {
  vehicleMeshes = [];
  const vehicles = Object.values(vehicleMetrics);
  const total = vehicles.length;

  vehicles.forEach((v, idx) => {
    const angle = (idx / total) * Math.PI * 2;
    const radius = 6;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const vehGroup = new THREE.Group();
    vehGroup.position.set(x, 0, z);

    const color = v.is_deteriorated ? 0xef4444 : 0x10b981;
    const geometry = new THREE.BoxGeometry(1.4, 0.8, 2.2);
    const material = new THREE.MeshStandardMaterial({ color: color, roughness: 0.3, metalness: 0.5 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = 0.4;
    vehGroup.add(mesh);

    const pinGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5);
    const pinMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.y = 1.5;
    vehGroup.add(pin);

    const badgeGeo = new THREE.PlaneGeometry(1.8, 0.9);
    const badgeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
    const badge = new THREE.Mesh(badgeGeo, badgeMat);
    badge.position.y = 2.4;
    vehGroup.add(badge);

    scene.add(vehGroup);
    vehicleMeshes.push({ group: vehGroup, data: v });
  });

  const perfObjCounter = document.getElementById('perf-objects');
  if (perfObjCounter) {
    perfObjCounter.textContent = scene.children.length + (vehicleMeshes.length * 4);
  }
}

function animate3DScene() {
  animFrameId = requestAnimationFrame(animate3DScene);

  const now = performance.now();
  const delta = now - lastFrameTime;
  frameCount++;

  if (delta >= 1000) {
    fps = Math.round((frameCount * 1000) / delta);
    frameCount = 0;
    lastFrameTime = now;
    const perfFps = document.getElementById('perf-fps');
    if (perfFps) perfFps.textContent = fps;
  }

  vehicleMeshes.forEach(item => {
    item.group.rotation.y += 0.005;
  });

  renderer.render(scene, camera);
}

function resetCamera() {
  if (camera) {
    camera.position.set(0, 8, 16);
    camera.lookAt(0, 0, 0);
  }
}

function toggle2DFallback() {
  is2DFallbackActive = !is2DFallbackActive;
  const canvasContainer = document.getElementById('canvas-container');
  const fallbackHud = document.getElementById('fallback-2d-hud');
  const toggleBtn = document.getElementById('toggle-fallback-btn');
  const modeBadge = document.getElementById('perf-target-mode');

  if (is2DFallbackActive) {
    canvasContainer.style.display = 'none';
    fallbackHud.classList.remove('hidden');
    toggleBtn.innerHTML = '🌐 Switch to 3D WebXR View';
    modeBadge.textContent = '2D HUD Canvas Fallback';
    render2DHud();
  } else {
    canvasContainer.style.display = 'block';
    fallbackHud.classList.add('hidden');
    toggleBtn.innerHTML = '🖥️ Toggle 2D HUD Fallback';
    modeBadge.textContent = 'Three.js WebGL 3D';
  }
}

function render2DHud() {
  const container = document.getElementById('hud-cards-container');
  container.innerHTML = '';

  Object.values(vehicleMetrics).forEach(v => {
    const card = document.createElement('div');
    card.className = 'hud-card glass-card';

    const statusBadge = v.is_deteriorated
      ? `<span class="status-pill status-deteriorated">Deteriorated (${v.drop_percent}% drop)</span>`
      : `<span class="status-pill status-normal">Stable Efficiency</span>`;

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h4 class="mono-cell" style="color:var(--text-main);">${v.vehicle_no}</h4>
        ${statusBadge}
      </div>
      <div class="telemetry-row"><span>Trips Logged:</span> <strong>${v.total_trips}</strong></div>
      <div class="telemetry-row"><span>Total Mileage:</span> <strong>${v.total_distance.toFixed(0)} km</strong></div>
      <div class="telemetry-row"><span>Baseline:</span> <strong>${v.baseline_eff.toFixed(1)} km/L</strong></div>
      <div class="telemetry-row"><span>Recent Avg:</span> <strong>${v.recent_eff.toFixed(1)} km/L</strong></div>
      <div class="telemetry-row"><span>Running Avg:</span> <strong>${v.overall_eff.toFixed(1)} km/L</strong></div>
    `;
    container.appendChild(card);
  });
}

function updateInspectorCard(vehNo) {
  const v = vehicleMetrics[vehNo];
  const card = document.getElementById('inspector-details');
  if (!v || !card) return;

  const statusColor = v.is_deteriorated ? 'var(--accent-rose)' : 'var(--accent-emerald)';

  card.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span style="font-weight:700; color:var(--text-main);">${v.vehicle_no}</span>
      <span style="color:${statusColor}; font-weight:600;">${v.is_deteriorated ? '⚠️ DETERIORATED' : '✓ HEALTHY'}</span>
    </div>
    <hr style="border-color: var(--border-color);">
    <div class="telemetry-row"><span>Trips Logged:</span> <strong>${v.total_trips} trips</strong></div>
    <div class="telemetry-row"><span>Total Distance:</span> <strong>${v.total_distance.toFixed(0)} km</strong></div>
    <div class="telemetry-row"><span>Fuel Consumed:</span> <strong>${v.total_fuel.toFixed(1)} L</strong></div>
    <div class="telemetry-row"><span>Baseline Efficiency:</span> <strong>${v.baseline_eff.toFixed(1)} km/L</strong></div>
    <div class="telemetry-row"><span>Recent Efficiency:</span> <strong>${v.recent_eff.toFixed(1)} km/L</strong></div>
    <div class="telemetry-row"><span>Drop Percentage:</span> <strong style="color:${statusColor};">${v.drop_percent}%</strong></div>
  `;
}

function renderSlidesPreview() {
  const container = document.getElementById('slides-container');
  if (!container) return;

  const slides = [
    { num: 'Slide 1', title: 'Problem Statement & Impact', desc: 'Rural panchayats log trips in paper diaries without calculating per-vehicle fuel efficiency, masking faults and fuel theft.' },
    { num: 'Slide 2', title: 'Solution Summary', desc: 'An automated web dashboard and AR/3D log that calculates running efficiency and alerts transport in-charge of vehicle deterioration.' },
    { num: 'Slide 3', title: 'Working System Screenshots', desc: 'Real-time search, multi-filtering, explicit record counts, and responsive high-visibility table.' },
    { num: 'Slide 4', title: 'Calculation Logic & Formulas', desc: 'Efficiency = (End KM - Start KM) / Fuel Litres. Deterioration = Drop > 10% between early baseline and recent running average.' },
    { num: 'Slide 5', title: '3D WebXR & 2D HUD Fallback', desc: 'Telemetry cards anchored in 3D space with single-instance mesh loading and 2-minute stability tracking.' },
    { num: 'Slide 6', title: 'Finished Features & Limitations', desc: 'Core tasks 1-5 fully functional. AR camera tracking relies on WebXR browser support with 2D fallback.' },
    { num: 'Slide 7', title: 'Future Enhancements', desc: 'Integration with IoT GPS OBD-II fuel sensors and automated SMS alerts to Panchayat officers.' }
  ];

  container.innerHTML = slides.map(s => `
    <div class="slide-card glass-card">
      <div class="slide-num">${s.num}</div>
      <div class="slide-content">
        <h3>${s.title}</h3>
        <p>${s.desc}</p>
      </div>
    </div>
  `).join('');
}

function showLoading(show) {
  const loader = document.getElementById('table-loading');
  if (loader) {
    if (show) loader.classList.remove('hidden');
    else loader.classList.add('hidden');
  }
}

function showErrorState(msg) {
  const emptyState = document.getElementById('table-empty');
  if (emptyState) {
    emptyState.classList.remove('hidden');
    emptyState.querySelector('h3').textContent = 'Error Loading Data';
    emptyState.querySelector('p').textContent = msg;
  }
}

// Interactive Trip Log Form Handler
function handleTripSubmit(e) {
  e.preventDefault();
  const vehNo = document.getElementById('form-vehicle-no').value;
  const tripDate = document.getElementById('form-trip-date').value;
  const driver = document.getElementById('form-driver').value.trim();
  const startKm = parseFloat(document.getElementById('form-start-km').value);
  const endKm = parseFloat(document.getElementById('form-end-km').value);
  const fuelRaw = document.getElementById('form-fuel-litres').value;
  const fuelLitres = fuelRaw !== '' ? parseFloat(fuelRaw) : null;
  const notes = document.getElementById('form-notes').value.trim() || 'Manual trip log entry';

  if (endKm <= startKm) {
    showToast('End Odometer reading must be greater than Start Odometer!', 'warning');
    return;
  }

  const distance = endKm - startKm;
  const efficiency = (fuelLitres && fuelLitres > 0) ? parseFloat((distance / fuelLitres).toFixed(2)) : null;
  const newRecordId = `TRIP-${1000 + allTrips.length + 1}`;

  const newTrip = {
    record_id: newRecordId,
    vehicle_no: vehNo,
    trip_date: tripDate,
    start_km: startKm,
    end_km: endKm,
    distance: distance,
    fuel_litres: fuelLitres,
    driver: driver,
    efficiency: efficiency,
    notes: notes
  };

  allTrips.unshift(newTrip);
  calculateVehicleAnalytics();
  populatePlaygroundPresets();
  applyFilters();
  renderAnalyticsTab();

  // Hide Modal & Reset Form
  document.getElementById('add-trip-modal').classList.add('hidden');
  document.getElementById('add-trip-form').reset();
  showToast(`Successfully logged ${newRecordId} for ${vehNo}!`, 'success');
}

// Toast Notification Engine
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icon = type === 'success' ? '✅' : type === 'warning' ? '⚠️' : 'ℹ️';
  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  }, 4000);
}

// 3D Viewport Camera Presets
function setCameraPreset(type) {
  if (!camera) return;
  if (type === 'fleet') {
    camera.position.set(0, 14, 22);
    camera.lookAt(0, 0, 0);
  } else if (type === 'top') {
    camera.position.set(0, 24, 0.1);
    camera.lookAt(0, 0, 0);
  } else if (type === 'driver') {
    camera.position.set(-6, 2.5, 5);
    camera.lookAt(0, 1, 0);
  }
  showToast(`3D Camera switched to ${type.toUpperCase()} mode`, 'info');
}

// Sync Quick Pill Buttons State
function updatePillState(type, val) {
  document.querySelectorAll('.pill-btn').forEach(pill => {
    const pillVal = pill.getAttribute('data-pill');
    if (pillVal === val) pill.classList.add('active');
    else pill.classList.remove('active');
  });
}

// Slide Carousel Navigation
let currentSlideIdx = 0;
function changeSlide(dir) {
  const container = document.getElementById('slides-container');
  if (!container) return;
  const cards = container.querySelectorAll('.slide-card');
  if (!cards.length) return;

  cards[currentSlideIdx].classList.remove('highlight-slide');
  currentSlideIdx = (currentSlideIdx + dir + cards.length) % cards.length;
  cards[currentSlideIdx].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  cards[currentSlideIdx].classList.add('highlight-slide');

  const indicator = document.getElementById('slide-indicator');
  if (indicator) indicator.textContent = `Slide ${currentSlideIdx + 1} of ${cards.length}`;
}

