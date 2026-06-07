import { compatibilityRules, featureGroups, productTemplates } from './data.js';

export function getProduct(productId) {
  return productTemplates.find((product) => product.id === productId) ?? productTemplates[0];
}

export function getAllOptions() {
  return featureGroups.flatMap((group) =>
    group.options.map((option) => ({ ...option, groupId: group.id, groupName: group.name }))
  );
}

export function getOption(optionId) {
  return getAllOptions().find((option) => option.id === optionId);
}

export function getSelectedOptionObjects(optionIds) {
  return optionIds.map(getOption).filter(Boolean);
}

export function normalizeSelection(productId, optionIds) {
  const selected = new Set(optionIds);

  for (const group of featureGroups) {
    const groupSelected = group.options.filter((option) => selected.has(option.id));

    if (group.selection === 'single' && groupSelected.length > 1) {
      for (const option of groupSelected.slice(1)) {
        selected.delete(option.id);
      }
    }

    if (group.required && groupSelected.length === 0) {
      selected.add(group.options[0].id);
    }
  }

  const result = [...selected];
  const validation = validateSelection(productId, result);

  for (const issue of validation.issues) {
    if (issue.type === 'requires') {
      const required = issue.requiredOptionId;
      if (required) {
        const requiredGroup = featureGroups.find((group) =>
          group.options.some((option) => option.id === required)
        );
        if (requiredGroup?.selection === 'single') {
          for (const option of requiredGroup.options) {
            const index = result.indexOf(option.id);
            if (index >= 0) {
              result.splice(index, 1);
            }
          }
        }
        result.push(required);
      }
    }
  }

  return [...new Set(result)];
}

export function validateSelection(productId, optionIds) {
  const selected = new Set(optionIds);
  const issues = [];

  for (const group of featureGroups) {
    const count = group.options.filter((option) => selected.has(option.id)).length;
    if (group.required && count === 0) {
      issues.push({
        type: 'required',
        groupId: group.id,
        message: `${group.name}必须选择一项。`
      });
    }
    if (group.selection === 'single' && count > 1) {
      issues.push({
        type: 'single',
        groupId: group.id,
        message: `${group.name}只能选择一项。`
      });
    }
  }

  for (const rule of compatibilityRules) {
    if (rule.type === 'conflict' && selected.has(rule.a) && selected.has(rule.b)) {
      issues.push({
        type: 'conflict',
        optionIds: [rule.a, rule.b],
        message: rule.message
      });
    }
    if (rule.type === 'requires' && selected.has(rule.a) && !selected.has(rule.b)) {
      issues.push({
        type: 'requires',
        optionIds: [rule.a, rule.b],
        requiredOptionId: rule.b,
        message: rule.message
      });
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    productId
  };
}

export function getOptionAvailability(optionId, selectedOptionIds) {
  const selected = new Set(selectedOptionIds);
  const messages = [];

  for (const rule of compatibilityRules) {
    if (rule.type === 'conflict') {
      const other = rule.a === optionId ? rule.b : rule.b === optionId ? rule.a : null;
      if (other && selected.has(other)) {
        messages.push(rule.message);
      }
    }
  }

  return {
    disabled: messages.length > 0,
    messages
  };
}

export function buildSku(productId, optionIds) {
  const product = getProduct(productId);
  const options = getSelectedOptionObjects(optionIds);
  const groupedOptions = [];

  for (const group of featureGroups) {
    for (const option of options) {
      if (group.options.some((item) => item.id === option.id)) {
        groupedOptions.push(option);
      }
    }
  }

  const optionCodes = groupedOptions.map((option) => option.code);
  const id = [product.code, ...optionCodes].join('-');
  const name = `${product.name} / ${groupedOptions.map((option) => option.name).join(' / ')}`;

  return {
    id,
    name,
    product,
    options: groupedOptions
  };
}

export function buildBom(productId, optionIds) {
  const product = getProduct(productId);
  const options = getSelectedOptionObjects(optionIds);
  const removeBaseMaterials = new Set(options.flatMap((option) => option.removeBaseMaterials ?? []));
  const lines = [];

  for (const line of product.baseMaterials) {
    if (!removeBaseMaterials.has(line.materialId)) {
      lines.push({ ...line, source: '产品基础物料' });
    }
  }

  for (const option of options) {
    for (const line of option.materials ?? []) {
      lines.push({ ...line, source: option.name });
    }
  }

  const merged = new Map();
  for (const line of lines) {
    const current = merged.get(line.materialId) ?? {
      materialId: line.materialId,
      qty: 0,
      sources: []
    };
    current.qty += line.qty;
    current.sources.push(line.source);
    merged.set(line.materialId, current);
  }

  return [...merged.values()].sort((a, b) => a.materialId.localeCompare(b.materialId));
}

export function calculateAvailability(materials, productId, optionIds, requestedQty = 1) {
  const bom = buildBom(productId, optionIds);
  const materialById = new Map(materials.map((material) => [material.id, material]));
  const lines = bom.map((line) => {
    const material = materialById.get(line.materialId);
    const trackStock = material?.trackStock ?? true;
    const available = trackStock ? Math.max(0, Number(material.stock) - Number(material.reserved)) : Infinity;
    const canBuild = trackStock ? Math.floor(available / line.qty) : Infinity;
    const required = line.qty * requestedQty;
    const shortage = trackStock ? Math.max(0, required - available) : 0;

    return {
      ...line,
      material,
      available,
      canBuild,
      required,
      shortage,
      enough: shortage === 0
    };
  });

  const finiteBuildCounts = lines
    .filter((line) => line.material?.trackStock)
    .map((line) => line.canBuild);
  const canBuild = finiteBuildCounts.length > 0 ? Math.min(...finiteBuildCounts) : Infinity;
  const shortages = lines.filter((line) => line.shortage > 0);

  return {
    bom,
    lines,
    canBuild,
    requestedQty,
    enoughForRequest: shortages.length === 0,
    shortages
  };
}

export function reserveMaterials(materials, productId, optionIds, qty) {
  const availability = calculateAvailability(materials, productId, optionIds, qty);
  if (!availability.enoughForRequest) {
    return {
      ok: false,
      materials,
      availability
    };
  }

  const requirements = new Map(
    availability.lines
      .filter((line) => line.material?.trackStock)
      .map((line) => [line.materialId, line.required])
  );

  return {
    ok: true,
    materials: materials.map((material) => ({
      ...material,
      reserved: material.reserved + (requirements.get(material.id) ?? 0)
    })),
    availability
  };
}

export function releaseMaterials(materials, productId, optionIds, qty) {
  const bom = buildBom(productId, optionIds);
  const requirements = new Map(bom.map((line) => [line.materialId, line.qty * qty]));

  return materials.map((material) => ({
    ...material,
    reserved: Math.max(0, material.reserved - (requirements.get(material.id) ?? 0))
  }));
}

export function consumeMaterials(materials, productId, optionIds, qty) {
  const bom = buildBom(productId, optionIds);
  const requirements = new Map(bom.map((line) => [line.materialId, line.qty * qty]));

  return materials.map((material) => {
    const used = requirements.get(material.id) ?? 0;
    if (!material.trackStock || used === 0) {
      return material;
    }
    return {
      ...material,
      stock: Math.max(0, material.stock - used),
      reserved: Math.max(0, material.reserved - used)
    };
  });
}

export function createReservationId(existingReservations) {
  const next = existingReservations.length + 1001;
  return `RSV-${next}`;
}

export function createMovementId(existingMovements) {
  const next = existingMovements.length + 1001;
  return `MOV-${next}`;
}

export function nowLabel(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return [
    date.getFullYear(),
    '-',
    pad(date.getMonth() + 1),
    '-',
    pad(date.getDate()),
    ' ',
    pad(date.getHours()),
    ':',
    pad(date.getMinutes())
  ].join('');
}

export function generateValidSkuSamples(limit = 40) {
  const samples = [];
  const singleGroups = featureGroups.filter((group) => group.selection === 'single');
  const multiGroup = featureGroups.find((group) => group.id === 'software');
  const softwareCombos = [
    [],
    ['remote-monitoring'],
    ['diagnostics-pro'],
    ['remote-monitoring', 'diagnostics-pro']
  ].filter((combo) => !multiGroup || combo.every((id) => multiGroup.options.some((option) => option.id === id)));

  for (const product of productTemplates) {
    for (const communication of singleGroups[0].options) {
      for (const protection of singleGroups[1].options) {
        for (const power of singleGroups[2].options) {
          for (const software of softwareCombos) {
            const optionIds = [communication.id, protection.id, power.id, ...software];
            const validation = validateSelection(product.id, optionIds);
            if (validation.ok) {
              samples.push({
                sku: buildSku(product.id, optionIds),
                productId: product.id,
                optionIds,
                bom: buildBom(product.id, optionIds)
              });
            }
            if (samples.length >= limit) {
              return samples;
            }
          }
        }
      }
    }
  }

  return samples;
}
