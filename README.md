# 电池配件库存管理 Demo

这是一个用于客户沟通的纯前端库存管理 Demo。业务重点是：客户自选产品和附加功能，系统实时生成 SKU，按 BOM 计算物料库存是否满足，并支持简单的库存锁定、释放和扣减。

当前版本参考 InvenTree 的 Part、Stock、BOM、Virtual Part 等底层概念，但不直接接入 InvenTree 后端，也不引入正式单据流。

## 功能范围

已实现：

1. 客户侧产品配置。
2. 附加功能互斥和依赖规则。
3. 产品 + 功能组合生成 SKU。
4. SKU 对应 BOM 物料清单。
5. 硬件物料和软件物料。
6. 软件物料可设置为扣减库存或不扣库存。
7. 根据 BOM 计算当前可生产数量。
8. 库存锁定、释放和扣减。
9. IT 侧 mock 库存调整。
10. SKU/BOM 样例列表、低库存概览、库存变动日志。

暂不实现：

1. 交付周期自动计算。
2. 销售单、采购单、生产单、领料单。
3. 后端数据库。
4. 登录和权限系统。
5. 多层 BOM、批次、序列号和仓位管理。

## 目录说明

```text
battery-inventory-demo/
  index.html
  server.mjs
  package.json
  PROMPT.md
  README.md
  docs/
    discussion-questions.md
  scripts/
    build.mjs
  src/
    app.js
    data.js
    logic.js
    styles.css
  tests/
    smoke.mjs
```

核心文件：

1. `src/data.js`：mock 产品、功能、物料、规则、初始库存。
2. `src/logic.js`：SKU、BOM、库存可用量、锁定、释放、扣减计算。
3. `src/app.js`：页面渲染和交互。
4. `docs/discussion-questions.md`：下次需求沟通问题记录。
5. `PROMPT.md`：给其他 AI Agent 使用的非破坏性修改守则。

## 环境要求

需要 Node.js 18 或以上版本。

检查版本：

```bash
node -v
```

本项目没有第三方 npm 依赖，因此不需要 `npm install` 下载依赖。

## 本地启动

进入项目目录：

```bash
cd battery-inventory-demo
```

启动开发预览：

```bash
npm start
```

打开：

```text
http://localhost:4173
```

如果端口被占用，可以指定其他端口：

```bash
PORT=4180 npm start
```

然后打开：

```text
http://localhost:4180
```

## 打包与预览

打包：

```bash
npm run build
```

打包产物会生成在：

```text
dist/
```

预览打包结果：

```bash
npm run preview
```

打开：

```text
http://localhost:4173
```

## 自测

运行核心逻辑测试：

```bash
npm test
```

测试覆盖：

1. SKU 生成。
2. BOM 替换。
3. 功能互斥。
4. 功能依赖。
5. 库存可用量计算。
6. 库存锁定、释放、扣减。
7. 有效 SKU 样例生成。

## 演示建议

推荐演示路径：

1. 进入“客户自选”。
2. 选择基础产品和附加功能。
3. 尝试选择互斥功能，观察按钮禁用和冲突提示。
4. 调整需求数量，观察可生产数量和缺口物料。
5. 点击“锁定库存”。
6. 进入“锁定扣减”，演示释放或扣减。
7. 进入“IT 维护”，手动调整物料库存。
8. 回到“客户自选”，观察库存结果变化。
9. 如需准备下一轮需求沟通，查看本地文档 `docs/discussion-questions.md`。

## 给 AI Agent 的修改指引

如需让其他 AI Agent 继续修改本项目，请先让它阅读：

```text
PROMPT.md
```

该文件说明了当前 Demo 的边界、允许修改项、谨慎修改项和禁止修改项。

## 需求沟通记录

下次沟通问题记录在：

```text
docs/discussion-questions.md
```

其中包含软件物料、库存锁定、SKU 初始化、BOM、扣减时点、页面范围等待确认问题。
