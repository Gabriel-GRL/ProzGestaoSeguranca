// ---------------------------------------------------------------
// CONSTANTES E ESTADO
// ---------------------------------------------------------------

// Rótulos dos níveis de probabilidade/impacto; a posição no vetor é o valor numérico (0 a 4)
const NIVEIS = ['Nulo', 'Baixo', 'Moderado', 'Alto', 'Extremo'];

// Nomes das classificações finais do risco; a posição é calculada a partir da pontuação
const CLASSES = ['Nulo', 'Baixo', 'Moderado', 'Alto', 'Crítico'];

// Ids dos campos do formulário que formam um registro de risco
const CAMPOS = ['nome', 'descricao', 'ativo', 'probabilidade', 'impacto', 'medidas', 'plano'];

// Atalho: $('nome') equivale a document.getElementById('nome')
const $ = id => document.getElementById(id);

let riscos = []; // os registros ficam só na memória enquanto a página está aberta

// ---------------------------------------------------------------
// FUNÇÕES AUXILIARES
// ---------------------------------------------------------------

// Converte a pontuação (0 a 8) em classificação.
// 0 = Nulo; 1-2 = Baixo; 3-4 = Moderado; 5-6 = Alto; 7-8 = Crítico
function classificar(pontos) {
  // Math.ceil(pontos / 2) transforma a pontuação em índice: 0→0, 1-2→1, 3-4→2, 5-6→3, 7-8→4
  const nome = CLASSES[Math.ceil(pontos / 2)];
  // "classe" é o nome sem acento e em minúsculas ("Crítico" → "critico"), usado como classe CSS
  return { nome, classe: nome.toLowerCase().replace('í', 'i') };
}

// Pontuação do risco = probabilidade + impacto (Number converte o texto do select em número)
const pontuacao = r => Number(r.probabilidade) + Number(r.impacto);

// Cria um elemento HTML com texto e classe opcionais
function criar(tag, texto, classe) {
  const el = document.createElement(tag);
  if (texto !== undefined) el.textContent = texto; // textContent evita injeção de HTML (XSS)
  if (classe) el.className = classe;
  return el;
}

// ---------------------------------------------------------------
// PREENCHIMENTO DOS SELECTS
// ---------------------------------------------------------------

// Para Probabilidade e Impacto, cria a opção vazia "Selecione" e uma opção por nível
for (const id of ['probabilidade', 'impacto']) {
  $(id).add(new Option('Selecione', '')); // valor vazio = nada escolhido
  NIVEIS.forEach((n, i) => $(id).add(new Option(`${n} (${i})`, i))); // ex.: "Alto (3)" com valor 3
}

// ---------------------------------------------------------------
// RESULTADO AO VIVO NO FORMULÁRIO
// ---------------------------------------------------------------

// Atualiza a caixa colorida que mostra a pontuação enquanto o usuário escolhe os valores
function atualizarResultado() {
  const r = { probabilidade: $('probabilidade').value, impacto: $('impacto').value };
  const saida = $('resultado');
  if (r.probabilidade === '' || r.impacto === '') {
    // Falta escolher algum dos dois: remove a cor e mostra uma instrução
    saida.removeAttribute('class');
    saida.textContent = 'Selecione a probabilidade e o impacto';
  } else {
    const p = pontuacao(r);
    saida.className = classificar(p).classe; // a classe define a cor (ver style.css)
    saida.textContent = `Pontuação ${p}: risco ${classificar(p).nome}`;
  }
}

// ---------------------------------------------------------------
// DESENHO DA LISTA DE RISCOS
// ---------------------------------------------------------------

// Redesenha a lista inteira a partir do vetor "riscos"
function desenharLista() {
  // Copia o vetor e ordena do maior para o menor risco (sem alterar a ordem original)
  const ordenados = [...riscos].sort((a, b) => pontuacao(b) - pontuacao(a));

  // Troca todo o conteúdo de #lista por um cartão (<article>) para cada risco
  $('lista').replaceChildren(...ordenados.map(r => {
    const p = pontuacao(r), c = classificar(p);
    const item = criar('article', undefined, c.classe); // a classe do nível define a cor da borda

    // Área recolhível com os detalhes do risco
    const detalhes = criar('details');
    detalhes.append(
      criar('summary', 'Ver detalhes e planos'),
      criar('p', 'Descrição: ' + r.descricao),
      criar('p', `Probabilidade: ${NIVEIS[r.probabilidade]} | Impacto: ${NIVEIS[r.impacto]}`),
      criar('p', 'Medidas preventivas: ' + r.medidas),
      criar('p', 'Plano de contingência: ' + r.plano)
    );

    // Botão de excluir
    const botoes = criar('div', undefined, 'botoes');
    const excluir = criar('button', 'Excluir', 'secundario');
    excluir.onclick = () => {
      if (!confirm(`Excluir o risco "${r.nome}"?`)) return; // pede confirmação; se cancelar, não faz nada
      riscos = riscos.filter(x => x.id !== r.id); // mantém todos, menos o excluído (identificado pelo id)
      desenharLista(); // atualiza a tela
    };
    botoes.append(excluir);

    // Monta o cartão: nome, ativo, selo com nível e pontos, detalhes e botão
    item.append(criar('h3', r.nome), criar('p', 'Ativo afetado: ' + r.ativo),
      criar('span', `${c.nome}, ${p} pontos`, 'selo'), detalhes, botoes);
    return item;
  }));

  // Se não há nenhum risco, mostra uma mensagem orientando o usuário
  if (!ordenados.length) $('lista').append(criar('p', 'Nenhum risco para mostrar. Cadastre um no formulário.'));
}

// ---------------------------------------------------------------
// EVENTOS DO FORMULÁRIO
// ---------------------------------------------------------------

// Ao enviar o formulário (clicar em "Cadastrar risco")
$('form').onsubmit = e => {
  e.preventDefault(); // impede o recarregamento da página
  // Lê cada campo (removendo espaços das pontas) e monta um objeto { nome: ..., descricao: ..., ... }
  const dados = Object.fromEntries(CAMPOS.map(c => [c, $(c).value.trim()]));
  // Se algum campo ficou vazio (ex.: só espaços), avisa e interrompe
  if (CAMPOS.some(c => dados[c] === '')) return alert('Preencha todos os campos.');
  riscos.push({ ...dados, id: Date.now() }); // guarda o risco, com um id único baseado na hora atual
  $('form').reset(); // limpa o formulário
  desenharLista();   // atualiza a lista
};

// Depois de "Limpar campos", recalcula a caixa de resultado.
// setTimeout adia a chamada até o navegador terminar de limpar os campos
$('form').onreset = () => setTimeout(atualizarResultado);

// Sempre que Probabilidade ou Impacto mudar, atualiza a pontuação mostrada
$('probabilidade').onchange = $('impacto').onchange = atualizarResultado;

// ---------------------------------------------------------------
// RISCOS DE EXEMPLO
// ---------------------------------------------------------------

$('exemplos').onclick = () => {
  // Cada linha segue a ordem de CAMPOS:
  // [nome, descrição, ativo, probabilidade, impacto, medidas, plano]
  const ex = [
    ['Falha no servidor principal', 'Parada do servidor que hospeda os sistemas', 'Servidor principal', 2, 4, 'Manutenção e monitoramento; fonte redundante', 'Ativar o servidor reserva e restaurar o backup'],
    ['Vazamento de dados de clientes', 'Exposição indevida de informações pessoais', 'Base de clientes', 3, 4, 'Criptografia e controle de acesso', 'Conter o incidente, avaliar o alcance e comunicar os titulares e a ANPD, conforme a LGPD'],
    ['Exclusão acidental de arquivos', 'Usuário apaga documentos importantes', 'Servidor de arquivos', 2, 2, 'Backup diário e permissões restritas', 'Restaurar a última cópia válida'],
    ['Queda da internet', 'Interrupção do provedor', 'Rede corporativa', 1, 1, 'Contratar link redundante', 'Alternar para o link reserva']
  ];
  ex.forEach((v, i) => {
    if (riscos.some(r => r.nome === v[0])) return; // evita duplicar um exemplo já carregado
    // Associa cada valor ao nome do seu campo e converte tudo para texto, como no formulário.
    // "+ i" garante ids diferentes mesmo criados no mesmo milissegundo
    riscos.push({ ...Object.fromEntries(CAMPOS.map((c, j) => [c, String(v[j])])), id: Date.now() + i });
  });
  desenharLista();
};

// ---------------------------------------------------------------
// INICIALIZAÇÃO
// ---------------------------------------------------------------

atualizarResultado(); // mostra a mensagem inicial na caixa de resultado
desenharLista();      // mostra a mensagem de "nenhum risco" ao abrir a página
