import { addMonths, toYmd } from "@/domain/dates";
import { hashPassword } from "./hashPassword";

/**
 * Dados iniciais de demonstração (formato snake_case, como as tabelas do backend).
 * As datas são relativas ao dia em que o banco é criado, para que vencimentos,
 * sequências e "sem treinar" façam sentido em qualquer data.
 */

/** Agenda padrão da academia: índice = dia da semana (0 = domingo); null = descanso. */
export const DEFAULT_SCHEDULE = [null, "t-a", "t-b", "t-c", "t-d", "t-e", "t-a"];

const DEMO_PASSWORD = "123456";

const EQUIPAMENTOS = [
  { id: "eq-barra", nome: "Barra olímpica", descricao: "Barra de 20 kg" },
  { id: "eq-anilhas", nome: "Anilhas", descricao: "Anilhas de 1 a 25 kg" },
  { id: "eq-rack", nome: "Rack de agachamento", descricao: "Gaiola com travas de segurança" },
  { id: "eq-legpress", nome: "Leg press 45°", descricao: "Máquina de leg press inclinada" },
  { id: "eq-halteres", nome: "Halteres", descricao: "Pares de 1 a 40 kg" },
  { id: "eq-banco", nome: "Banco", descricao: "Banco reto/regulável" },
  { id: "eq-polia", nome: "Polia", descricao: "Estação de cabos com acessórios" },
  { id: "eq-colchonete", nome: "Colchonete", descricao: "Colchonete para solo" },
  { id: "eq-esteira", nome: "Esteira", descricao: "Esteira ergométrica" },
];

const pad = (series, repeticoes, cargas, descanso_seg) => ({ series, repeticoes, cargas, descanso_seg });

const EXERCICIOS = [
  { id: "ex-agachamento", nome: "Agachamento Livre - Barra", grupo_muscular: "Quadríceps", imagem: "asset:squat", equipamento_ids: ["eq-barra", "eq-anilhas", "eq-rack"], dicas: ["Pés na largura dos ombros", "Desça até a coxa ficar paralela ao chão", "Mantenha o tronco firme"], descricao: "Exercício base para membros inferiores com barra apoiada no trapézio.", padrao: pad(4, "12/10/10/8", [40, 50, 55, 60], 90) },
  { id: "ex-legpress", nome: "Leg Press 45°", grupo_muscular: "Quadríceps", imagem: "asset:legpress", equipamento_ids: ["eq-legpress", "eq-anilhas"], dicas: ["Não estenda totalmente os joelhos", "Lombar sempre apoiada no banco"], descricao: "Empurre a plataforma com os pés na largura do quadril.", padrao: pad(4, "12", [120, 140, 160, 160], 90) },
  { id: "ex-stiff", nome: "Stiff - Barra", grupo_muscular: "Posterior", imagem: "asset:deadlift", equipamento_ids: ["eq-barra", "eq-anilhas"], dicas: ["Joelhos levemente flexionados", "Barra próxima ao corpo"], descricao: "Flexão de quadril com pernas quase estendidas.", padrao: pad(3, "12/10/8", [30, 35, 40], 60) },
  { id: "ex-bulgaro-halteres", nome: "Agachamento Búlgaro - Halteres", grupo_muscular: "Quadríceps", imagem: "asset:squat", equipamento_ids: ["eq-halteres", "eq-banco"], dicas: ["Pé de trás apoiado no banco", "Joelho da frente alinhado ao pé"], descricao: "Agachamento unilateral com o pé de trás elevado.", padrao: pad(3, "10", [10, 12, 12], 60) },
  { id: "ex-supino", nome: "Supino Reto - Barra", grupo_muscular: "Peitoral", imagem: "asset:bench", equipamento_ids: ["eq-barra", "eq-anilhas", "eq-banco"], dicas: ["Escápulas retraídas", "Desça a barra até a linha do peito"], descricao: "Empurre a barra deitado no banco reto.", padrao: pad(4, "12/10/8/8", [30, 40, 45, 45], 90) },
  { id: "ex-puxada", nome: "Puxada Frontal - Polia", grupo_muscular: "Dorsal", imagem: "asset:pulldown", equipamento_ids: ["eq-polia"], dicas: ["Puxe a barra em direção ao peito", "Evite balançar o tronco"], descricao: "Puxada na polia alta com pegada aberta.", padrao: pad(4, "12", [40, 45, 50, 50], 60) },
  { id: "ex-prancha-isometrica", nome: "Prancha Isométrica", grupo_muscular: "Abdômen", imagem: "asset:plank", equipamento_ids: ["eq-colchonete"], dicas: ["Quadril alinhado com os ombros", "Contraia o abdômen"], descricao: "Sustentação apoiado nos antebraços.", padrao: pad(3, "40s", [], 45) },
  { id: "ex-elevacao-pelvica", nome: "Elevação Pélvica - Barra", grupo_muscular: "Glúteo", imagem: "asset:hipthrust", equipamento_ids: ["eq-barra", "eq-anilhas", "eq-banco"], dicas: ["Queixo levemente para baixo", "Contraia o glúteo no topo por 1s"], descricao: "Extensão de quadril com as costas apoiadas no banco.", padrao: pad(4, "12", [40, 50, 60, 60], 90) },
  { id: "ex-bulgaro-livre", nome: "Agachamento Búlgaro - Livre", grupo_muscular: "Glúteo", imagem: "asset:squat", equipamento_ids: ["eq-banco"], dicas: ["Incline levemente o tronco à frente para ativar o glúteo"], descricao: "Versão com ênfase em glúteo.", padrao: pad(4, "10", [10, 13, 15, 15], 60) },
  { id: "ex-terra-sumo", nome: "Levantamento Terra - Estilo Sumô", grupo_muscular: "Glúteo", imagem: "asset:deadlift", equipamento_ids: ["eq-barra", "eq-anilhas"], dicas: ["Pés afastados e pontas para fora", "Coluna neutra durante todo o movimento"], descricao: "Terra com base aberta.", padrao: pad(3, "12/10/8", [40, 50, 55], 90) },
  { id: "ex-legpress-pes-altos", nome: "Leg Press - Pés Altos", grupo_muscular: "Perna", imagem: "asset:legpress", equipamento_ids: ["eq-legpress", "eq-anilhas"], dicas: ["Pés no alto da plataforma enfatizam o glúteo"], descricao: "Leg press com pés no alto da plataforma.", padrao: pad(3, "15", [100, 120, 120], 90) },
  { id: "ex-desenvolvimento", nome: "Desenvolvimento - Halteres", grupo_muscular: "Ombro", imagem: "asset:shoulder", equipamento_ids: ["eq-halteres", "eq-banco"], dicas: ["Não trave os cotovelos no topo", "Costas apoiadas no banco"], descricao: "Elevação dos halteres acima da cabeça, sentado.", padrao: pad(4, "12/10/10/8", [10, 12, 14, 14], 60) },
  { id: "ex-rosca-direta", nome: "Rosca Direta - Halteres", grupo_muscular: "Bíceps", imagem: "asset:curl", equipamento_ids: ["eq-halteres"], dicas: ["Cotovelos fixos ao lado do corpo"], descricao: "Flexão de cotovelo com pegada supinada.", padrao: pad(3, "12", [10, 12, 12], 60) },
  { id: "ex-triceps-corda", nome: "Tríceps Corda - Polia", grupo_muscular: "Tríceps", imagem: "asset:triceps", equipamento_ids: ["eq-polia"], dicas: ["Abra a corda no final do movimento"], descricao: "Extensão de cotovelo na polia alta.", padrao: pad(3, "12", [20, 25, 25], 60) },
  { id: "ex-rosca-martelo", nome: "Rosca Martelo - Halteres", grupo_muscular: "Bíceps", imagem: "asset:curl", equipamento_ids: ["eq-halteres"], dicas: ["Pegada neutra, palmas voltadas uma para a outra"], descricao: "Rosca com pegada neutra.", padrao: pad(3, "10", [10, 10, 12], 60) },
  { id: "ex-esteira", nome: "Esteira - Intervalado", grupo_muscular: "Cardio", imagem: "asset:treadmill", equipamento_ids: ["eq-esteira"], dicas: ["1 min rápido / 1 min leve", "Mantenha a postura ereta"], descricao: "Corrida intervalada na esteira.", padrao: pad(1, "20 min", [], 0) },
  { id: "ex-prancha-frontal", nome: "Prancha Frontal", grupo_muscular: "Abdômen", imagem: "asset:plank", equipamento_ids: ["eq-colchonete"], dicas: ["Não deixe o quadril cair"], descricao: "Prancha com braços estendidos.", padrao: pad(3, "45s", [], 45) },
  { id: "ex-prancha-lateral", nome: "Prancha Lateral", grupo_muscular: "Abdômen", imagem: "asset:plank", equipamento_ids: ["eq-colchonete"], dicas: ["Corpo em linha reta da cabeça aos pés"], descricao: "Sustentação lateral apoiado em um antebraço.", padrao: pad(3, "30s cada lado", [], 30) },
].map((e) => ({ ...e, video_url: null, criado_por: null }));

const TREINOS = [
  { id: "t-a", letra: "A", nome: "Treino A", tipo: "inferiores", grupos: ["Quadríceps", "Posterior"], capa: "asset:squat", objetivo: "Força e hipertrofia de quadríceps e posteriores", descricao: "Foco em agachamentos e cadeia posterior." },
  { id: "t-b", letra: "B", nome: "Treino B", tipo: "superiores", grupos: ["Peitoral", "Dorsal", "Abdômen"], capa: "asset:bench", objetivo: "Empurrar e puxar com estabilidade de core", descricao: "Peito, costas e abdômen." },
  { id: "t-c", letra: "C", nome: "Treino C", tipo: "inferiores", grupos: ["Glúteo", "Perna"], capa: "asset:hipthrust", objetivo: "Hipertrofia de glúteos", descricao: "Inclui bi-set de stiff com leg press." },
  { id: "t-d", letra: "D", nome: "Treino D", tipo: "superiores", grupos: ["Ombro", "Bíceps", "Tríceps"], capa: "asset:shoulder", objetivo: "Ombros e braços", descricao: "Desenvolvimento, roscas e tríceps." },
  { id: "t-e", letra: "E", nome: "Treino E", tipo: "core", grupos: ["Abdômen", "Cardio"], capa: "asset:treadmill", objetivo: "Condicionamento e core", descricao: "Cardio intervalado e pranchas." },
];

// [treino, exercício, séries, repetições, cargas, descanso, bi-set]
const TREINO_EXERCICIOS = [
  ["t-a", "ex-agachamento", 4, "12/10/10/8", [40, 50, 55, 60], 90],
  ["t-a", "ex-legpress", 4, "12", [120, 140, 160, 160], 90],
  ["t-a", "ex-stiff", 3, "12/10/8", [30, 35, 40], 60],
  ["t-a", "ex-bulgaro-halteres", 3, "10", [10, 12, 12], 60],
  ["t-b", "ex-supino", 4, "12/10/8/8", [30, 40, 45, 45], 90],
  ["t-b", "ex-puxada", 4, "12", [40, 45, 50, 50], 60],
  ["t-b", "ex-prancha-isometrica", 3, "40s", [], 45],
  ["t-c", "ex-elevacao-pelvica", 4, "12", [40, 50, 60, 60], 90],
  ["t-c", "ex-bulgaro-livre", 4, "10", [10, 13, 15, 15], 60],
  ["t-c", "ex-terra-sumo", 3, "12/10/8", [40, 50, 55], 90],
  ["t-c", "ex-stiff", 3, "12/10/8", [20, 25, 30], 0, "bs-c1"],
  ["t-c", "ex-legpress-pes-altos", 3, "15", [100, 120, 120], 90, "bs-c1"],
  ["t-d", "ex-desenvolvimento", 4, "12/10/10/8", [10, 12, 14, 14], 60],
  ["t-d", "ex-rosca-direta", 3, "12", [10, 12, 12], 60],
  ["t-d", "ex-triceps-corda", 3, "12", [20, 25, 25], 60],
  ["t-d", "ex-rosca-martelo", 3, "10", [10, 10, 12], 60],
  ["t-e", "ex-esteira", 1, "20 min", [], 0],
  ["t-e", "ex-prancha-frontal", 3, "45s", [], 45],
  ["t-e", "ex-prancha-lateral", 3, "30s cada lado", [], 30],
];

export function createSeed(now = new Date()) {
  const ymd = (offset) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    return toYmd(d);
  };
  const at = (daysAgo, hour = 7, minute = 15) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  const senha_hash = hashPassword(DEMO_PASSWORD);
  const criado = ymd(-240);

  const professores = [
    { id: "prof-tiberio", nome: "Tibério Costa", nome_usuario: "tiberio.costa", email: "prof@habitus.com", telefone: "(84) 99922-1000", sexo: "masculino", turno: "Manhã", senha_hash },
    { id: "prof-camila", nome: "Camila Rocha", nome_usuario: "camila.rocha", email: "camila@habitus.com", telefone: "(84) 99812-4410", sexo: "feminino", turno: "Tarde", senha_hash },
  ];

  // [id, nome, usuário, e-mail, sexo, telefone, nascimento, plano, início (offset), vencimento (offset ou null = início + duração), status, professor]
  const alunosRaw = [
    ["al-maria", "Maria Nogueira", "maria.nogueira", "maria@habitus.com", "feminino", "(84) 99811-2034", "1998-04-12", "pl-trimestral", -20, null, "ativo", "prof-tiberio"],
    ["al-lucas", "Lucas Andrade", "lucas.andrade", "lucas@habitus.com", "masculino", "(84) 99733-4521", "2001-09-03", "pl-mensal", -25, 5, "ativo", "prof-tiberio"],
    ["al-ana", "Ana Beatriz", "ana.beatriz", "ana@habitus.com", "feminino", "(84) 99644-7810", "1995-01-27", "pl-anual", -120, 245, "ativo", "prof-tiberio"],
    ["al-bruno", "Bruno Teixeira", "bruno.teixeira", "bruno@habitus.com", "masculino", "(84) 99555-3392", "1990-11-15", "pl-mensal", -40, -10, "ativo", "prof-tiberio"],
    ["al-carla", "Carla Mendes", "carla.mendes", "carla@habitus.com", "feminino", "(84) 99466-0187", "1993-06-30", "pl-trimestral", -50, 40, "cancelado", "prof-camila"],
    ["al-diego", "Diego Lima", "diego.lima", "diego@habitus.com", "masculino", "(84) 99377-6645", "1999-02-08", "pl-trimestral", -30, 60, "ativo", "prof-camila"],
  ];
  const planMonths = { "pl-mensal": 1, "pl-trimestral": 3, "pl-anual": 12 };

  const alunos = alunosRaw.map(([id, nome, nome_usuario, email, sexo, telefone, data_nascimento, , startOffset]) => ({
    id,
    nome,
    nome_usuario,
    email,
    sexo,
    telefone,
    data_nascimento,
    data_matricula: ymd(startOffset),
    agenda: null,
    senha_hash,
  }));

  const matriculas = alunosRaw.map(([id, , , , , , , plano_id, startOffset, endOffset, status]) => {
    const data_inicio = ymd(startOffset);
    return {
      id: `mat-${id}`,
      aluno_id: id,
      plano_id,
      data_inicio,
      data_vencimento: endOffset === null ? addMonths(data_inicio, planMonths[plano_id]) : ymd(endOffset),
      data_pagamento: data_inicio,
      status,
      criado_em: at(-startOffset),
    };
  });

  const acompanhamentos = alunosRaw.map(([id, , , , , , , , , , , professor_id]) => ({
    id: `acp-${id}`,
    professor_id,
    aluno_id: id,
  }));

  // [dias atrás, treino, minutos, volume em kg]
  const sessions = (aluno_id, rows) =>
    rows.map(([d, t, min, vol], i) => {
      const total = TREINO_EXERCICIOS.filter((x) => x[0] === t).length;
      return { id: `h-${aluno_id}-${i}`, aluno_id, treino_id: t, data: at(d), duracao_seg: min * 60, concluidos: total, total, volume_kg: vol };
    });

  const historico = [
    ...sessions("al-maria", [[1, "t-b", 52, 4180], [2, "t-a", 61, 9620], [5, "t-e", 38, 0], [6, "t-d", 47, 2860]]),
    ...sessions("al-lucas", [[1, "t-a", 55, 8200], [3, "t-b", 48, 3900], [4, "t-c", 50, 5100]]),
    ...sessions("al-ana", [[0, "t-d", 58, 3100], [1, "t-a", 64, 10400], [2, "t-b", 50, 4300], [4, "t-c", 45, 4800], [5, "t-a", 60, 9900], [7, "t-e", 35, 0], [9, "t-b", 52, 4500]]),
    ...sessions("al-bruno", [[14, "t-a", 50, 7600], [16, "t-b", 44, 3600]]),
    ...sessions("al-carla", [[21, "t-e", 40, 0]]),
    ...sessions("al-diego", [[12, "t-a", 57, 8800], [14, "t-d", 49, 2900], [19, "t-b", 46, 3700]]),
  ];

  const medidas = (values) =>
    ["Braço", "Cintura", "Abdômen", "Quadril", "Coxa", "Panturrilha"].map((rotulo, i) => ({ rotulo, valor: values[i] }));

  const avaliacoes = [
    { id: "av-maria-3", aluno_id: "al-maria", professor_id: "prof-tiberio", professor_nome: "Tibério Costa", data: ymd(-12), peso: 64.2, altura: 1.65, gordura: 22.4, massa_magra: 49.8, gordura_visceral: 4, fc_repouso: 64, problemas: ["Dor lombar leve ao agachar", "Desconforto no joelho direito"], medidas: medidas([28.5, 70, 78, 101, 58, 36]), observacoes: "Ótima evolução na composição corporal. Manter progressão de carga nos treinos de membros inferiores e incluir mais cardio no Treino E.", objetivo: "Hipertrofia de glúteos e redução de 2% de gordura" },
    { id: "av-maria-2", aluno_id: "al-maria", professor_id: "prof-camila", professor_nome: "Camila Rocha", data: ymd(-103), peso: 65.8, altura: 1.65, gordura: 24.9, massa_magra: 49.4, gordura_visceral: 5, fc_repouso: 68, problemas: ["Dor lombar leve ao agachar", "Desconforto no joelho direito", "Tendinite no ombro esquerdo"], medidas: medidas([28, 73, 81, 99, 57, 35.5]), observacoes: "Aumentar a frequência semanal para 5 treinos. Atenção à técnica do agachamento.", objetivo: "Redução de gordura corporal" },
    { id: "av-maria-1", aluno_id: "al-maria", professor_id: "prof-camila", professor_nome: "Camila Rocha", data: ymd(-194), peso: 67.5, altura: 1.65, gordura: 27.1, massa_magra: 49.2, gordura_visceral: 6, fc_repouso: 72, problemas: ["Dor lombar", "Desconforto no joelho direito", "Tendinite no ombro esquerdo"], medidas: medidas([27.5, 76, 85, 98, 56, 35]), observacoes: "Avaliação inicial. Foco em adaptação e condicionamento nas primeiras semanas.", objetivo: "Adaptação e condicionamento" },
    { id: "av-ana-1", aluno_id: "al-ana", professor_id: "prof-tiberio", professor_nome: "Tibério Costa", data: ymd(-60), peso: 58.4, altura: 1.62, gordura: 21.3, massa_magra: 46, gordura_visceral: 3, fc_repouso: 61, problemas: [], medidas: medidas([26, 66, 72, 95, 54, 34]), observacoes: "Boa condição física. Pode progredir as cargas do Treino A.", objetivo: "Definição muscular" },
  ];

  const posts = [
    { id: "post-1", professor_id: "prof-tiberio", autor_nome: "Tibério Costa", autor_papel: "Professor", data: at(0, 6, 30), frase: "Disciplina é fazer o que precisa ser feito, mesmo quando você não está com vontade.", texto: "", curtidas_base: 184 },
    { id: "post-2", professor_id: "prof-camila", autor_nome: "Camila Rocha", autor_papel: "Personal Trainer", data: at(1, 18, 10), frase: "O corpo alcança o que a mente acredita.", texto: "Lembrem de beber água durante o treino e respeitar o tempo de descanso entre as séries!", curtidas_base: 97 },
    { id: "post-3", professor_id: null, autor_nome: "Habitus Academia", autor_papel: "Oficial", data: at(4, 9, 0), frase: "Não pare quando estiver cansado. Pare quando terminar.", texto: "", curtidas_base: 256 },
    { id: "post-4", professor_id: "prof-tiberio", autor_nome: "Tibério Costa", autor_papel: "Professor", data: at(6, 7, 45), frase: "Um treino ruim ainda é melhor do que nenhum treino.", texto: "", curtidas_base: 143 },
  ];

  return {
    planos: [
      { id: "pl-mensal", codigo: "mensal", nome: "Musculação Mensal", valor: 119.9, duracao_meses: 1, desconto: 0, descricao: "Ideal para começar sem compromisso.", beneficios: ["Musculação livre", "Avaliação física trimestral"] },
      { id: "pl-trimestral", codigo: "trimestral", nome: "Musculação Trimestral", valor: 104.9, duracao_meses: 3, desconto: 12, descricao: "Mais economia para quem já criou o hábito.", beneficios: ["Musculação livre", "Avaliação física mensal", "1 aula experimental de funcional"] },
      { id: "pl-anual", codigo: "anual", nome: "Black Anual", valor: 89.9, duracao_meses: 12, desconto: 25, descricao: "O melhor custo-benefício e todos os benefícios.", beneficios: ["Musculação + aulas coletivas", "Avaliação física mensal", "Acesso a todas as unidades", "Levar 1 amigo por mês"] },
    ],
    professores,
    alunos,
    matriculas,
    acompanhamentos,
    equipamentos: EQUIPAMENTOS,
    exercicios: EXERCICIOS,
    treinos: TREINOS.map((t) => ({ ...t, data_criacao: criado })),
    treino_exercicios: TREINO_EXERCICIOS.map(([treino_id, exercicio_id, series, repeticoes, cargas, descanso_seg, biset = null], i) => ({
      id: `te-${i + 1}`,
      treino_id,
      exercicio_id,
      ordem: i,
      series,
      repeticoes,
      cargas,
      descanso_seg,
      biset,
    })),
    treinos_aluno: [],
    alteracoes_treino: [],
    historico,
    avaliacoes,
    posts,
    curtidas: [],
    sessoes: [],
  };
}
