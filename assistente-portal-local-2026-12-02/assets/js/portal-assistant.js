import { url, el } from "./portal-assistant-utils.js";
import { localAnswer } from "./portal-knowledge.js";

export function initPortalAssistant() {
  if (document.getElementById("portalAssistant")) return;
  const stylesheet = el("link"); stylesheet.rel = "stylesheet"; stylesheet.href = url("assets/css/portal-assistant.css"); document.head.append(stylesheet);
  const launcher = el("button", "portal-assistant-launcher");
  launcher.type = "button";
  launcher.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 3V6a2 2 0 0 1 2-2Z"/><path d="M7 10h2m2 0h2m2 0h2"/></svg><span>Assistente do Portal</span>';
  launcher.setAttribute("aria-haspopup", "dialog"); launcher.setAttribute("aria-controls", "portalAssistant"); launcher.setAttribute("aria-expanded", "false");
  const dialog = el("dialog", "portal-assistant"); dialog.id = "portalAssistant";
  dialog.setAttribute("aria-labelledby", "portalAssistantTitle");
  dialog.innerHTML = `
    <header class="portal-assistant-heading"><div><span>Como podemos ajudar?</span><h2 id="portalAssistantTitle">Assistente do Portal</h2></div><button type="button" class="portal-assistant-close" aria-label="Fechar assistente">×</button></header>
    <div class="portal-assistant-tools"><span>Metodologia, RAR e navegação</span><button type="button" data-chat-clear>Limpar conversa</button></div>
    <div class="portal-assistant-messages" role="log" aria-label="Conversa com o assistente" aria-live="polite" aria-relevant="additions"></div>
    <div class="portal-assistant-suggestions" aria-label="Sugestões de perguntas"></div>
    <form class="portal-assistant-form"><label for="portalAssistantQuestion">Sua pergunta</label><div><textarea id="portalAssistantQuestion" rows="2" maxlength="1000" required placeholder="Ex.: Como funciona o Custo de Servir?"></textarea><button type="submit" aria-label="Enviar pergunta">Enviar</button></div></form>
    <p class="portal-assistant-status" role="status" aria-live="polite"></p>`;
  document.body.append(launcher, dialog);
  const messages = dialog.querySelector('[role="log"]'), form = dialog.querySelector("form"), input = dialog.querySelector("textarea"), send = form.querySelector("button"), status = dialog.querySelector('[role="status"]'), suggestions = dialog.querySelector(".portal-assistant-suggestions");
  let active = false, knowledge = null, generation = 0;

  function append(role, text, result) {
    const bubble = el("article", `portal-assistant-message portal-assistant-message--${role}`);
    bubble.append(el("strong", "portal-assistant-author", role === "user" ? "Você" : "Assistente do Portal"), el("p", "", text));
    if (result?.sources?.length) {
      const list = el("ul", "portal-assistant-sources");
      bubble.append(el("span", "portal-assistant-source-label", "Fontes para consultar"));
      result.sources.forEach((source) => {
        // Só permitir rotas locais do catálogo, nunca links gerados pelo modelo.
        if (!/^(?:pages\/[a-z0-9-]+\.html|index\.html)(?:[?#][^\s]*)?$/.test(source.url)) return;
        const item = el("li"), link = el("a", "", source.title); link.href = url(source.url); item.append(link); list.append(item);
      });
      bubble.append(list);
    }
    if (result) bubble.append(el("small", "portal-assistant-mode", "Consulta local · trechos do portal, sem geração por IA."));
    messages.append(bubble);
    if (role === "user") {
      messages.scrollTop = messages.scrollHeight;
    } else if (dialog.open) {
      messages.scrollTop += bubble.getBoundingClientRect().top - messages.getBoundingClientRect().top - 16;
    }
  }

  function welcome() { append("assistant", "Olá! Posso encontrar páginas e trechos dos conteúdos de Metodologia, RAR e Acelera GA. O que você procura?"); }
  function busy(value) { send.disabled = value; suggestions.querySelectorAll("button").forEach((button) => button.disabled = value); form.setAttribute("aria-busy", String(value)); }
  async function local(question) {
    if (!knowledge) knowledge = fetch(url("data/portal-knowledge.json")).then((response) => { if (!response.ok) throw new Error(); return response.json(); }).catch((error) => { knowledge = null; throw error; });
    return localAnswer(question, await knowledge);
  }

  async function submit(question) {
    if (active) return;
    const current = ++generation; active = true;
    append("user", question); input.value = ""; busy(true); status.textContent = "Consultando os conteúdos do portal…";
    try {
      const result = await local(question);
      if (current !== generation) return;
      append("assistant", result.answer, result);
      status.textContent = "";
    } catch {
      if (current === generation) {
        append("assistant", "Não consegui carregar os conteúdos agora. Tente novamente em instantes ou use a busca do portal.");
        status.textContent = "Consulta indisponível.";
      }
    } finally {
      if (current === generation) { active = false; busy(false); if (dialog.open) input.focus(); }
    }
  }

  ["Como funciona o Custo de Servir?", "Onde consulto meus resultados?", "O que é o Acelera GA?"].forEach((question) => {
    const button = el("button", "", question); button.type = "button"; button.addEventListener("click", () => submit(question)); suggestions.append(button);
  });
  launcher.addEventListener("click", () => { dialog.showModal(); launcher.setAttribute("aria-expanded", "true"); input.focus({ preventScroll: true }); });
  dialog.querySelector(".portal-assistant-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { launcher.setAttribute("aria-expanded", "false"); launcher.focus(); });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  dialog.querySelector("[data-chat-clear]").addEventListener("click", () => { generation++; active = false; busy(false); messages.replaceChildren(); status.textContent = ""; welcome(); input.value = ""; input.focus(); });
  form.addEventListener("submit", (event) => { event.preventDefault(); const question = input.value.trim(); if (question.length < 2) { status.textContent = "Escreva uma pergunta com pelo menos dois caracteres."; input.focus(); return; } submit(question); });
  input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); } });
  welcome();
}
