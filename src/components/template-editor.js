import { getAppState, setAppState, DEFAULT_TEMPLATE } from "../db/app-state.js";
import { renderTemplate } from "../lib/template-engine.js";

const SAMPLE_DATA = {
  date: "2026-03-18",
  records: [
    {
      duration: "2.5",
      project: "Togglequack",
      description: "Implement timer feature",
      label: "dev",
    },
    {
      duration: "1.0",
      project: "Togglequack",
      description: "Fix export bug",
      label: "bugfix",
    },
    {
      duration: "0.5",
      project: "Internal",
      description: "Team standup",
      label: "",
    },
  ],
};

export async function renderTemplateEditor(container) {
  const state = await getAppState();

  container.innerHTML = `
    <div class="template-editor">
      <h3 class="template-editor__title">Export Template</h3>
      <div class="template-editor__layout">
        <div class="template-editor__edit">
          <label class="template-editor__label">Template</label>
          <textarea class="template-editor__textarea" data-template rows="8">${escapeHtml(state.exportTemplate)}</textarea>
          <button class="btn btn--small btn--ghost" data-reset-template>Reset to default</button>
        </div>
        <div class="template-editor__preview-wrap">
          <label class="template-editor__label">Preview</label>
          <pre class="template-editor__preview" data-preview></pre>
        </div>
      </div>
    </div>
  `;

  const textarea = container.querySelector("[data-template]");
  const preview = container.querySelector("[data-preview]");

  const updatePreview = () => {
    preview.textContent = renderTemplate(textarea.value, SAMPLE_DATA).trim();
  };
  updatePreview();

  textarea.addEventListener("input", async () => {
    await setAppState({ exportTemplate: textarea.value });
    updatePreview();
  });

  container
    .querySelector("[data-reset-template]")
    .addEventListener("click", async () => {
      textarea.value = DEFAULT_TEMPLATE;
      await setAppState({ exportTemplate: DEFAULT_TEMPLATE });
      updatePreview();
    });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
