import { obterSupabase } from "../supabase-client.js";

export const ESTADOS_RETOMA = {
  novo: "Novo",
  em_avaliacao: "Em avaliação",
  contactado: "Contactado",
  concluido: "Concluído",
  arquivado: "Arquivado",
};

const BUCKET = "retomas";

export async function listarPedidosRetoma({ estado = "" } = {}) {
  const supabase = await obterSupabase();
  let consulta = supabase
    .from("pedidos_retoma")
    .select("*, viaturas:viatura_interesse_id(id, marca, modelo, ano)")
    .order("criado_em", { ascending: false })
    .limit(200);
  if (estado) consulta = consulta.eq("estado", estado);
  const { data, error } = await consulta;
  if (error) throw error;
  return data ?? [];
}

/** O bucket é privado: gera endereços temporários (1 hora) para o administrador ver as imagens. */
export async function obterFotografiasRetoma(caminhos) {
  if (!caminhos?.length) return [];
  const supabase = await obterSupabase();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(caminhos, 3600);
  if (error) throw error;
  return (data ?? []).filter((f) => f.signedUrl).map((f) => ({ caminho: f.path, url: f.signedUrl }));
}

export async function atualizarEstadoRetoma(id, estado) {
  const supabase = await obterSupabase();
  const { data, error } = await supabase.from("pedidos_retoma").update({ estado }).eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Não foi possível atualizar o pedido.");
}

export async function eliminarPedidoRetoma(id) {
  const supabase = await obterSupabase();
  try {
    const { data: ficheiros } = await supabase.storage.from(BUCKET).list(id, { limit: 100 });
    if (ficheiros?.length) await supabase.storage.from(BUCKET).remove(ficheiros.map((f) => `${id}/${f.name}`));
  } catch {
    // a limpeza de ficheiros é feita na melhor das hipóteses
  }
  const { data, error } = await supabase.from("pedidos_retoma").delete().eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Não foi possível eliminar o pedido.");
}
