export function renderTemplate(template, data) {
  const recordsMatch = template.match(/{{#records}}([\s\S]*?){{\/records}}/);
  if (!recordsMatch) {
    return interpolate(template, data);
  }

  const before = template.slice(0, recordsMatch.index);
  const after = template.slice(recordsMatch.index + recordsMatch[0].length);
  const rowTemplate = recordsMatch[1].trim();

  const rows = (data.records || [])
    .map((record) => interpolate(rowTemplate, record))
    .join("\n");

  return interpolate(before, data) + rows + interpolate(after, data);
}

function interpolate(str, vars) {
  str = str.replace(/{{#(\w+)}}([\s\S]*?){{\/\1}}/g, (_, key, block) =>
    vars[key] ? block : "",
  );
  str = str.replace(/{{\^(\w+)}}([\s\S]*?){{\/\1}}/g, (_, key, block) =>
    vars[key] ? "" : block,
  );
  return str.replace(/{{(\w+)}}/g, (_, key) => {
    const val = vars[key];
    return val != null ? val : "";
  });
}
