import { useState } from "react";
import {
  CORES_VEICULO,
  MARCAS_VEICULO,
  OUTRA_MARCA,
  TAMANHO_NOME_VEICULO,
  dadosDaCor,
  modelosDaMarca,
  normalizarNomeVeiculo,
} from "../utils/veiculo";
import "./CampoVeiculo.css";

// Marca, modelo e cor do carro, usados no cadastro da placa e no Perfil.
// valor = { marca, modelo, cor }, tudo opcional. Com uma marca da lista, o
// modelo é escolhido numa lista; "Outro modelo" abre o campo de texto, que
// aceita qualquer nome no formato do documento do carro.
const OUTRO_MODELO = "__outro";

export default function CampoVeiculo({ id, valor, onValor, desabilitado = false }) {
  const modelos = modelosDaMarca(valor.marca);
  const [digitarModelo, setDigitarModelo] = useState(false);
  const modeloNaLista = modelos.includes(valor.modelo);
  const usarLista = modelos.length > 0 && !digitarModelo && (!valor.modelo || modeloNaLista);
  const marcaForaDaLista =
    valor.marca && valor.marca !== OUTRA_MARCA && !MARCAS_VEICULO.some((item) => item.nome === valor.marca);
  const corAtual = dadosDaCor(valor.cor);
  const mudar = (campo, novo) => onValor({ ...valor, [campo]: novo });

  return (
    <fieldset className="campo-veiculo" disabled={desabilitado}>
      <div className="field-row">
        <div className="field">
          <label htmlFor={`${id}-marca`}>Marca</label>
          <select
            id={`${id}-marca`}
            value={valor.marca}
            onChange={(event) => {
              setDigitarModelo(false);
              const marca = event.target.value;
              const manter = !valor.modelo || modelosDaMarca(marca).includes(valor.modelo) || !modelos.includes(valor.modelo);
              onValor({ ...valor, marca, modelo: manter ? valor.modelo : "" });
            }}
          >
            <option value="">Selecione</option>
            {MARCAS_VEICULO.map((marca) => (
              <option key={marca.nome} value={marca.nome}>
                {marca.nome}
              </option>
            ))}
            {marcaForaDaLista && <option value={valor.marca}>{valor.marca}</option>}
            <option value={OUTRA_MARCA}>Outra marca</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-modelo`}>Modelo</label>
          {usarLista ? (
            <select
              id={`${id}-modelo`}
              value={valor.modelo}
              onChange={(event) => {
                if (event.target.value === OUTRO_MODELO) {
                  setDigitarModelo(true);
                  mudar("modelo", "");
                } else mudar("modelo", event.target.value);
              }}
            >
              <option value="">Selecione</option>
              {modelos.map((modelo) => (
                <option key={modelo} value={modelo}>
                  {modelo}
                </option>
              ))}
              <option value={OUTRO_MODELO}>Outro modelo</option>
            </select>
          ) : (
            <input
              id={`${id}-modelo`}
              type="text"
              value={valor.modelo}
              onChange={(event) => mudar("modelo", normalizarNomeVeiculo(event.target.value))}
              placeholder="Digite o modelo"
              maxLength={TAMANHO_NOME_VEICULO}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
            />
          )}
        </div>
      </div>

      <div className="campo-cor" role="radiogroup" aria-labelledby={`${id}-cor-rotulo`}>
        <p className="campo-cor-rotulo" id={`${id}-cor-rotulo`}>
          Cor <span>{corAtual ? corAtual.rotulo : "Toque para escolher"}</span>
        </p>
        <div className="campo-cor-opcoes">
          {CORES_VEICULO.map((cor) => (
            <label key={cor.valor} className="campo-cor-opcao" title={cor.rotulo}>
              <input
                type="radio"
                name={`${id}-cor`}
                value={cor.valor}
                checked={valor.cor === cor.valor}
                onChange={() => mudar("cor", cor.valor)}
              />
              {/* A amostra é a cor da pintura, não um token do tema. */}
              <span className="campo-cor-amostra" style={{ "--amostra": cor.amostra }} aria-hidden="true" />
              <span className="sr-only">{cor.rotulo}</span>
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
