import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const worker = readFileSync(new URL("../public/service-worker.js", import.meta.url), "utf8");

const idsInHtml = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
const idsUsedByApp = new Set([...app.matchAll(/getElementById\("([^"]+)"\)/g)].map((match) => match[1]));
const requiredIds = [...idsUsedByApp].filter((id) => !idsInHtml.has(id));

const checks = [
  ["Każdy element sterowany przez aplikację istnieje w HTML", requiredIds.length === 0, requiredIds.join(", ")],
  ["Wyszukiwanie zachowuje ID dokumentu Firestore", app.includes("snapshot.docs.map((item) => ({ ...item.data(), id: item.id })).filter((recipe) =>")],
  ["Edycja toleruje niepełny import składników", app.includes("const sourceIngredients = Array.isArray(details.ingredients) ? details.ingredients : [];")],
  ["Edycja toleruje brak kroków przygotowania", app.includes("const sourceInstructions = Array.isArray(details.instructions) ? details.instructions : [];")],
  ["Recenzent ma tę samą ścieżkę edycji co administrator", app.includes("const isReviewer = () => [\"admin\", \"reviewer\"].includes(state.role);")],
  ["Reguły Firestore pozwalają Kasi redagować przepisy", rules.includes("role in ['admin', 'reviewer']") && rules.includes("allow update: if canReviewRecipes();")],
  ["Przycisk edycji prowadzi do formularza", app.includes("data-family-version") && app.includes("await openFamilyVersionDialog")],
  ["Kolejka otwiera przepis nawet z nierozpoznanym składnikiem", app.includes("if (state.queueRecipeId === recipe.id) {")],
  ["Widoczny jest aktualny numer wersji", app.includes('const APP_VERSION = "2026.12.10.2";')],
  ["PWA wymusza świeży cache", worker.includes('const CACHE_NAME = "przepisy-rodzinne-v32";')]
];

let failed = false;
for (const [name, passed, details = ""] of checks) {
  console.log(`${passed ? "OK" : "BŁĄD"}: ${name}${details ? ` (${details})` : ""}`);
  failed ||= !passed;
}

if (failed) process.exit(1);
