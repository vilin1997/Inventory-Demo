import {
  STORAGE_KEY,
  compatibilityRules,
  createInitialState,
  featureGroups,
  productTemplates
} from './data.js';
import {
  buildBom,
  buildSku,
  calculateAvailability,
  consumeMaterials,
  createMovementId,
  createReservationId,
  generateValidSkuSamples,
  getOptionAvailability,
  getProduct,
  normalizeSelection,
  nowLabel,
  releaseMaterials,
  reserveMaterials,
  validateSelection
} from './logic.js';

const app = document.querySelector('#app');

const ui = {
  tab: 'customer',
  productId: 'a100',
  optionIds: normalizeSelection('a100', ['can', 'standard-case', 'standard-power']),
  qty: 6,
  customer: '演示客户'
};

let state = loadState();

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.warn('无法读取本地演示数据，已使用初始数据。', error);
  }
  return createInitialState();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function numberLabel(value) {
  return value === Infinity ? '不限' : String(value);
}

function typeLabel(type) {
  return type === 'software' ? '软件' : '硬件';
}

function trackLabel(material) {
  return material.trackStock ? '扣减库存' : '不扣库存';
}

function statusBadge(kind, label) {
  return `<span class="badge ${kind}">${escapeHtml(label)}</span>`;
}

function render() {
  const availability = calculateAvailability(state.materials, ui.productId, ui.optionIds, ui.qty);
  const validation = validateSelection(ui.productId, ui.optionIds);

  app.innerHTML = `
    <header class="app-header">
      <div>
        <p class="eyebrow">Battery Accessories Inventory Demo</p>
        <h1>电池配件库存管理 Demo</h1>
      </div>
      <div class="header-actions">
        <button class="ghost-button" data-action="reset-data" title="重置 mock 数据">重置数据</button>
      </div>
    </header>

    <section class="metric-strip">
      ${renderMetric('物料种类', state.materials.length)}
      ${renderMetric('锁定记录', state.reservations.filter((item) => item.status === 'locked').length)}
      ${renderMetric('当前 SKU 可生产', numberLabel(availability.canBuild))}
      ${renderMetric('交付周期', '待确认')}
    </section>

    <nav class="tabs" aria-label="主导航">
      ${renderTab('customer', '客户自选')}
      ${renderTab('it', 'IT 维护')}
      ${renderTab('reservations', '锁定扣减')}
      ${renderTab('dashboard', '概览')}
      ${renderTab('questions', '沟通问题')}
    </nav>

    <main>
      ${ui.tab === 'customer' ? renderCustomerTab(availability, validation) : ''}
      ${ui.tab === 'it' ? renderItTab() : ''}
      ${ui.tab === 'reservations' ? renderReservationsTab() : ''}
      ${ui.tab === 'dashboard' ? renderDashboardTab() : ''}
      ${ui.tab === 'questions' ? renderQuestionsTab() : ''}
    </main>
  `;
}

function renderMetric(label, value) {
  return `
    <div class="metric">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `;
}

function renderTab(tab, label) {
  return `
    <button class="tab ${ui.tab === tab ? 'active' : ''}" data-action="change-tab" data-tab="${tab}">
      ${escapeHtml(label)}
    </button>
  `;
}

function renderCustomerTab(availability, validation) {
  const sku = buildSku(ui.productId, ui.optionIds);
  const selectedOptionNames = sku.options.map((option) => option.name).join(' / ');
  const reserveDisabled = !validation.ok || !availability.enoughForRequest;

  return `
    <section class="workspace two-column">
      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Customer Portal</p>
            <h2>产品配置</h2>
          </div>
          ${validation.ok ? statusBadge('success', '配置有效') : statusBadge('danger', '配置冲突')}
        </div>

        <label class="field">
          <span>基础产品</span>
          <select data-action="change-product">
            ${productTemplates
              .map(
                (product) => `
                  <option value="${product.id}" ${product.id === ui.productId ? 'selected' : ''}>
                    ${escapeHtml(product.name)}
                  </option>
                `
              )
              .join('')}
          </select>
        </label>

        ${featureGroups.map(renderFeatureGroup).join('')}
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Availability</p>
            <h2>库存结果</h2>
          </div>
          ${availability.enoughForRequest ? statusBadge('success', '库存满足') : statusBadge('warning', '存在缺口')}
        </div>

        <div class="sku-block">
          <span>SKU</span>
          <strong>${escapeHtml(sku.id)}</strong>
          <small>${escapeHtml(selectedOptionNames)}</small>
        </div>

        <div class="result-grid">
          ${renderMetric('需求数量', ui.qty)}
          ${renderMetric('可生产数量', numberLabel(availability.canBuild))}
          ${renderMetric('缺口物料', availability.shortages.length)}
          ${renderMetric('交付周期', '待确认')}
        </div>

        <div class="form-grid">
          <label class="field">
            <span>客户名称</span>
            <input data-action="change-customer" value="${escapeHtml(ui.customer)}" />
          </label>
          <label class="field">
            <span>需求数量</span>
            <input type="number" min="1" max="999" data-action="change-qty" value="${ui.qty}" />
          </label>
        </div>

        ${renderValidationMessages(validation, availability)}

        <div class="action-row">
          <button class="primary-button" data-action="reserve-current" ${reserveDisabled ? 'disabled' : ''}>
            锁定库存
          </button>
          <button class="ghost-button" data-action="open-bom">查看 BOM</button>
        </div>

        ${renderBomTable(availability.lines)}
      </div>
    </section>
  `;
}

function renderFeatureGroup(group) {
  return `
    <section class="feature-group">
      <div class="feature-title">
        <strong>${escapeHtml(group.name)}</strong>
        <span>${group.required ? '必选' : '可选'}</span>
      </div>
      <div class="option-grid">
        ${group.options
          .map((option) => {
            const selected = ui.optionIds.includes(option.id);
            const availability = getOptionAvailability(option.id, ui.optionIds);
            const disabled = availability.disabled && !selected;
            return `
              <button
                class="option-button ${selected ? 'selected' : ''}"
                data-action="toggle-option"
                data-option-id="${option.id}"
                data-group-id="${group.id}"
                ${disabled ? 'disabled' : ''}
                title="${escapeHtml(availability.messages[0] ?? option.description)}"
              >
                <strong>${escapeHtml(option.name)}</strong>
                <span>${escapeHtml(option.description)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderValidationMessages(validation, availability) {
  const messages = [
    ...validation.issues.map((issue) => issue.message),
    ...availability.shortages.map((line) => {
      const material = line.material;
      return `${material.name}缺口 ${line.shortage}，当前可用 ${line.available}`;
    })
  ];

  if (messages.length === 0) {
    return `<div class="notice success">当前配置可锁定库存；交付周期计算仍为待确认项。</div>`;
  }

  return `
    <div class="notice warning">
      ${messages.map((message) => `<div>${escapeHtml(message)}</div>`).join('')}
    </div>
  `;
}

function renderBomTable(lines) {
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>物料</th>
            <th>类型</th>
            <th>单件用量</th>
            <th>请求用量</th>
            <th>可用</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          ${lines
            .map(
              (line) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(line.material.name)}</strong>
                    <small>${escapeHtml(line.material.code)} / ${escapeHtml(line.sources.join(', '))}</small>
                  </td>
                  <td>${typeLabel(line.material.type)}</td>
                  <td>${line.qty}</td>
                  <td>${line.required}</td>
                  <td>${numberLabel(line.available)}</td>
                  <td>${line.enough ? statusBadge('success', trackLabel(line.material)) : statusBadge('danger', `缺 ${line.shortage}`)}</td>
                </tr>
              `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderItTab() {
  const samples = generateValidSkuSamples(32);

  return `
    <section class="workspace">
      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Operations</p>
            <h2>物料库存</h2>
          </div>
          ${statusBadge('neutral', 'mock 数据')}
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>物料</th>
                <th>类型</th>
                <th>库存</th>
                <th>已锁定</th>
                <th>可用</th>
                <th>扣减方式</th>
              </tr>
            </thead>
            <tbody>
              ${state.materials.map(renderMaterialRow).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">SKU / BOM</p>
            <h2>有效 SKU 样例</h2>
          </div>
          ${statusBadge('neutral', `${samples.length} 条`)}
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>配置</th>
                <th>BOM 物料</th>
                <th>可生产</th>
              </tr>
            </thead>
            <tbody>
              ${samples
                .map((sample) => {
                  const availability = calculateAvailability(state.materials, sample.productId, sample.optionIds, 1);
                  return `
                    <tr>
                      <td><strong>${escapeHtml(sample.sku.id)}</strong></td>
                      <td><small>${escapeHtml(sample.sku.options.map((option) => option.name).join(' / '))}</small></td>
                      <td><small>${escapeHtml(sample.bom.map((line) => line.materialId).join(', '))}</small></td>
                      <td>${numberLabel(availability.canBuild)}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Rules</p>
            <h2>功能兼容规则</h2>
          </div>
          ${statusBadge('neutral', `${compatibilityRules.length} 条`)}
        </div>
        <div class="rule-list">
          ${compatibilityRules
            .map(
              (rule) => `
                <div class="rule-item">
                  <strong>${rule.type === 'conflict' ? '互斥' : '依赖'}</strong>
                  <span>${escapeHtml(rule.message)}</span>
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function renderMaterialRow(material) {
  const available = material.trackStock ? Math.max(0, material.stock - material.reserved) : Infinity;
  return `
    <tr>
      <td>
        <strong>${escapeHtml(material.name)}</strong>
        <small>${escapeHtml(material.code)}</small>
      </td>
      <td>${typeLabel(material.type)}</td>
      <td>
        ${
          material.trackStock
            ? `<input class="table-input" type="number" min="0" data-action="change-material" data-material-id="${material.id}" data-field="stock" value="${material.stock}" />`
            : '不限'
        }
      </td>
      <td>
        ${
          material.trackStock
            ? `<input class="table-input" type="number" min="0" data-action="change-material" data-material-id="${material.id}" data-field="reserved" value="${material.reserved}" />`
            : '-'
        }
      </td>
      <td>${numberLabel(available)}</td>
      <td>${trackLabel(material)}</td>
    </tr>
  `;
}

function renderReservationsTab() {
  return `
    <section class="workspace">
      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Reservation</p>
            <h2>库存锁定与扣减</h2>
          </div>
          ${statusBadge('neutral', '不引入正式单据')}
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>编号</th>
                <th>客户</th>
                <th>SKU</th>
                <th>数量</th>
                <th>状态</th>
                <th>时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${state.reservations.map(renderReservationRow).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Audit</p>
            <h2>库存变动日志</h2>
          </div>
        </div>
        <div class="timeline">
          ${state.movements
            .slice()
            .reverse()
            .map(
              (movement) => `
                <div class="timeline-item">
                  <strong>${escapeHtml(movement.createdAt)}</strong>
                  <span>${escapeHtml(movement.summary)}</span>
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function renderReservationRow(reservation) {
  const sku = buildSku(reservation.productId, reservation.optionIds);
  const statusMap = {
    locked: statusBadge('warning', '已锁定'),
    released: statusBadge('neutral', '已释放'),
    consumed: statusBadge('success', '已扣减')
  };

  return `
    <tr>
      <td><strong>${escapeHtml(reservation.id)}</strong></td>
      <td>${escapeHtml(reservation.customer)}</td>
      <td>
        <strong>${escapeHtml(sku.id)}</strong>
        <small>${escapeHtml(sku.options.map((option) => option.name).join(' / '))}</small>
      </td>
      <td>${reservation.qty}</td>
      <td>${statusMap[reservation.status] ?? reservation.status}</td>
      <td>${escapeHtml(reservation.createdAt)}</td>
      <td>
        <div class="row-actions">
          <button class="small-button" data-action="release-reservation" data-reservation-id="${reservation.id}" ${reservation.status !== 'locked' ? 'disabled' : ''}>释放</button>
          <button class="small-button dark" data-action="consume-reservation" data-reservation-id="${reservation.id}" ${reservation.status !== 'locked' ? 'disabled' : ''}>扣减</button>
        </div>
      </td>
    </tr>
  `;
}

function renderDashboardTab() {
  const samples = generateValidSkuSamples(24).map((sample) => ({
    ...sample,
    availability: calculateAvailability(state.materials, sample.productId, sample.optionIds, 1)
  }));
  const risky = samples.filter((sample) => sample.availability.canBuild < 10).slice(0, 8);
  const lockedQty = state.reservations
    .filter((reservation) => reservation.status === 'locked')
    .reduce((sum, reservation) => sum + reservation.qty, 0);

  return `
    <section class="workspace">
      <div class="dashboard-grid">
        ${renderDashboardTile('已锁定数量', lockedQty)}
        ${renderDashboardTile('低库存 SKU', risky.length)}
        ${renderDashboardTile('软件物料种类', state.materials.filter((item) => item.type === 'software').length)}
        ${renderDashboardTile('交付周期', '待确认')}
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Risk</p>
            <h2>低库存 SKU</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>配置</th>
                <th>可生产</th>
                <th>瓶颈物料</th>
              </tr>
            </thead>
            <tbody>
              ${risky
                .map((sample) => {
                  const bottleneck = sample.availability.lines
                    .filter((line) => line.material?.trackStock)
                    .sort((a, b) => a.canBuild - b.canBuild)[0];
                  return `
                    <tr>
                      <td><strong>${escapeHtml(sample.sku.id)}</strong></td>
                      <td><small>${escapeHtml(sample.sku.options.map((option) => option.name).join(' / '))}</small></td>
                      <td>${numberLabel(sample.availability.canBuild)}</td>
                      <td>${bottleneck ? escapeHtml(bottleneck.material.name) : '-'}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

function renderDashboardTile(label, value) {
  return `
    <div class="dashboard-tile">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `;
}

function renderQuestionsTab() {
  return `
    <section class="workspace">
      <div class="panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Discovery</p>
            <h2>下次沟通问题</h2>
          </div>
          ${statusBadge('neutral', 'docs/discussion-questions.md')}
        </div>
        <div class="question-grid">
          ${[
            '客户查看库存后是否允许直接锁定？',
            '软件物料是否按授权数量扣减？',
            'SKU 是预先维护还是按配置实时生成？',
            '客户是否能看到完整 BOM？',
            '库存扣减发生在锁定、出库还是交付时？',
            '后续交付周期按天数还是具体日期展示？'
          ]
            .map((question) => `<div class="question-item">${escapeHtml(question)}</div>`)
            .join('')}
        </div>
        <p class="doc-link">完整记录见 docs/discussion-questions.md，README 会指向该文件。</p>
      </div>
    </section>
  `;
}

function handleToggleOption(target) {
  const optionId = target.dataset.optionId;
  const groupId = target.dataset.groupId;
  const group = featureGroups.find((item) => item.id === groupId);
  const selected = new Set(ui.optionIds);

  if (group.selection === 'single') {
    for (const option of group.options) {
      selected.delete(option.id);
    }
    selected.add(optionId);
  } else if (selected.has(optionId)) {
    selected.delete(optionId);
  } else {
    selected.add(optionId);
  }

  ui.optionIds = normalizeSelection(ui.productId, [...selected]);
}

function createReservation() {
  const qty = Math.max(1, Number(ui.qty) || 1);
  const result = reserveMaterials(state.materials, ui.productId, ui.optionIds, qty);
  if (!result.ok) {
    return;
  }

  const sku = buildSku(ui.productId, ui.optionIds);
  const reservation = {
    id: createReservationId(state.reservations),
    customer: ui.customer.trim() || '演示客户',
    productId: ui.productId,
    optionIds: [...ui.optionIds],
    qty,
    status: 'locked',
    createdAt: nowLabel()
  };

  state = {
    ...state,
    materials: result.materials,
    reservations: [reservation, ...state.reservations],
    movements: [
      ...state.movements,
      {
        id: createMovementId(state.movements),
        type: 'lock',
        summary: `${reservation.customer}锁定 ${sku.id} x ${qty}`,
        createdAt: reservation.createdAt
      }
    ]
  };
  saveState();
}

function updateReservation(id, mode) {
  const reservation = state.reservations.find((item) => item.id === id);
  if (!reservation || reservation.status !== 'locked') {
    return;
  }

  const sku = buildSku(reservation.productId, reservation.optionIds);
  const nextStatus = mode === 'consume' ? 'consumed' : 'released';
  const nextMaterials =
    mode === 'consume'
      ? consumeMaterials(state.materials, reservation.productId, reservation.optionIds, reservation.qty)
      : releaseMaterials(state.materials, reservation.productId, reservation.optionIds, reservation.qty);

  state = {
    ...state,
    materials: nextMaterials,
    reservations: state.reservations.map((item) =>
      item.id === id ? { ...item, status: nextStatus } : item
    ),
    movements: [
      ...state.movements,
      {
        id: createMovementId(state.movements),
        type: mode,
        summary: `${mode === 'consume' ? '扣减' : '释放'} ${sku.id} x ${reservation.qty}`,
        createdAt: nowLabel()
      }
    ]
  };
  saveState();
}

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) {
    return;
  }

  const action = target.dataset.action;
  let shouldRender = false;

  if (action === 'change-tab') {
    ui.tab = target.dataset.tab;
    shouldRender = true;
  }

  if (action === 'toggle-option') {
    handleToggleOption(target);
    shouldRender = true;
  }

  if (action === 'reserve-current') {
    createReservation();
    ui.tab = 'reservations';
    shouldRender = true;
  }

  if (action === 'reset-data') {
    state = createInitialState();
    saveState();
    shouldRender = true;
  }

  if (action === 'release-reservation') {
    updateReservation(target.dataset.reservationId, 'release');
    shouldRender = true;
  }

  if (action === 'consume-reservation') {
    updateReservation(target.dataset.reservationId, 'consume');
    shouldRender = true;
  }

  if (action === 'open-bom') {
    target.closest('.panel').querySelector('.table-wrap')?.scrollIntoView({ behavior: 'smooth' });
    shouldRender = false;
  }

  if (shouldRender) {
    render();
  }
});

app.addEventListener('input', (event) => {
  const target = event.target;
  const action = target.dataset.action;

  if (action === 'change-qty') {
    ui.qty = Math.max(1, Number(target.value) || 1);
  }

  if (action === 'change-customer') {
    ui.customer = target.value;
  }

  if (action === 'change-material') {
    const materialId = target.dataset.materialId;
    const field = target.dataset.field;
    state = {
      ...state,
      materials: state.materials.map((material) =>
        material.id === materialId ? { ...material, [field]: Math.max(0, Number(target.value) || 0) } : material
      )
    };
    saveState();
  }
});

app.addEventListener('change', (event) => {
  const target = event.target;
  if (target.dataset.action === 'change-product') {
    ui.productId = target.value;
    ui.optionIds = normalizeSelection(ui.productId, ui.optionIds);
    render();
  }
  if (['change-qty', 'change-customer', 'change-material'].includes(target.dataset.action)) {
    render();
  }
});

render();
