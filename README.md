# Helper

Assistente pessoal que corre inteiramente no navegador: tempo, horas e fusos
horários, manchetes em direto, câmbios, criptomoedas, qualidade do ar, desporto,
lançamentos de jogos, agenda, tarefas, notas, finanças pessoais e ferramentas com
IA num só sítio.

Não tem servidor nem base de dados. Tudo o que escreves fica guardado no
`localStorage` do teu navegador, no teu aparelho.

## Estrutura

```
index.html                    Página única (HTML)
manifest.webmanifest          Metadados da app instalável
sw.js                         Service worker (funcionar offline)
robots.txt                    Regras para motores de busca
README.md                     Estas instruções
assets/css/style.css          Estilos base
assets/css/melhorias.css      Acabamentos de interface e componentes novos
assets/css/novidades.css      Estilos do tradutor, RSS, IMC, imagens, finanças e cripto
assets/css/minigames.css      Estilos da aba de minigames e do botão arcade
assets/js/app.js              Lógica principal (dados, separadores, agenda, ferramentas)
assets/js/extras.js           Foco, água, humor, exportar .ics e atalhos
assets/js/dados.js            Notícias por tema, câmbios e cripto em direto (com cache)
assets/js/ferramentas.js      Câmbio, contador de texto com IA, datas e código QR
assets/js/novidades.js        Tradutor, dicionário, RSS, IMC, imagens, ar e voz
assets/js/financas.js         Receitas, despesas, saldo e exportação CSV
assets/js/minigames.js        Onze jogos do Arcade, com boneco Helper, quiz gerado ao vivo e luta com especial
assets/js/router.js           Liga os separadores ao URL (#tempo, #mundo, #noticias:jogos, #mini:fight) + instalação
assets/js/ui.js               Mapa de separadores, cartões essenciais e grupos em Ferramentas
assets/img/favicon.svg        Ícone
```

## Funcionalidades recentes (v16)

- **Começo genérico:** o Helper já não traz dispositivos, equipa ou localidade
  predefinidos como se fossem teus. Abre em Lisboa, sem equipa favorita e com a
  lista de dispositivos vazia; cada visitante adiciona o que quiser e fica
  guardado só no seu aparelho. As frases do Omni X continuam iguais para todos.
- **Horas pelo mundo:** novo separador «Horas» com a hora local, relógios de
  vários países e cidades, diferença para a tua hora, indicador UTC, pesquisa
  tolerante a acentos que também marca as cidades já adicionadas e um conversor
  de data e hora entre fusos. As cidades escolhidas ficam guardadas só neste
  aparelho. Tudo é calculado com o `Intl.DateTimeFormat` do navegador, sem
  pedidos externos.
- **Mapa do site com imagens:** o botão «Tudo», ao lado dos separadores, abre um
  mapa com todos os sítios do Helper, cada um com uma imagem. As ilustrações são
  SVG locais, por isso aparecem mesmo sem internet. Os cartões do Início e os
  banners dos separadores também ganharam imagens. Os atalhos ficam neste mapa,
  para o Início mostrar apenas o resumo do dia.
- **Interface menos carregada:** o Início mostra primeiro o essencial (tempo,
  agenda, notícia em destaque, desporto e mercados) e esconde o resto atrás de
  «Ver todos os cartões». A nota sobre dados antigos ficou recolhida, os
  separadores estão agrupados por tema e as Ferramentas têm filtros por
  categoria (Dia a dia, Bem-estar, Texto e dados, Utilidades e Mercados).
- **Pesquisa global mais completa:** além de notícias, jogos, equipas e
  dispositivos, passa a encontrar cidades e fusos horários.
- **Desporto sem destaques artificiais:** o Sporting da Covilhã aparece como
  qualquer outra equipa pequena na pesquisa, sem lugar especial no cabeçalho.
- **Arcade mais completo:** «Jogo surpresa», «Os meus recordes» com todos os
  recordes do aparelho e botão para os limpar. São onze jogos: Corrida, Luta,
  Serpente, Memória, Pedra papel e tesoura, Reação, Quiz, Adivinha, Simon,
  Espaço e Dados.
- **Guardados pesquisáveis:** procura e ordena os guardados por data, título
  ou tipo, sem perder o texto da pesquisa enquanto escreves.
- **A tua semana copiável:** botão «Copiar resumo» junto do resumo semanal.
- **Notícias lidas:** podes marcar manchetes como lidas; as já lidas ficam
  atenuadas e há uma contagem de por ler.
- **Histórico local:** códigos QR e palavras procuradas no dicionário ficam
  disponíveis como atalhos, só neste aparelho.
- **Desporto:** filtro «Só a minha equipa» para ver apenas resultados e jogos
  da equipa escolhida.
- **Cópia de segurança:** aviso quando nunca fizeste uma cópia ou quando a
  última tem mais de 30 dias; a cópia nota a data atual.
- **Dados honestos:** nota discreta, que podes abrir, a avisar que as listas de
  lançamentos, lives e ofertas são de outubro de 2026; o tempo é carregado em
  todas as condições e os dados antigos são apresentados como referência, não
  como novidade.
- **Acessibilidade e estabilidade:** diálogos com foco preso, Esc e devolução
  do foco; separadores com `tabindex` correto; botão «voltar» do navegador a
  funcionar entre separadores; proteção contra URLs de hash inválidos; som do
  temporizador com reserva para navegadores antigos; cópia de segurança com
  mensagem própria quando o aparelho não tem espaço.

## Funcionalidades anteriores (v11–v6)

- **Boneco Helper redesenhado:** robô redondo com órbita giratória, antena
  luminosa, viseira com olhos brilhantes, sorriso e núcleo — igual ao orb do
  topo do site. Aparece na corrida, na luta e na defesa espacial.
- **Gráficos ainda melhores:** céu com sol e linhas de velocidade na corrida,
  serpente com comida pulsante e cabeça com viseira, arena nocturna com luzes e
  público na luta, avatares do Helper e do rival no pedra/papel/tesoura, barra
  de calor no «adivinha» e dados com animação de aterragem.
- **Luta do Helper melhorada:** contagem decrescente, cronómetro de 60 segundos,
  barras de vida com dano residual, barra de especial, combos, ecrã a tremer e
  ataques especiais com anéis de impacto. O rival aproxima-se, ataca e defende.
- **Quiz gera perguntas enquanto jogas:** em vez de criar as dez de uma vez, o
  jogo sortea cada pergunta no momento em que avanças. No modo misto alterna
  entre perguntas do banco e matemáticas geradas; evita repetições na mesma
  partida e mantém categoria, progresso e explicação.
- **Simon corrigido:** reiniciar já não deixa disparos antigos a mexer nas cores;
  os botões só respondem quando é a vez do jogador; depois de um erro há botão
  «Tentar outra vez» para repetir a mesma ronda.
- **Notícias por país e por tema:** escolhe o país (Portugal, Espanha, França,
  Reino Unido, Alemanha, Itália, Brasil, EUA, Países Baixos, Irlanda, Suíça e Japão)
  e o tema (Geral, País, Mundo, Negócios, Tecnologia, Ciência, Saúde e Desporto).
  Em Portugal, o Observador entra como reserva quando o Google News falha.
- **Tempo com pesquisa:** procura qualquer localidade, vê até oito resultados,
  adiciona-a à lista ou usa «📍 Usar a minha localização». Há 24 localidades
  portuguesas já incluídas, previsão horária, índice UV, vento, humidade, nascer e
  pôr do sol, lua e oito temas visuais (automático, sol, nuvens, chuva, neve,
  trovoada, nevoeiro e noite).
- **Dispositivos:** catálogo com dezenas de modelos populares (telemóveis, tablets,
  consolas, portáteis, routers e outros), pesquisa por nome e filtros por tipo.
  Também podes acrescentar qualquer aparelho à mão.
- **Desporto por país:** escolhe o país e a competição. Resultados, próximos jogos,
  classificação e notícias vêm da ESPN, com gráficos e pesquisa por equipa.
- **Criptomoedas em direto:** BTC, ETH, SOL, XRP, ADA e DOGE em euros, com variação
  de 24 horas (CoinGecko).
- **Qualidade do ar:** índice europeu, PM2,5, PM10, ozono e NO₂ para a localidade
  escolhida no Tempo (Open-Meteo).
- **Novidades:** tradutor (MyMemory), dicionário (Wikcionário), leitor RSS pessoal,
  calculadora de IMC e compressor/redimensionador de imagens.
- **Finanças pessoais:** receitas e despesas por mês, saldo, taxa de poupança,
  despesas por categoria, orçamento mensal com barra de progresso, eliminar
  movimentos e exportar CSV.
- **Saúde e foco:** meta de água configurável, Pomodoro, registo de humor e frases
  Alien X.
- **Entrada por voz:** botão do microfone na pergunta (quando o navegador suporta
  reconhecimento de voz).

## Como atualizar

1. Edita os ficheiros.
2. Abre `sw.js` e muda `const CACHE = 'helper-v16'` para `helper-v17`, etc.
   (só é preciso quando mudares CSS/JS; garante que ninguém fica com ficheiros antigos).
3. Recarrega a página. Não é preciso publicar nem criar conta.

## Como partilhar com um amigo (sem publicar)

O Helper não precisa de servidor: são ficheiros estáticos. Para mostrar a um amigo
sem criar conta nem deixar o site online permanentemente:

1. Sobe um servidor local na pasta do site, por exemplo:
   `python -m http.server 8137 --bind 127.0.0.1`
2. Abre um túnel temporário com o Cloudflare Quick Tunnel:
   `cloudflared tunnel --url http://127.0.0.1:8137 --no-autoupdate`
3. Manda o endereço `https://....trycloudflare.com` que aparecer no terminal.

O endereço muda cada vez que o túnel é reiniciado e só funciona enquanto o teu
computador e o túnel estiverem ligados. Não é preciso domínio, conta nem senha.

Também podes usar o botão «Copiar link desta página» no Início: o link abre
diretamente o separador em que estás.

## Notas técnicas

- **Endereços diretos:** cada separador tem URL próprio — `/#tempo`, `/#mundo`,
  `/#desporto`, `/#noticias:jogos`, `/#ferr`, `/#nov`, `/#fin`, `/#mini:dino`, `/#mini:fight`,
  `/#mini:snake`, `/#mini:mem`, `/#mini:rps`, `/#mini:react`, `/#mini:quiz`,
  `/#mini:guess`, `/#mini:simon`, `/#mini:space` e `/#mini:dice`.
  Dá para partilhar e usar o botão «voltar».
- **Dados em direto:** as manchetes vêm do Google News (por país e tema), com o
  Observador como reserva em Portugal; os resultados, a classificação e as notícias de
  futebol vêm da ESPN; o tempo, a qualidade do ar e a geocodificação vêm da Open-Meteo;
  os câmbios do open.er-api.com e as criptomoedas do CoinGecko. Ficam em cache no
  aparelho e há um botão «Atualizar» em cada sítio. Sem ligação, mostram-se os últimos
  dados guardados. O serviço das notícias pode limitar pedidos (429); nesse caso,
  espera um minuto e atualiza.
- **IA:** o Helper usa primeiro o Pollinations (gratuito, sem conta). O Puter só entra
  como reserva se já estiver carregado, para não abrir um pedido de login.
- **APIs externas:** Open-Meteo (tempo, qualidade do ar e pesquisa de localidades),
  BigDataCloud (localização atual), ESPN (desporto), rss2json (notícias e RSS),
  open.er-api.com (câmbios), CoinGecko (cripto), MyMemory (tradução), Wikcionário
  (dicionário), Pollinations (IA), Wikipedia (imagens) e api.qrserver.com (códigos QR).
  Sem chaves e sem conta.
- **Privacidade:** não há analytics nem contas. Os dados nunca saem do aparelho,
  exceto as perguntas que fizeres à IA, o texto que decidires traduzir ou resumir e os
  pedidos de tempo/notícias/câmbios/cripto/ar. As imagens que comprimes nunca saem do
  navegador.
- **Offline:** o service worker `helper-v16` usa rede primeiro e guarda respostas
  como reserva; quando não há ligação, abre a página e os ficheiros já visitados.
- **Sitemap:** cria `sitemap.xml` quando o endereço final estiver definido.
- **Instalação:** em Chrome/Edge/Android dá para "Instalar aplicação"; em iPhone usa
  *Partilhar → Adicionar ao ecrã principal*.
