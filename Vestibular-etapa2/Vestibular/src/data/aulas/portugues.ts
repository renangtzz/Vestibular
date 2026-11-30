/** Títulos das aulas de Português (currículo proposto no plano). 15 módulos × 10 aulas. */
export const AULAS_PORTUGUES: string[][] = [
  // M1 Fonética, fonologia, ortografia e acentuação
  ["Língua, linguagem e norma-padrão", "Fonemas e letras", "Vogais, semivogais e consoantes", "Encontros vocálicos, consonantais e dígrafos", "Sílaba e divisão silábica", "Sílaba tônica: oxítonas, paroxítonas e proparoxítonas", "Regras de acentuação gráfica", "Novo Acordo Ortográfico e hífen", "Ortografia: usos de s, z, x, ch, g e j", "Homônimos, parônimos e palavras que confundem"],
  // M2 Estrutura e formação de palavras; substantivo, adjetivo, artigo e numeral
  ["Estrutura das palavras: radical, afixos e desinências", "Derivação e composição", "Outros processos de formação de palavras", "Classes de palavras: visão geral", "Substantivo: classificação", "Substantivo: gênero, número e grau", "Adjetivo e locução adjetiva", "Flexão e grau do adjetivo", "Artigo", "Numeral"],
  // M3 Pronomes e verbos
  ["Pronomes pessoais e de tratamento", "Pronomes possessivos e demonstrativos", "Pronomes indefinidos, interrogativos e relativos", "Verbo: estrutura e conjugações", "Modo indicativo", "Modos subjuntivo e imperativo", "Formas nominais do verbo", "Verbos irregulares, defectivos e abundantes", "Locuções verbais e tempos compostos", "Vozes verbais"],
  // M4 Advérbio, preposição, conjunção e interjeição
  ["Advérbio e locução adverbial", "Classificação dos advérbios", "Preposição", "Combinação e contração de preposições", "Conjunções coordenativas", "Conjunções subordinativas", "Valor semântico dos conectivos", "Interjeição", "Palavras denotativas", "Análise morfológica completa"],
  // M5 Sintaxe do período simples
  ["Frase, oração e período", "Sujeito e seus tipos", "Predicado e tipos de predicado", "Verbos de ligação e predicativo do sujeito", "Transitividade verbal", "Objeto direto e objeto indireto", "Complemento nominal e agente da passiva", "Adjunto adnominal e adjunto adverbial", "Aposto e vocativo", "Predicativo do objeto"],
  // M6 Sintaxe do período composto
  ["Período composto: coordenação e subordinação", "Orações coordenadas assindéticas e sindéticas", "Orações subordinadas substantivas", "Orações subordinadas adjetivas restritivas e explicativas", "Orações subordinadas adverbiais (parte 1)", "Orações subordinadas adverbiais (parte 2)", "Orações reduzidas", "Orações intercaladas", "Funções do 'que' e do 'se'", "Análise sintática de períodos longos"],
  // M7 Concordância, regência e crase
  ["Concordância nominal", "Concordância verbal: regras gerais", "Concordância verbal: casos especiais", "Concordância com o verbo ser e verbos impessoais", "Regência verbal (parte 1)", "Regência verbal (parte 2)", "Regência nominal", "Crase: regra geral", "Crase: casos obrigatórios, proibidos e facultativos", "Concordância, regência e crase em provas"],
  // M8 Pontuação e colocação pronominal
  ["Pontuação e sentido", "Vírgula entre termos da oração", "Vírgula entre orações", "Ponto, ponto e vírgula e dois-pontos", "Travessão, parênteses, aspas e reticências", "Colocação pronominal: próclise", "Mesóclise e ênclise", "Colocação pronominal em locuções verbais", "Usos de porque, por que, porquê e por quê", "Gramática aplicada à revisão de textos"],
  // M9 Semântica, figuras e funções da linguagem
  ["Denotação e conotação", "Sinonímia, antonímia, polissemia e ambiguidade", "Figuras de palavra: metáfora, metonímia e comparação", "Figuras de pensamento", "Figuras de sintaxe", "Figuras sonoras", "Funções da linguagem (parte 1)", "Funções da linguagem (parte 2)", "Variação linguística", "Pressupostos e subentendidos"],
  // M10 Interpretação de texto, gêneros e tipos textuais
  ["Leitura e compreensão de texto", "Interpretação e inferência", "Tipos textuais: narração, descrição e dissertação", "Tipos textuais: injunção e exposição", "Gêneros textuais jornalísticos", "Gêneros textuais acadêmicos e técnicos", "Intertextualidade", "Leitura de gráficos, tabelas e infográficos", "Textos multimodais e charges", "Estratégias de interpretação para provas"],
  // M11 Coesão, coerência e argumentação
  ["Coesão referencial", "Coesão sequencial e conectivos", "Coerência textual", "Paragrafação", "Tese e argumento", "Tipos de argumento", "Falácias e argumentos fracos", "Contra-argumentação", "Escrita técnica clara e objetiva", "Relatórios e textos técnicos na engenharia"],
  // M12 Redação dissertativa no modelo UFRGS
  ["A redação da UFRGS: proposta e critérios", "Leitura da proposta e delimitação do tema", "Planejamento e projeto de texto", "Introdução", "Desenvolvimento", "Conclusão", "Título e adequação ao gênero", "Repertório e uso de dados", "Reescrita e revisão do texto", "Correção comentada de redações"],
  // M13 Literatura I: do Trovadorismo ao Arcadismo
  ["Literatura: conceitos e gêneros literários", "Versificação: métrica, rima e estrofe", "Trovadorismo", "Humanismo", "Classicismo e Camões", "Quinhentismo no Brasil", "Barroco em Portugal e no Brasil", "Gregório de Matos e Padre Vieira", "Arcadismo", "Arcadismo no Brasil: Inconfidência e lírica"],
  // M14 Literatura II: do Romantismo ao Pré-Modernismo
  ["Romantismo: contexto e características", "Poesia romântica: as três gerações", "Prosa romântica: José de Alencar e outros", "Realismo e Naturalismo", "Machado de Assis", "Aluísio Azevedo e o romance naturalista", "Parnasianismo", "Simbolismo", "Pré-Modernismo", "Euclides da Cunha, Lima Barreto e Monteiro Lobato"],
  // M15 Literatura III: Modernismo, contemporânea e leituras obrigatórias
  ["Vanguardas europeias e Semana de 22", "Modernismo: primeira geração", "Modernismo: geração de 30 (poesia)", "Romance de 30 e o regionalismo", "Geração de 45 e Guimarães Rosa", "Clarice Lispector e a prosa intimista", "Literatura contemporânea e literatura do RS", "Leituras obrigatórias da UFRGS", "Exercícios: questões UFRGS de Português e Literatura", "Simulado final de Português"],
];
