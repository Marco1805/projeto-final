import { obterSupabase } from "../supabase-client.js";
import { SUPABASE_URL } from "../config.js";

export const ESTADOS_RETOMA = {
  novo: "Novo",
  pendente: "Pendente",
  em_analise: "Em análise",
  em_avaliacao: "Em avaliação",
  contactado: "Contactado",
  proposta_enviada: "Proposta enviada",
  concluido: "Concluído",
  aceite: "Aceite",
  recusado: "Recusado",
  arquivado: "Arquivado",
};

export function urlFotografiaRetoma(caminho) {
  const base = SUPABASE_URL.replace(/\/$/, "");
  const codificado = String(caminho).split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/retomas/${codificado}`;
}

export async function listarPedidosRetoma({ estado = "" } = {}) {
  const supabase = await obterSupabase();

  // 1. Tenta carregar com viatura de interesse e fotografias se a relação existir
  try {
    let c = supabase
      .from("pedidos_retoma")
      .select("*, viaturas:viatura_interesse_id(id, marca, modelo, ano), retoma_fotografias(id, caminho)")
      .order("criado_em", { ascending: false })
      .limit(200);
    if (estado) c = c.eq("estado", estado);
    const res = await c;
    if (!res.error && res.data) return res.data;
  } catch {}

  // 2. Consulta padrão com a viatura de interesse (sem relação com retoma_fotografias)
  try {
    let c = supabase
      .from("pedidos_retoma")
      .select("*, viaturas:viatura_interesse_id(id, marca, modelo, ano)")
      .order("criado_em", { ascending: false })
      .limit(200);
    if (estado) c = c.eq("estado", estado);
    const res = await c;
    if (!res.error && res.data) return res.data;
  } catch {}

  // 3. Fallback simples sobre pedidos_retoma
  let consulta = supabase
    .from("pedidos_retoma")
    .select("*")
    .order("criado_em", { ascending: false })
    .limit(200);
  if (estado) consulta = consulta.eq("estado", estado);
  const { data, error } = await consulta;
  if (error) throw error;
  return data ?? [];
}

export async function obterFotografiasRetoma(pedidoRetomaId) {
  const supabase = await obterSupabase();

  // 1. Tenta obter da tabela retoma_fotografias se existir
  try {
    const { data, error } = await supabase
      .from("retoma_fotografias")
      .select("*")
      .or(`pedido_retoma_id.eq.${pedidoRetomaId},pedido_id.eq.${pedidoRetomaId}`)
      .order("criado_em", { ascending: true });
    if (!error && data && data.length > 0) return data;
  } catch {}

  // 2. Fallback: procurar diretamente no storage bucket "retomas"
  try {
    const { data: ficheiros, error: erroStorage } = await supabase.storage
      .from("retomas")
      .list(pedidoRetomaId);
    if (!erroStorage && ficheiros && ficheiros.length > 0) {
      return ficheiros
        .filter((f) => f.name && !f.name.startsWith("."))
        .map((f) => ({ caminho: `${pedidoRetomaId}/${f.name}` }));
    }
  } catch {}

  return [];
}

export async function atualizarEstadoRetoma(id, estado) {
  const supabase = await obterSupabase();
  const { data, error } = await supabase
    .from("pedidos_retoma")
    .update({ estado })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Não foi possível atualizar o pedido.");
}

export async function eliminarPedidoRetoma(id) {
  const supabase = await obterSupabase();

  // 1. Tenta remover fotos do storage
  try {
    const fotos = await obterFotografiasRetoma(id);
    if (fotos && fotos.length > 0) {
      await supabase.storage.from("retomas").remove(fotos.map((f) => f.caminho));
    }
  } catch {}

  // 2. Tenta remover registos da tabela retoma_fotografias se existir
  try {
    await supabase.from("retoma_fotografias").delete().or(`pedido_retoma_id.eq.${id},pedido_id.eq.${id}`);
  } catch {}

  const { data, error } = await supabase
    .from("pedidos_retoma")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Não foi possível eliminar o pedido.");
}

export async function contarPedidosRetoma(estado) {
  const supabase = await obterSupabase();
  let consulta = supabase
    .from("pedidos_retoma")
    .select("id", { count: "exact", head: true });
  if (estado === "novo" || estado === "pendente") {
    consulta = consulta.or("estado.eq.novo,estado.eq.pendente");
  } else if (estado) {
    consulta = consulta.eq("estado", estado);
  }
  const { count, error } = await consulta;
  if (error) throw error;
  return count ?? 0;
}
