# Helper 1.0

Um assistente pessoal que corre todo no navegador. Tem tempo, horas pelo mundo, notícias, câmbios, cripto, qualidade do ar, desporto, agenda, tarefas, notas, finanças pessoais, ferramentas com IA e até uns joguinhos. Tudo num só sítio.

Não há servidor, nem base de dados, nem contas. O que escreves fica no `localStorage` do teu navegador, no teu aparelho.

## Onde está online

- **Site:** https://rodrigo164354.github.io/
- **Código:** https://github.com/Rodrigo164354/Rodrigo164354.github.io
- **Descarregar:** https://github.com/Rodrigo164354/Rodrigo164354.github.io/archive/refs/heads/main.zip

O GitHub Pages publica o que está no branch `main`. Cada alteração publicada fica online em um ou dois minutos. O ZIP é gerado automaticamente pelo GitHub e inclui sempre a versão mais recente.

## Descarregar e usar no teu computador

No fim da página há três atalhos: **Abrir online**, **Descarregar o site (.zip)** e **Ver o código no GitHub**. Também estão nas Definições, em «Partilhar com amigos».

1. Descarrega o `.zip` e extrai a pasta.
2. Abre o `index.html` no navegador.
3. Para o modo offline e a instalação como app, serve a pasta com um servidor local simples:

   ```
   python -m http.server 8137
   ```

   Depois abre `http://127.0.0.1:8137/`.

Abrir o ficheiro diretamente (`file://`) funciona para a maior parte do site, mas o service worker, a instalação como app e algumas funções do navegador só ficam disponíveis com o servidor local ou num endereço `https`.

## O que tem

- **Tempo e ar:** pesquisa de localidades, previsão horária, UV, vento, nascer e pôr do sol, lua, qualidade do ar e vários temas visuais.
- **Horas:** relógios de várias cidades, diferença para a tua hora e conversor entre fusos.
- **Notícias:** por país e por tema, com opção de marcar como lidas e leitor RSS pessoal.
- **Desporto:** resultados, próximos jogos, classificações e notícias por país e competição.
- **Mercados:** câmbios e criptomoedas em euros, com variação de 24 horas.
- **Organização:** agenda (com exportação `.ics`), tarefas, notas, foco (Pomodoro), água e humor.
- **Finanças:** receitas, despesas, saldo, orçamento mensal e exportação CSV.
- **Ferramentas:** tradutor, dicionário, contador de texto com IA, IMC, códigos QR e compressor de imagens.
- **Arcade:** onze jogos, entre eles Corrida, Luta, Serpente, Quiz e Espaço, com o boneco Helper e recordes guardados no aparelho.
- **Extras:** pesquisa global, voz na pergunta à IA, cópia de segurança e instalação como app.

O Helper começa sem nada teu: abre em Lisboa, sem equipa favorita e sem dispositivos. Tu é que escolhes o que quiseres.

## Estrutura

```
index.html               Página única
manifest.webmanifest     Metadados da app instalável
sw.js                    Service worker (funciona offline)
robots.txt               Regras para motores de busca
assets/css/              Estilos
assets/js/               Lógica (app, dados, ferramentas, finanças, minigames, router, ui…)
assets/img/favicon.svg   Ícone
```

## Endereços diretos

Cada separador tem o seu próprio URL, por isso podes partilhá-lo e usar o botão «voltar»: `/#tempo`, `/#mundo`, `/#desporto`, `/#noticias:jogos`, `/#ferr`, `/#nov`, `/#fin`, `/#mini:fight`, `/#mini:quiz`, etc.

## Como atualizar

### Neste computador

1. Edita os ficheiros.
2. Se mexeste em CSS ou JS, muda a versão em `sw.js` (por exemplo, de `helper-v16` para `helper-v17`) para ninguém ficar com ficheiros antigos.
3. Recarrega a página com `Ctrl+F5`.

### No site publicado

Envia os ficheiros alterados para o repositório, no branch `main`. O GitHub Pages reconstrói o site sozinho; não é preciso servidor próprio nem novo alojamento. Para mudanças em CSS ou JS, sobe também a versão do `sw.js` para os visitantes receberem os ficheiros novos.

## Mostrar a um amigo sem publicar

1. Na pasta do site, abre um servidor local:
   `python -m http.server 8137 --bind 127.0.0.1`
2. Abre um túnel temporário:
   `cloudflared tunnel --url http://127.0.0.1:8137 --no-autoupdate`
3. Envia o endereço `https://....trycloudflare.com` que aparecer no terminal.

O endereço muda sempre que reinicias o túnel e só funciona enquanto o teu computador estiver ligado. Como o site já está no GitHub Pages, o mais simples é enviares o link `https://rodrigo164354.github.io/`.

## Serviços externos

Não são precisas chaves nem contas:

| Para quê | Serviço |
|---|---|
| Tempo, ar e localidades | Open-Meteo |
| Localização atual | BigDataCloud |
| Notícias e RSS | Google News, Observador (reserva em PT), rss2json |
| Desporto | ESPN |
| Câmbios | open.er-api.com |
| Cripto | CoinGecko |
| Tradução e dicionário | MyMemory, Wikcionário |
| IA | Pollinations (o Puter só entra como reserva) |
| Imagens e QR | Wikipedia, api.qrserver.com |

Os dados ficam em cache no aparelho e, sem ligação, aparecem os últimos que foram guardados. Se as notícias devolverem erro 429, espera um minuto e atualiza.

## Privacidade

Não há analytics nem contas. Os teus dados não saem do aparelho, exceto as perguntas à IA, o texto que mandares traduzir ou resumir e os pedidos de tempo, notícias, câmbios, cripto e ar. As imagens que comprimes nunca saem do aparelho.

> As listas de lançamentos, lives e ofertas são de outubro de 2026, por isso devem ser vistas como referência.

## Notas técnicas

- **Offline:** o service worker `helper-v17` usa rede primeiro e guarda respostas como reserva; quando não há ligação, abre a página e os ficheiros já visitados.
- **Sitemap:** cria `sitemap.xml` quando o endereço final estiver definido.
- **Instalação:** em Chrome/Edge/Android dá para «Instalar aplicação»; em iPhone usa *Partilhar → Adicionar ao ecrã principal*.
