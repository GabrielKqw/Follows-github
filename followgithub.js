const token = "TOKEN HERE";
const SEARCH_QUERIES = [
  "location:Brazil followers:>5 repos:>1",
  "location:Brasil followers:>5 repos:>1",
  "\"Sao Paulo\" followers:>5 repos:>1",
  "\"Rio de Janeiro\" followers:>5 repos:>1",
  "\"Minas Gerais\" followers:>5 repos:>1"
];

const MAX_TO_FOLLOW = 100;
const DELAY_MS = 0;
const BATCH_SIZE = 10;
const BATCH_DELAY = 60000;

function log(level, message, extra = null) {
  const now = new Date().toLocaleString("pt-BR");
  console.log(`[${now}] [${level}] ${message}`, extra || "");
}

async function githubFetch(url, options = {}) {
  log("DEBUG", `Requisição → ${options.method || "GET"} ${url}`);

  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "follow-br-users",
      ...(options.headers || {})
    }
  });

  log("DEBUG", `Resposta ← ${res.status} ${url}`);

  if (res.status === 403) {
    log("ERROR", "Possível rate limit atingido.");
  }

  return res;
}

async function searchUsers(query, page = 1) {
  log("INFO", `Buscando usuários com query: ${query}`);

  const encoded = encodeURIComponent(query);
  const url = `https://api.github.com/search/users?q=${encoded}&sort=joined&order=desc&per_page=20&page=${page}`;

  const res = await githubFetch(url);
  const data = await res.json();

  if (!res.ok) {
    log("ERROR", "Erro ao buscar usuários", data);
    throw new Error(`Erro: ${res.status}`);
  }

  log("INFO", `Encontrados ${data.items.length} usuários`);

  return data.items.map((u) => u.login);
}

async function getUserProfile(username) {
  log("DEBUG", `Buscando perfil: ${username}`);

  const url = `https://api.github.com/users/${username}`;
  const res = await githubFetch(url);
  const data = await res.json();

  if (!res.ok) {
    log("ERROR", `Erro ao buscar perfil de ${username}`, data);
  }

  return data;
}

function isBrazilianLocation(location) {
  if (!location) return false;

  const normalized = location
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const patterns = [
    "brazil", "brasil", "sao paulo", "rio de janeiro",
    "minas gerais", "parana", "bahia", "pernambuco",
    "ceara", "goias", "br"
  ];

  const result = patterns.some((item) => normalized.includes(item));

  log("DEBUG", `Localização analisada: "${location}" → ${result ? "BR" : "IGNORADO"}`);

  return result;
}

async function followUser(username) {
  log("INFO", `Tentando seguir: ${username}`);

  const url = `https://api.github.com/user/following/${username}`;
  const res = await githubFetch(url, {
    method: "PUT",
    headers: { "Content-Length": "0" }
  });

  if (res.status === 204) {
    log("SUCCESS", `Seguindo com sucesso: ${username}`);
    return true;
  }

  log("ERROR", `Falha ao seguir ${username} (status ${res.status})`);
  return false;
}

async function sleep(ms) {
  log("DEBUG", `Aguardando ${ms / 1000}s...`);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  try {
    log("INFO", "Iniciando script...");

    if (typeof token === "undefined") {
      throw new Error("Variável token não definida");
    }

    const candidatesSet = new Set();

    for (const query of SEARCH_QUERIES) {
      log("INFO", `Executando busca: ${query}`);

      const users = await searchUsers(query, 1);

      users.forEach((u) => candidatesSet.add(u));

      log("INFO", `Total acumulado: ${candidatesSet.size} usuários`);

      await sleep(3000);
    }

    const candidates = Array.from(candidatesSet);
    log("INFO", `Total de candidatos únicos: ${candidates.length}`);

    let followed = 0;

    for (const username of candidates) {
      if (followed >= MAX_TO_FOLLOW) {
        log("INFO", "Limite de follows atingido.");
        break;
      }

      if (followed > 0 && followed % BATCH_SIZE === 0) {
        log("WARNING", `Pausa de segurança após ${followed} follows (${BATCH_DELAY / 1000}s)`);
        await sleep(BATCH_DELAY);
      }

      log("INFO", `Processando usuário: ${username}`);

      const profile = await getUserProfile(username);

      if (!profile || profile.type !== "User") {
        log("DEBUG", `Ignorado (não é usuário válido): ${username}`);
        continue;
      }

      if (!isBrazilianLocation(profile.location)) {
        log("DEBUG", `Ignorado (não BR): ${username}`);
        continue;
      }

      const ok = await followUser(username);

      if (ok) {
        followed++;
        log("INFO", `Progresso: ${followed}/${MAX_TO_FOLLOW}`);
        await sleep(DELAY_MS);
      }
    }

    log("SUCCESS", "Processo concluído com sucesso.");
  } catch (error) {
    log("FATAL", `Erro crítico: ${error.message}`);
  }
})();
