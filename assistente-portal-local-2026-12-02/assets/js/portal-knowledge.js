const stop = new Set("a o as os de do da dos das e em um uma para por com como que qual quais onde meu meus minha minhas no na nos nas eu voce quero saber sobre funciona explique explica significa encontrar consultar consulto encontro material preciso ajuda".split(" "));
const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const words = (value) => new Set(normalize(value).match(/[a-z0-9]+/g) || []);

export function localAnswer(question, records) {
  const terms = [...words(question)].filter((term) => term.length > 1 && !stop.has(term));
  const ranked = records.map((record) => {
    const title = words(record.title), body = words(`${record.text} ${record.keywords}`);
    return { record, coverage: terms.filter((term) => title.has(term) || body.has(term)).length / Math.max(terms.length, 1), score: terms.reduce((score, term) => score + 8 * Number(title.has(term)) + Number(body.has(term)), 0) };
  }).filter(({ score, coverage }) => score > 0 && coverage >= 0.6).sort((a, b) => b.score - a.score).slice(0, 3).map(({ record }) => record);
  return {
    mode: "local",
    answer: ranked.length ? "Encontrei estes trechos no portal:\n\n" + ranked.map((record) => `${record.title}\n${record.text.length > 1000 ? record.text.slice(0, 1000).replace(/\s+\S*$/, "") + "…" : record.text}`).join("\n\n") : "Não encontrei uma fonte que responda a essa pergunta. Tente informar o nome do indicador, programa ou página que procura.",
    sources: ranked.map(({ title, url }) => ({ title, url })),
  };
}
