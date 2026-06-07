export const STORAGE_KEY = 'battery-inventory-demo-state-v1';

export const productTemplates = [
  {
    id: 'a100',
    code: 'A100',
    name: 'A100 智能电池控制盒',
    description: '面向轻型动力电池包的标准控制盒，支持通信、防护和软件功能组合。',
    baseMaterials: [
      { materialId: 'hw-cell-core', qty: 1 },
      { materialId: 'hw-bms-basic', qty: 1 },
      { materialId: 'hw-case-standard', qty: 1 },
      { materialId: 'sw-standard', qty: 1 }
    ]
  },
  {
    id: 'm200',
    code: 'M200',
    name: 'M200 模块化电池配件包',
    description: '面向中型项目的模块化配件包，使用增强 BMS 和可选通信模块。',
    baseMaterials: [
      { materialId: 'hw-cell-core', qty: 2 },
      { materialId: 'hw-bms-pro', qty: 1 },
      { materialId: 'hw-case-standard', qty: 1 },
      { materialId: 'sw-standard', qty: 1 }
    ]
  }
];

export const featureGroups = [
  {
    id: 'communication',
    name: '通信方式',
    required: true,
    selection: 'single',
    options: [
      {
        id: 'can',
        code: 'CAN',
        name: 'CAN 总线',
        description: '车辆和工业控制常用通信方式。',
        materials: [{ materialId: 'hw-can-module', qty: 1 }]
      },
      {
        id: 'rs485',
        code: '485',
        name: 'RS485',
        description: '适合长距离布线和传统设备接入。',
        materials: [{ materialId: 'hw-rs485-module', qty: 1 }]
      },
      {
        id: 'bluetooth',
        code: 'BT',
        name: '蓝牙调试',
        description: '支持近距离移动端调试。',
        materials: [{ materialId: 'hw-bluetooth-module', qty: 1 }]
      }
    ]
  },
  {
    id: 'protection',
    name: '防护等级',
    required: true,
    selection: 'single',
    options: [
      {
        id: 'standard-case',
        code: 'STD',
        name: '标准外壳',
        description: '常规室内或设备内部安装。',
        materials: []
      },
      {
        id: 'ip67-case',
        code: 'IP67',
        name: 'IP67 密封',
        description: '增强密封外壳和防水线束。',
        materials: [
          { materialId: 'hw-case-ip67', qty: 1 },
          { materialId: 'hw-waterproof-harness', qty: 1 }
        ],
        removeBaseMaterials: ['hw-case-standard']
      }
    ]
  },
  {
    id: 'power',
    name: '功率能力',
    required: true,
    selection: 'single',
    options: [
      {
        id: 'standard-power',
        code: 'SP',
        name: '标准功率',
        description: '常规电流输出。',
        materials: []
      },
      {
        id: 'high-power',
        code: 'HP',
        name: '高电流输出',
        description: '增加高电流继电器和散热片。',
        materials: [
          { materialId: 'hw-high-current-relay', qty: 1 },
          { materialId: 'hw-heat-sink', qty: 1 }
        ]
      }
    ]
  },
  {
    id: 'software',
    name: '软件功能',
    required: false,
    selection: 'multi',
    options: [
      {
        id: 'remote-monitoring',
        code: 'RM',
        name: '远程监控授权',
        description: '按数量扣减的软件授权。',
        materials: [{ materialId: 'sw-remote-license', qty: 1 }]
      },
      {
        id: 'diagnostics-pro',
        code: 'DP',
        name: '高级诊断包',
        description: '不扣库存的软件功能包。',
        materials: [{ materialId: 'sw-diagnostics-pro', qty: 1 }]
      }
    ]
  }
];

export const compatibilityRules = [
  {
    type: 'conflict',
    a: 'bluetooth',
    b: 'ip67-case',
    message: '蓝牙调试与 IP67 密封互斥：当前方案中蓝牙天线开孔会破坏密封等级。'
  },
  {
    type: 'conflict',
    a: 'rs485',
    b: 'remote-monitoring',
    message: 'RS485 与远程监控授权暂不组合：客户需要确认网关方案后再开放。'
  },
  {
    type: 'requires',
    a: 'high-power',
    b: 'ip67-case',
    message: '高电流输出需要选择 IP67 密封外壳，作为增强散热和线束方案的前置条件。'
  }
];

export const initialMaterials = [
  {
    id: 'hw-cell-core',
    type: 'hardware',
    code: 'MAT-HW-001',
    name: '电池接口核心板',
    stock: 480,
    reserved: 32,
    trackStock: true
  },
  {
    id: 'hw-bms-basic',
    type: 'hardware',
    code: 'MAT-HW-002',
    name: '基础 BMS 控制板',
    stock: 120,
    reserved: 20,
    trackStock: true
  },
  {
    id: 'hw-bms-pro',
    type: 'hardware',
    code: 'MAT-HW-003',
    name: '增强 BMS 控制板',
    stock: 36,
    reserved: 5,
    trackStock: true
  },
  {
    id: 'hw-case-standard',
    type: 'hardware',
    code: 'MAT-HW-004',
    name: '标准铝壳',
    stock: 90,
    reserved: 8,
    trackStock: true
  },
  {
    id: 'hw-case-ip67',
    type: 'hardware',
    code: 'MAT-HW-005',
    name: 'IP67 密封外壳',
    stock: 26,
    reserved: 4,
    trackStock: true
  },
  {
    id: 'hw-waterproof-harness',
    type: 'hardware',
    code: 'MAT-HW-006',
    name: '防水线束套件',
    stock: 31,
    reserved: 6,
    trackStock: true
  },
  {
    id: 'hw-can-module',
    type: 'hardware',
    code: 'MAT-HW-007',
    name: 'CAN 通信模块',
    stock: 70,
    reserved: 10,
    trackStock: true
  },
  {
    id: 'hw-rs485-module',
    type: 'hardware',
    code: 'MAT-HW-008',
    name: 'RS485 通信模块',
    stock: 18,
    reserved: 3,
    trackStock: true
  },
  {
    id: 'hw-bluetooth-module',
    type: 'hardware',
    code: 'MAT-HW-009',
    name: '蓝牙通信模块',
    stock: 42,
    reserved: 12,
    trackStock: true
  },
  {
    id: 'hw-high-current-relay',
    type: 'hardware',
    code: 'MAT-HW-010',
    name: '高电流继电器',
    stock: 21,
    reserved: 5,
    trackStock: true
  },
  {
    id: 'hw-heat-sink',
    type: 'hardware',
    code: 'MAT-HW-011',
    name: '增强散热片',
    stock: 19,
    reserved: 2,
    trackStock: true
  },
  {
    id: 'sw-standard',
    type: 'software',
    code: 'MAT-SW-001',
    name: '标准固件',
    stock: null,
    reserved: 0,
    trackStock: false
  },
  {
    id: 'sw-remote-license',
    type: 'software',
    code: 'MAT-SW-002',
    name: '远程监控授权',
    stock: 24,
    reserved: 6,
    trackStock: true
  },
  {
    id: 'sw-diagnostics-pro',
    type: 'software',
    code: 'MAT-SW-003',
    name: '高级诊断功能包',
    stock: null,
    reserved: 0,
    trackStock: false
  }
];

export function createInitialState() {
  return {
    materials: initialMaterials.map((item) => ({ ...item })),
    reservations: [
      {
        id: 'RSV-1001',
        customer: '华东样机客户',
        productId: 'a100',
        optionIds: ['can', 'standard-case', 'standard-power'],
        qty: 8,
        status: 'locked',
        createdAt: '2026-06-07 09:30'
      },
      {
        id: 'RSV-1002',
        customer: '海外项目演示',
        productId: 'm200',
        optionIds: ['bluetooth', 'standard-case', 'standard-power', 'diagnostics-pro'],
        qty: 4,
        status: 'locked',
        createdAt: '2026-06-07 10:15'
      }
    ],
    movements: [
      {
        id: 'MOV-1001',
        type: 'lock',
        summary: '华东样机客户锁定 A100-CAN-STD-SP x 8',
        createdAt: '2026-06-07 09:30'
      },
      {
        id: 'MOV-1002',
        type: 'adjust',
        summary: 'IT 初始化演示库存',
        createdAt: '2026-06-07 09:00'
      }
    ]
  };
}
