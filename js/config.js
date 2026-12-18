// =====================================================================
//  DADOS DO CONVITE
//  Tudo o que aparece no site vem daqui. Edite os textos entre aspas.
// =====================================================================
window.CONVITE = {
  // Nomes como devem aparecer no convite.
  nomes: ['Luan', 'Theresa'],

  // Iniciais do monograma da capa. Deixe vazio para usar as iniciais dos nomes.
  monograma: '',

  // Data e hora no horário de Brasília (formato: AAAA-MM-DDTHH:MM:SS-03:00).
  data: '2027-02-20T17:00:00-03:00',
  // Duração aproximada, usada no botão "Salvar na agenda".
  duracaoHoras: 7,

  tipoEvento: 'Cerimônia Religiosa + Recepção',

  // Texto de abertura (cada item é um parágrafo).
  texto: [
    'O nosso encontro foi o início de uma linda história. Entre sorrisos, sonhos compartilhados e promessas silenciosas, o amor se fortaleceu e se tornou nosso alicerce. Agora, damos um passo ainda maior: unir nossas vidas e escrever um novo capítulo juntos.',
    'Com a bênção de Deus, queremos celebrar esse momento ao lado de pessoas especiais. Será uma alegria ter você conosco! 🤍',
  ],

  cerimonia: {
    titulo: 'Cerimônia',
    nome: 'Igreja São Sebastião',
    endereco: 'Cachoeira Paulista - SP',
    horario: '17 HRS',
    // Texto usado para buscar o local no Google Maps e no Waze.
    busca: 'Igreja São Sebastião, Cachoeira Paulista - SP',
  },

  recepcao: {
    titulo: 'Recepção',
    nome: 'Espaço Aloha',
    endereco: 'Rua José da Costa Ribeiro, 77, Vila Juvenal, Cruzeiro - SP',
    horario: 'Logo após a cerimônia',
    busca: 'Espaço Aloha, Rua José da Costa Ribeiro, 77, Cruzeiro - SP',
  },

  presentes: {
    texto: [
      'A sua presença é o nosso maior presente. Mas, se quiser nos presentear, preparamos com carinho uma lista com itens para o nosso novo lar.',
      'É só tocar no botão abaixo para ver a lista e escolher o seu presente.',
    ],
    link: 'https://lista.havan.com.br/Convidado/ItensListaPresente/948840',
    botao: 'Acessar lista de presentes',
  },

  confirmacao: {
    // Endereço da planilha de convidados (Google Planilhas). Veja planilha/LEIA-ME.md.
    // Preenchido, cada resposta vai direto para a planilha. Vazio, a resposta abre o WhatsApp.
    planilha: 'https://script.google.com/macros/s/AKfycbyA5biWYiyWvW2wVYkvu6JOLomMd315qCv1FZ9gVjX1Qr0LGCoY5WrKEJKV5KEYD6PTkQ/exec',
    // Número de WhatsApp que recebe as confirmações quando não há planilha, com DDI e DDD.
    whatsapp: '5512997843870',
    // Ou o link de um formulário externo (Google Forms, por exemplo). Se preenchido, substitui os dois acima.
    formulario: '',
    // Data limite para confirmar (opcional). Ex.: '20/01/2027'.
    prazo: '',
  },

  musica: {
    // Opção 1 (recomendada): um arquivo de áudio na pasta assets, ex.: 'assets/musica.mp3'.
    // Toca a música inteira e começa sozinha ao abrir o convite.
    arquivo: '',
    tocarAoAbrir: true,
    // Opção 2: música do Spotify (usada quando não há arquivo). Quem não está logado no Spotify ouve só 30 segundos.
    spotify: '2kfGoV9a5dbSKCNmUWH2ZF',
    titulo: 'Turning Page',
  },

  // Mostra a contagem regressiva (dias, horas, minutos e segundos) abaixo da data.
  contagemRegressiva: true,

  rodape: 'Contamos com a sua presença!',
};
