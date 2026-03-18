export function renderTemplate(template, data) {
  const recordsMatch = template.match(/{{#records}}([\s\S]*?){{\/records}}/);
  if (!recordsMatch) {
    return interpolate(template, data);
  }

  const before = template.slice(0, recordsMatch.index);
  const after = template.slice(recordsMatch.index + recordsMatch[0].length);
  const rowTemplate = recordsMatch[1];

  const rows = (data.records || [])
    .map((record) => interpolate(rowTemplate, record))
    .join("");

  return interpolate(before, data) + rows + interpolate(after, data);
}

function interpolate(str, vars) {
  return str.replace(/{{(\w+)}}/g, (_, key) => {
    const val = vars[key];
    return val != null ? val : "";
  });
}
