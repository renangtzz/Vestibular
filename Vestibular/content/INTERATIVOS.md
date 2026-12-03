# Componentes interativos das aulas

Todos funcionam dentro de qualquer `.mdx` de aula **sem import**. Exemplos ao
vivo (copie e cole): página `/interativos` do site, arquivo `content/_interativos.mdx`.
Código: `src/components/interativos/`.

Regras gerais:

- Props com texto livre: `titulo`, `legenda` (abaixo da figura) e, quando há dados, `credito`.
- Funções matemáticas vão **como texto**: `"a*x^2 + b*x + c"`, `"2sen(x)"`, `"sqrt(x)"`.
  Aceita `+ - * / ^`, parênteses, multiplicação implícita (`2x`, `3(x+1)`),
  `pi`, `e`, `sen/sin`, `cos`, `tg/tan`, `asin`, `acos`, `atan`, `sqrt/raiz`,
  `abs`, `ln`, `log` (base 10), `log2`, `exp`, `min`, `max`, `floor`, `ceil`.
- Faixas de eixo são `[mínimo, máximo]`. Cores: use as do tema
  (`"var(--marca)"`, `"var(--nivel-1)"`, `"var(--nivel-3)"`, `"var(--aviso)"`, `"var(--erro)"`) ou hexadecimal.
- Fórmulas: `$...$` no meio do texto e `$$ ... $$` em bloco (KaTeX).
- Imagens: só de uso livre com crédito, ou próprias em `public/aulas/<materia>/`.

## Matemática

| Componente | Para quê | Props principais |
| --- | --- | --- |
| `Grafico` | gráfico de funções de x com controles deslizantes | `funcoes` (textos ou `{ expr, rotulo, cor, tracejada }`), `parametros` (`{ nome, min, max, passo, valor, rotulo }`), `x`, `y`, `pontos` (`{ x, y, rotulo }`, x/y podem ser expressões com os parâmetros), `rotuloX`, `rotuloY` |
| `CirculoTrigonometrico` | seno, cosseno e tangente arrastando o ângulo | `angulo` (graus), `mostrar` (`["seno","cosseno","tangente"]`), `grafico` (gráfico de sen/cos ao lado, padrão `true`) |
| `RetaTangente` | derivada como inclinação da tangente | `funcao`, `x0`, `x`, `y`, `secante` (reta secante com Δx), `mostrarDerivada` (desenha f′) |
| `AreaSobCurva` | integral como área; soma de Riemann | `funcao`, `a`, `b`, `x`, `y`, `retangulos` |
| `Solido3D` | sólidos giratórios com volume e área | `forma` (`cubo`, `paralelepipedo`, `prisma`, `piramide`, `cilindro`, `cone`, `tronco`, `esfera`), `aresta`, `largura`, `raio`, `raioMenor`, `altura`, `lados`, `trocar` (lista de formas), `unidade` |

```mdx
<Grafico funcoes={["a*sen(b*x)"]} parametros={[{ nome: "a", min: 0, max: 3, valor: 1 }, { nome: "b", min: 0.5, max: 4, valor: 1 }]} x={[-6.3, 6.3]} y={[-3.5, 3.5]} />
```

## Física

| Componente | Para quê | Props principais |
| --- | --- | --- |
| `PlanoInclinado` | forças (P, N, atrito, componentes) e o bloco descendo | `angulo`, `massa`, `atrito` (μ), `g` |
| `Projetil` | lançamento oblíquo, alcance, altura máxima; fixar trajetórias para comparar | `velocidade`, `angulo`, `alturaInicial`, `g` |
| `Circuito` | resistores em série/paralelo, tabela de V, I e P por resistor, corrente animada | `tipo` (`serie`/`paralelo`), `tensao`, `resistores` (1 a 4 valores em Ω), `trocarTipo` |
| `Onda` | onda transversal, λ, f, v = λf; com `superposicao`, interferência | `amplitude`, `comprimento`, `frequencia`, `superposicao` |
| `Optica` | lentes e espelhos esféricos com raios notáveis e equação de Gauss | `tipo` (`convergente`, `divergente`, `concavo`, `convexo`), `foco` (cm), `distancia` (cm), `alturaObjeto`, `trocar` |

## Química

| Componente | Para quê | Props principais |
| --- | --- | --- |
| `TabelaPeriodica` | 118 elementos, detalhes, distribuição eletrônica (Pauling e camadas), cores por categoria/eletronegatividade/estado | `selecionado` (símbolo), `destacar` (lista de símbolos), `colorir` |
| `Molecula3D` | molécula 3D bola-e-vareta, geometria e ângulo | `nome` (`h2`, `o2`, `n2`, `cl2`, `hcl`, `agua`, `co2`, `metano`, `amonia`, `bf3`, `becl2`, `pcl5`, `sf6`, `eteno`, `etino`, `etano`, `etanol`, `benzeno`, `cloreto-de-sodio`), `trocar` (lista de nomes); ou `atomos` (`{ el, x, y, z }` em Å) + `ligacoes` (`[i, j, ordem]`) + `formula` + `geometria` |
| `Balanceamento` | balancear por tentativas, com dica (regra MACHO) e resposta calculada | `reagentes`, `produtos` (fórmulas como `"Ca(OH)2"`) |
| `Equilibrio` | concentrações × tempo, Kc = k₁/k₂, perturbação (Le Chatelier) | `reacao`, `nomeA`, `nomeB`, `a`, `b` (coeficientes), `k1`, `k2`, `inicialA`, `inicialB` |

## História

| Componente | Para quê | Props principais |
| --- | --- | --- |
| `LinhaDoTempo` | eventos e períodos clicáveis | `eventos`: `{ ano, fim?, titulo, texto?, imagem?, credito?, categoria? }` (ano negativo = a.C.), `inicio`, `fim` |
| `Mapa` | mapas de época: países em grupos, marcadores, rotas e áreas livres | ver Mapa abaixo |

## Geografia

| Componente | Para quê | Props principais |
| --- | --- | --- |
| `Mapa` | mundo, recortes e Brasil por estado; mapa coroplético | ver Mapa abaixo |
| `Climograma` | chuva (barras) e temperatura (linha) mensais | `cidade` (`porto-alegre`, `manaus`, `brasilia`, `salvador`, `petrolina`, `sao-paulo`, `londres`, `cairo`, `moscou`), `comparar` (lista), ou `dados` `{ nome, temperatura: [12], chuva: [12], clima }` |
| `PiramideEtaria` | pirâmide por sexo e idade; vários anos | sem props = Brasil 1980, 2000 e 2022; ou `dados` `[{ rotulo, homens: [...], mulheres: [...] }]` + `faixas` |

### Mapa

- `mapa`: `"mundo"` (países) ou `"brasil"` (estados). Padrão: `brasil` quando o recorte é `brasil` ou `sul`.
- `recorte`: `mundo`, `america-do-sul`, `america-do-norte`, `americas`, `europa`, `africa`, `asia`, `oriente-medio`, `mediterraneo`, `atlantico`, `brasil`, `sul`, ou `[oeste, sul, leste, norte]` em graus.
- `grupos`: `[{ nome, cor?, regioes: ["França", "Alemanha"], texto? }]`. Países pelo nome em português, inglês ou sigla ISO (`"DE"`); estados pela sigla (`"RS"`).
- `valores`: `{ RS: 0.771, SC: 0.792 }` pinta por intensidade (coroplético), com `unidade`.
- `marcadores`: `[{ lon, lat, rotulo, texto?, cor? }]`.
- `rotas`: `[{ pontos: [[lon, lat], ...], rotulo?, cor?, texto? }]` (setas tracejadas).
- `areas`: `[{ pontos: [[lon, lat], ...], rotulo?, cor?, texto? }]` para fronteiras de época (impérios, capitanias).
- `rotulosRegioes`: escreve a sigla em cada estado.

As fronteiras são as atuais: para mapas de época, use `areas` e avise na `legenda`.

## Português

| Componente | Para quê | Props principais |
| --- | --- | --- |
| `AnaliseSintatica` | frase com termos coloridos por função; modo desafio | `partes`: `{ texto, funcao?, nota? }` (sem `funcao` = pontuação), `desafio` |

Funções: `sujeito`, `verbo`, `predicado`, `objeto-direto`, `objeto-indireto`,
`predicativo-sujeito`, `predicativo-objeto`, `adjunto-adverbial`, `adjunto-adnominal`,
`complemento-nominal`, `agente-passiva`, `aposto`, `vocativo`, `conjuncao`, `oracao`.

## Todas as matérias

| Componente | Para quê | Props principais |
| --- | --- | --- |
| `Cartoes` | cartões de memorização no fim da aula (vira em 3D; modo "um por um" repete os esquecidos) | `itens`: `{ frente, verso }` |
| `ImagemComPontos` | foto ou esquema com pontos numerados clicáveis | `src`, `alt`, `credito`, `pontos`: `{ x, y, titulo, texto? }` (x e y em % da imagem) |
| `Comparar` | duas imagens com divisória arrastável (antes/depois) | `antes`, `depois`, `rotuloAntes`, `rotuloDepois`, `alt`, `credito` |
| `MiniQuiz`, `Destaque`, `Exemplo`, `Figura`, `Resumo` | blocos de texto da etapa 2 | ver `content/README.md` |
