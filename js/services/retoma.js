import { obterSupabase } from "../supabase-client.js";

const BUCKET = "retomas";
export const TIPOS_IMAGEM = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const TAMANHO_MAXIMO_IMAGEM = 5 * 1024 * 1024; // 5 MB
export const MAX_FOTOGRAFIAS = 5;

/** Valida uma fotografia individual para retoma. Devolve mensagem de erro ou null se válida. */
export function validarImagemRetoma(ficheiro) {
  if (!ficheiro || !Object.hasOwn(TIPOS_IMAGEM, ficheiro.type)) {
    return "Só são aceites imagens JPEG, PNG ou WebP.";
  }
  if (ficheiro.size > TAMANHO_MAXIMO_IMAGEM) {
    return "A imagem tem mais de 5 MB.";
  }
  return null;
}

/**
 * Envia as fotografias e cria o pedido de retoma como visitante.
 * Os visitantes não podem ler nem alterar a tabela, por isso o ID é gerado aqui, as fotografias
 * seguem primeiro para o Storage e os caminhos entram no pedido já na criação.
 */
export async function criarPedidoRetoma(dados, ficheiros = [], aoProgresso = () => {}) {
  const id = crypto.randomUUID();
  const supabase = await obterSupabase();

  const caminhos = [];
  for (let i = 0; i < ficheiros.length; i++) {
    aoProgresso(i + 1, ficheiros.length);
    caminhos.push(await enviarFotografiaRetoma(id, ficheiros[i]));
  }

  const registo = {
    id,
    nome: dados.nome,
    email: dados.email,
    telefone: dados.telefone,
    marca: dados.marca_viatura,
    modelo: dados.modelo_viatura,
    ano: dados.ano_viatura,
    quilometragem: dados.quilometragem_viatura,
    combustivel: dados.combustivel_viatura,
    observacoes: dados.descricao ?? null,
    viatura_interesse_id: dados.viatura_interesse_id || null,
    fotografias: caminhos,
    consentimento_privacidade: true,
    estado: "novo",
  };

  const { error } = await supabase.from("pedidos_retoma").insert(registo);
  if (error) {
    if (caminhos.length) await supabase.storage.from(BUCKET).remove(caminhos).catch(() => {});
    console.error("Erro ao criar pedido de retoma:", error);
    throw error;
  }
  return id;
}

/** Envia uma fotografia para o bucket 'retomas' com o caminho <pedidoId>/<uuid>.<ext>. */
export async function enviarFotografiaRetoma(pedidoId, ficheiro) {
  const erro = validarImagemRetoma(ficheiro);
  if (erro) throw new Error(`${ficheiro.name}: ${erro}`);
  const caminho = `${pedidoId}/${crypto.randomUUID()}.${TIPOS_IMAGEM[ficheiro.type]}`;
  const supabase = await obterSupabase();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, ficheiro, { contentType: ficheiro.type, cacheControl: "31536000", upsert: false });
  if (error) throw error;
  return caminho;
}
