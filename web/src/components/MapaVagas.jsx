import { useState } from "react";
import { useConexao } from "../conexao";
import { useToast } from "../context/ToastContext";
import { liberarVagaAdmin } from "../services/estacionamentos";
import { iconeAoLadoDoRotulo, obterTipoVaga } from "../utils/mapaVagas";
import { descreverVeiculo } from "../utils/veiculo";
import { formatarHora } from "../utils/format";
import RolagemLateral from "./RolagemLateral";
import "./MapaVagas.css";

function situacaoDaVaga(vaga) {
  if (vaga.ocupada) return "ocupada";
  if (vaga.reservada) return "reservada";
  return "livre";
}

function Vaga({ vaga, selecionada, onSelecionar }) {
  const classificacao = obterTipoVaga(vaga.tipo, vaga.numero);
  const especial = classificacao.tipo === "comum" ? null : classificacao;
  const icone = especial ? iconeAoLadoDoRotulo(especial) : "";
  const situacao = situacaoDaVaga(vaga);
  const carro = descreverVeiculo(vaga);
  const descricao =
    situacao === "ocupada"
      ? `Vaga ${vaga.numero} ocupada${vaga.placa ? ` pela placa ${vaga.placa}` : ""}${carro ? `, ${carro}` : ""}`
      : situacao === "reservada"
        ? `Vaga ${vaga.numero} reservada pelo app até ${formatarHora(vaga.reservadaAte)}`
        : `Vaga ${vaga.numero} livre`;

  return (
    <button
      type="button"
      className={`mapa-vaga ${situacao} ${especial ? `especial ${especial.tipo}` : ""} ${
        selecionada ? "selecionada" : ""
      }`}
      onClick={() => onSelecionar(vaga)}
      aria-label={`${descricao}${especial ? `, destinada a ${especial.rotulo}` : ""}`}
      aria-pressed={selecionada}
    >
      <span className="mapa-vaga-topo">
        <strong>{String(vaga.numero).padStart(2, "0")}</strong>
        {especial && (
          <span className="mapa-vaga-tipo" title={`Vaga para ${especial.rotulo}`}>
            {icone && <span aria-hidden="true">{icone}</span>}
            {especial.rotulo}
          </span>
        )}
      </span>
      <span className="mapa-vaga-corpo" aria-hidden="true">
        {situacao === "ocupada" ? (
          <span className="mapa-carro">CARRO</span>
        ) : situacao === "reservada" ? (
          <span className="mapa-reservada">Reserva</span>
        ) : (
          <span className="mapa-livre">Livre</span>
        )}
      </span>
      {/* Só o que o estado não diz: a placa, ou até quando vale a reserva. */}
      <span className="mapa-vaga-rodape" aria-hidden="true">
        {situacao === "ocupada"
          ? vaga.placa || "OCUPADA"
          : situacao === "reservada"
            ? `até ${formatarHora(vaga.reservadaAte)}`
            : ""}
      </span>
    </button>
  );
}

// Mapa do operador. A ocupação é registrada pelo totem na entrada e na saída
// da placa, e a reserva, pelo app do motorista. A única ação à mão é tirar da
// vaga um carro que saiu sem passar pelo totem: num lote só, a estadia termina
// sem cobrança e a vaga fica livre (o mesmo caminho da administração).
export default function MapaVagas({ vagas, nomeEstacionamento, estId }) {
  const [vagaSelecionada, setVagaSelecionada] = useState(null);
  const semInternet = useConexao() === "sem";
  const toast = useToast();
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);
  const [liberando, setLiberando] = useState(false);
  const [erroSaida, setErroSaida] = useState("");

  const vagaAtual = vagaSelecionada
    ? vagas.find((vaga) => vaga.id === vagaSelecionada) || null
    : null;
  const tipoAtual = vagaAtual ? obterTipoVaga(vagaAtual.tipo, vagaAtual.numero) : null;
  const situacaoAtual = vagaAtual ? situacaoDaVaga(vagaAtual) : null;
  const metade = Math.ceil(vagas.length / 2);
  const fileiraSuperior = vagas.slice(0, metade);
  const fileiraInferior = vagas.slice(metade);

  function selecionarVaga(vaga) {
    setVagaSelecionada((atual) => (atual === vaga.id ? null : vaga.id));
    setConfirmandoSaida(false);
    setErroSaida("");
  }

  async function liberarVaga() {
    if (!vagaAtual?.placa || !estId) return;
    setLiberando(true);
    setErroSaida("");
    try {
      const { placa } = await liberarVagaAdmin({ estId, numero: vagaAtual.numero });
      setConfirmandoSaida(false);
      toast.sucesso(
        `Vaga ${String(vagaAtual.numero).padStart(2, "0")} liberada. A saída de ${placa} ficou nas movimentações, sem cobrança.`
      );
    } catch (err) {
      setErroSaida(err.message || "Não foi possível liberar a vaga.");
    } finally {
      setLiberando(false);
    }
  }

  return (
    <div className="card mapa-vagas-card">
      <div className="card-head-row mapa-vagas-cabecalho">
        <div>
          <h2>Mapa de vagas</h2>
          <p>{nomeEstacionamento || "Estacionamento"} · atualizado pelo totem a cada entrada e saída</p>
        </div>
        {semInternet ? (
          <span className="live-dot sem-internet" title="Sem internet neste aparelho">
            <span className="status-dot offline" />SEM INTERNET
          </span>
        ) : (
          <span className="live-dot" title="Atualiza em tempo real">
            <span className="status-dot online pulsa" />AO VIVO
          </span>
        )}
      </div>

      <div className="mapa-legenda" aria-label="Legenda do mapa">
        <span><i className="legenda-cor livre" />Livre</span>
        <span><i className="legenda-cor ocupada" />Ocupada</span>
        <span><i className="legenda-cor reservada" />Reservada no app</span>
        <span><i className="legenda-cor pcd" />PCD</span>
        <span><i className="legenda-cor idoso" />60+</span>
        <span><i className="legenda-cor gestante" />Gestante</span>
      </div>

      <RolagemLateral
        className="mapa-vagas-scroll"
        aviso="Role para o lado para ver todas as vagas."
      >
        <div
          className="mapa-patio"
          role="region"
          aria-label="Mapa visual das vagas do estacionamento"
          style={{
            "--vagas-na-fileira": Math.max(metade, 1),
            "--colunas-mapa": Math.min(Math.max(metade, 1), 10),
          }}
        >
          <div className="mapa-fileira superior">
            {fileiraSuperior.map((vaga) => (
              <Vaga key={vaga.id} vaga={vaga} selecionada={vaga.id === vagaSelecionada} onSelecionar={selecionarVaga} />
            ))}
          </div>

          <div className="mapa-corredor" aria-hidden="true">
            <span className="mapa-portao entrada">ENTRADA</span>
            <span className="mapa-setas">→ &nbsp; circulação &nbsp; →</span>
            <span className="mapa-portao saida">SAÍDA</span>
          </div>

          <div className="mapa-fileira inferior">
            {fileiraInferior.map((vaga) => (
              <Vaga key={vaga.id} vaga={vaga} selecionada={vaga.id === vagaSelecionada} onSelecionar={selecionarVaga} />
            ))}
          </div>
        </div>
      </RolagemLateral>

      {vagaAtual && (
        <div className="mapa-vaga-editor" role="status" aria-live="polite">
          <div className="mapa-editor-resumo">
            <span className="stat-label">Vaga selecionada</span>
            <strong>Vaga {String(vagaAtual.numero).padStart(2, "0")}</strong>
            <span
              className={`status-pill ${
                { ocupada: "danger", reservada: "warning", livre: "success" }[situacaoAtual]
              }`}
            >
              {{ ocupada: "Ocupada", reservada: "Reservada", livre: "Livre" }[situacaoAtual]}
            </span>
          </div>
          <p className="mapa-editor-nota">
            {situacaoAtual === "ocupada"
              ? `Placa ${vagaAtual.placa || "não informada"}${
                  descreverVeiculo(vagaAtual) ? ` · ${descreverVeiculo(vagaAtual)}` : ""
                }.`
              : situacaoAtual === "reservada"
                ? `Reservada pelo app até ${formatarHora(vagaAtual.reservadaAte)}: o totem guarda a vaga para a placa de quem reservou.`
                : "Sem veículo registrado."}
            {tipoAtual && tipoAtual.tipo !== "comum" && ` Vaga para ${tipoAtual.rotulo}.`}
          </p>
          <p className="muted-note mapa-editor-nota">
            A ocupação é registrada pelo totem na entrada e na saída da placa.
          </p>
          {estId && situacaoAtual === "ocupada" && vagaAtual.placa && (
            <div className="mapa-editor-saida">
              {confirmandoSaida ? (
                <div
                  className="mapa-saida-confirmar"
                  role="alertdialog"
                  aria-labelledby="mapa-saida-titulo"
                  aria-describedby="mapa-saida-texto"
                >
                  <strong id="mapa-saida-titulo">
                    Tirar {vagaAtual.placa} da vaga {String(vagaAtual.numero).padStart(2, "0")}?
                  </strong>
                  <p id="mapa-saida-texto">
                    A estadia termina agora, sem cobrança, e a saída fica nas
                    movimentações. Use quando o carro já saiu sem passar pelo totem.
                  </p>
                  {erroSaida && <p className="error-text" role="alert">{erroSaida}</p>}
                  <div className="mapa-saida-acoes">
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => {
                        setConfirmandoSaida(false);
                        setErroSaida("");
                      }}
                      disabled={liberando}
                    >
                      Cancelar
                    </button>
                    <button
                      className="btn btn-danger-solido btn-sm"
                      type="button"
                      onClick={liberarVaga}
                      disabled={liberando || semInternet}
                      autoFocus
                    >
                      {liberando ? "Liberando…" : "Liberar vaga"}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  className="btn btn-danger btn-sm"
                  type="button"
                  onClick={() => setConfirmandoSaida(true)}
                  disabled={semInternet}
                >
                  Remover veículo da vaga
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
