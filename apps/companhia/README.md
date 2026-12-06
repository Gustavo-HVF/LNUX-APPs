# WEBC (web chat)

O **WEBC** (antes chamado Companhia) é o lugar para **jogar com outras pessoas** em salas, pelo link: cada um com a sua
personagem VRoid (`.vrm`), andando pelos mapas, conversando por texto, com vídeos numa tela e luz calculada por raios.
É um site: a tela de entrar, o **início**, a **loja** (mapas, personagens e animações, com #, curtidas e downloads),
a página **Sala** (a lista de salas) e o **perfil** (capa, foto, bio, salvos e amigos), em **português, inglês e
japonês** e com os **temas do VLC-Web**.

O WEBC também conversa com personagens **Live2D** (o mesmo tipo de modelo que o **VTube Studio** usa) ou **VRoid**: ela
responde num chat (com uma IA na nuvem, uma IA local ou o motor local, sem IA), **fala** com a voz que você escolher,
**reage com o rosto e o corpo** ao que diz, **sente os toques** (cafuné, cutucar, puxar a orelha, cócegas) e
**lembra** de você, porque as conversas ficam guardadas no próprio aparelho.

**O chat bot e o jogo são separados.** O **chat bot** (o quadrado *Chat bot* no início, ou o modo conversa) é só a
personagem: conversa, voz, memória, toques, expressões, roupas e o menu **Movimento** (captura e pacotes de
movimento, esqueleto). **Andar pelos cenários, voar, as salas, a loja e os itens são do jogo** (o site): no chat bot
eles não aparecem, e um mapa solto no palco vai para a página Conversão (de onde segue para as salas).

A **IA** tem a página dela no site (**IA**, no alto, com a estrela e uma bolinha verde quando há uma ligada, e a faixa
da IA no início): o **Gemini vem primeiro** (a chave é grátis): *1. Pegue a chave* (o link abre a página de chaves),
*2. Cole a chave*, **Conectar e testar** — a chave é guardada, o Gemini vira a IA da conversa e uma pergunta curtinha
confere que funciona. Também ChatGPT, Claude, Groq, OpenRouter, Ollama (no aparelho) e os outros. No chat bot, o
selo da IA no alto da conversa é um botão que abre a mesma página, e sem IA aparece o aviso **Conecte uma IA**.

No jogo, as personagens VRoid têm ainda **cenários** para andar
(W A S D, Espaço pula), com **luz e sombras realistas** (dá para desligar; hora do dia, exposição e tom), as **luzes do mapa** acesas de verdade, a **luz calculada por raios** (ray tracing), um **conversor de mapas** para `.glb`
(inclusive `.blend`, do Blender) e **ajuste do esqueleto**. Avatares do **Unity / VRChat** (`.unitypackage`,
`.fbx`) são convertidos para `.vrm` ao importar. Personagens do **Blender** (`.blend`, sozinho ou num ZIP com as texturas) também viram `.vrm`, sem
precisar do Blender instalado: com a armadura, os ossos vêm dela; sem a armadura (muitos modelos do Sketchfab vêm assim, só
com os grupos de vértices), o esqueleto é refeito pelos grupos (cada junta onde o grupo do osso encontra o do pai, a
hierarquia pelos nomes); os pesos, as formas do rosto (shape keys) e as texturas (do Principled, do Diffuse, da Emissão...)
vêm junto, e a pose vira a pose em T. Use a página **Conversão** (no início do site, ou *Personagem › Conversão* no modo conversa). Um `.blend` sem armadura
e sem grupos não tem como dobrar: no Blender, Ctrl+P › Com pesos automáticos.

O servidor pode publicar **só o WEBC**, sem os outros apps e sem a ponte para quem vem de fora. Só HTML, CSS e
JavaScript, como os outros apps do LNUX-APPs; o código continua na pasta `apps/companhia/` (o id do app é
`companhia`). Com a **ponte local** (abrindo pelo LNUX), as chaves das IAs ficam guardadas no aparelho, as IAs e
vozes locais funcionam sem configurar nada no navegador e a memória pode ter uma cópia numa pasta do aparelho. Nada
disso aparece para quem joga: o site não fala do LNUX nem do aparelho que serve as salas.

## Primeiros passos

1. **Importe uma personagem**: *Personagem › Importar ZIP* (ou *Importar pasta*, ou arraste o ZIP para a tela).
   Vale qualquer modelo Live2D **Cubism 3 ou 4** (`.model3.json` + `.moc3` + texturas). Dos modelos do VTube
   Studio, o WEBC aproveita também o `.vtube.json`: os **atalhos de expressão** (viram botões embaixo da
   personagem), o **movimento parado**, o **ícone** e a ligação dos parâmetros extras (sorriso nos olhos, boca
   de lado, bochecha inflada...). Para **trocar de personagem**, *Personagem › Trocar* (cada uma tem a própria
   conversa e memória).
2. **Converse.** Sem configurar nada, o **motor local** responde o básico (cumprimentos, "que horas são",
   "qual meu nome"...) sem gastar nada. Para uma conversa de verdade, ligue uma IA em *IA › Provedores*.
3. **Voz**: *Voz › Configurar*. O 🎤 ao lado da caixa de texto escuta você; **Mãos livres** abre o microfone
   sozinho depois que ela fala, então dá para conversar só por voz.

## O site do WEBC

Ao abrir, aparece a **tela de entrar**: a arte de fundo e, no meio, o cartão preto com o logo do WEBC, o e-mail, a
senha, **Entrar**, *Esqueci a senha*, "ou" e **Criar conta** (o código que chega por e-mail também é digitado no
próprio cartão). Embaixo, **Jogar sem conta** (quando o servidor deixa) e os três idiomas. Quem já entrou neste
navegador vai direto para o início. Até o modo ser escolhido, só aparece o logo do WEBC (o layout do chat bot não
pisca na tela).

- **O nome**: todo mundo entra com um nome. Com conta, é o da conta; **Jogar sem conta** pede o nome no próprio
  cartão (e ele fica guardado; dá para trocar no menu da conta, *Trocar o meu nome*). Quem chega por um link de sala
  (`#sala=`) e já tem o nome guardado entra direto; os outros passam pela tela de entrar.

- **Início**: três cartões grandes — **Loja**, **Sala** e **Perfil** —, a **faixa da IA** e, embaixo, quadrados
  menores: **Chat bot** (conversar com a personagem), **Criar**, **Editor**, **Conversão**, **Novidades** e **Widgets**.
  Tudo entra com **animação**: os cartões e os quadrados surgem um depois do outro, o título de cada página entra
  deslizando, a marca do alto desliza até a página aberta e os painéis da Conversão, do Editor e da IA trocam
  deslizando (com "menos movimento" no aparelho ou nas Opções, nada se mexe). No alto, sempre: o logo (volta ao início), as páginas, a
  **paleta** (os temas), o **idioma** e a conta (o nome e a foto; um clique abre o menu com *Meu perfil*, *Sair da
  conta* e *Conversar com a personagem*).
- **Widgets**: a pessoa escolhe o que fica no seu início — relógio, salas abertas, novos na loja, amigos, meus salvos
  e um bloco de notas. ✕ tira, as setas mudam a ordem; ficam guardados neste navegador (`js/widgets.js`).
- **Novidades**: o que chegou na loja, as salas novas e o que mudou no WEBC.
- **Loja** e **Sala**: o mesmo molde — o título grande à esquerda e, à direita, **cinco bolinhas pretas**, cada uma
  com um desenho; passando o mouse, a bolinha se estica e diz o nome. Na Loja: **Pesquisar** (a lupa vira a caixa de
  texto), **Categoria** (personagens, mapas ou animações), **Filtro** (a ordem, os salvos e os #), **Sketchfab** e
  **Publicar**. Na Sala: **Pesquisar**, **Filtro**, **Sua personagem** (com que você entra), **Entrar pelo link** (de
  uma sala privada) e **Criar sala** (o nome vem da tela de entrar). Embaixo, os **cartões altos**: a imagem (a
  personagem, o mapa ou a miniatura da sala) ocupa o cartão e o **nome** fica no canto de baixo, à esquerda; no alto,
  as curtidas e os downloads (na loja) ou quantas pessoas e o cadeado (na sala). Na sala, um clique no cartão entra.
- **Perfil**: a **capa** (o banner) e a **foto** redonda em cima; descendo, a **bio**, os **salvos** (os mapas,
  personagens e animações que a pessoa salvou na loja) e os **amigos**. No seu perfil, *Editar perfil* e os pedidos
  de amizade; no dos outros, *Adicionar amigo* (pedido → aceitar → amigos; dá para desfazer).
- **Criar** (o Estúdio de itens, `js/estudio-itens.js`; ver [`docs/estudio-de-itens.md`](../../docs/estudio-de-itens.md)):
  monte objetos que a personagem carrega e usa — lanternas, armas de bolha, varinhas, tochas, chapéus, mochilas.
  - **Partes**: 8 formas prontas (cubo, esfera, cilindro, cone, cápsula, toro, plano, anel), **modelo 3D** (`.glb`,
    `.gltf`, `.fbx`, `.obj`, ZIP; as animações do arquivo tocam ao usar), **luz** (lanterna com cone, lâmpada, tocha que
    pisca: luz de verdade, que ilumina o mapa e faz sombra), **partículas** (fumaça, faíscas, fogo, neve, bolhas,
    confete, estrelas, magia) e **lançador de projéteis** (pistola, laser, bolhas, fogos, bola de neve: velocidade,
    gravidade, cadência, dispersão, quiques, rastro, faíscas no impacto, clarão no cano).
  - **Edição**: arrastar para mover, girar ou mudar o tamanho (livre ou num eixo, com grade de 1 cm e 15°), valores
    exatos, duplicar, apagar, espelhar, centralizar, pôr no chão, renomear, esconder, mudar a ordem, cor, metal,
    rugosidade, brilho, opacidade, aramado, faces chapadas, textura de uma imagem, desfazer e refazer, atalhos (W, E, R,
    X/Y/Z, F, Del, Ctrl+D, Ctrl+Z, Ctrl+Y), **Testar** (usar o item contra uma parede), foto automática, exportar e
    importar o `.glb`.
  - **Encaixe no corpo**: mão direita ou esquerda, cabeça, peito, costas, quadril ou pés, com a **mão do Y Bot** fechada
    em volta do cabo (a parte azul é onde ele fica) e o **Y Bot inteiro** para acertar. Quem baixa recebe o item no lugar que quem
    criou deixou; em *Opções › Itens › Ajustar no meu corpo*, cada pessoa ajusta o dela (fica guardado no aparelho e
    os outros na sala veem no lugar novo).
  - **Guardar e publicar**: os itens ficam em *Meus itens* (no aparelho); *Publicar na loja* põe na categoria
    **Itens**. Um item é um `.glb` com a ficha dentro; ao abrir, a ficha é conferida e limitada (2.000 partículas,
    80 projéteis, 4 luzes, 64 partes, 25 MB), porque o item dos outros é dado, nunca código.
- **No jogo, os itens**: *Opções › Itens* (Segurar, Guardar, Usar, Ajustar no meu corpo). Com o item na mão, a mão
  fecha no cabo; **E** usa (segurando, o lançador dispara sem parar, e o braço aponta para a frente), **G** esconde e
  mostra. Com um lançador aparece a mira no meio da tela, e o tiro vai para onde a câmera aponta; os projéteis batem
  no cenário e nas pessoas (só o efeito). Na sala, o arquivo do item vai uma vez para os outros, e eles veem o item,
  as luzes, os tiros e as partículas.
- **Pesquisar por alguém**: a lupa no alto abre um cartão preto à direita, com "pesquisa por alguém" e uma linha
  embaixo. Digitando parte do nome (sem diferença de acentos e maiúsculas), aparecem as contas: a **foto redonda** e o
  **nome**. Um clique abre o perfil da pessoa; o botão redondo ao lado manda o pedido de amizade (ou aceita o dela).
- **Transições**: cada troca de página (entrar numa sala, ir ao perfil, à loja) tem uma transição; e ao entrar numa
  sala aparece a **tela de carregamento** (o logo, o nome da sala e o que está acontecendo: procurando a sala,
  baixando o mapa, preparando a personagem). Com "reduzir movimento" no sistema, as animações somem.
- **Dentro da sala**, o site some e fica o jogo; o logo do WEBC no alto leva ao site, e uma faixa lembra a sala com
  **Voltar à sala**.

### A tela do jogo

Com a personagem, a tela é só o jogo (`js/jogo.js`):

- **No alto**, uma barra com o logo do WEBC (volta ao site), o nome da sala e o **☰**, que abre a janela **Opções**
  (o **Esc** também abre e fecha).
- **Embaixo, no meio**, as **expressões da personagem**, de 1 a 9: feliz, rindo, surpresa, apaixonada, triste, brava,
  acenar, piscadinha e pensativa. Um clique ou a **tecla do número** liga a expressão (a mesma de novo desliga; depois
  de uns segundos ela volta ao normal sozinha), e os outros na sala veem. Os desenhos são próprios (SVG, sem emoji).
- **No canto**, o **bate-papo** (abre e fecha a conversa da sala por cima do jogo; um número mostra as mensagens novas;
  Enter abre, Esc fecha), o **vídeo numa tela** e o **menu de ações** (tecla **B**): o anel com as animações do VRChat
  convertidas — sentar, deitar, se abaixar, emotes (veja "Animações do VRChat e o menu de ações") — e o
  **companheiro** (tecla **N**: o bot que anda com você no mapa; veja "Companheiro").
- **Câmeras** (a tecla **F** troca, ou *Opções › Câmera*):
  - **Terceira pessoa**: atrás da personagem, com a distância, a altura e o lado da câmera ajustáveis.
  - **No ombro**: a câmera ao lado do ombro (a tecla **Q** liga e troca o lado), com quanto afastar e a distância.
  - **Primeira pessoa**: a câmera nos olhos. A cabeça some só para quem joga, então, olhando para baixo, aparecem as
    pernas e os pés. Olhando para cima e para baixo, a cabeça da personagem acompanha (e os outros na sala veem). Nos
    movimentos grandes (um mortal, uma dança, o boneco de pano), a câmera segue o giro da cabeça. O campo de visão é
    ajustável.
- **Boneco de pano** (*ragdoll*): a tecla **R** (ou *Opções › Controle*) faz a personagem cair mole, com o corpo solto,
  batendo no cenário; **R** de novo, ou andar, levanta. Despencar de muito alto (uns 6 m) também derruba (dá para
  desligar). Os outros na sala veem o corpo caído. O corpo **bate nele mesmo** (cápsulas em cada parte: o braço não
  entra no peito, as pernas não se cruzam por dentro) e **quem passa por cima arrasta** o corpo caído, na direção e
  na velocidade em que andava (sem botão de chutar: é só andar contra ele).
- **Plantas que dobram**: grama, folhas, heras, flores e arbustos não seguram mais ninguém. Elas **balançam com o
  vento e se afastam de quem passa** (você e as pessoas da sala), mais na ponta do que na base. Vale para qualquer
  mapa: numa cena do Unity, só o que tinha colisor sólido segura; nos outros (`.glb`, `.fbx`, `.blend`...), uma peça
  é planta pelo nome (dela, de um pai ou do material: *grass*, *grama*, *leaf*, *folha*, *ivy*, *flower*, *bush*,
  *fern*, *vine*...) ou por ser pequena e de material recortado (capim e folhas feitos com imagem). Grades, cercas,
  vasos e troncos continuam sólidos.
- **Objetos com física**: num mundo do Unity, o que tinha **Rigidbody** cai, rola, quica (o material de física do
  Unity diz quanto) e **é empurrado por quem anda contra** (uma bola baixa é chutada). O que tinha o **VRC Pickup** do
  VRChat **dá para pegar**: **E** perto dele pega, **E** de novo põe na frente, **segurar E e soltar** joga (mais forte
  quanto mais tempo segurou); no celular, o botão da mão. Com um item da mochila na mão, o E continua sendo do item.
  Na sala, quem pegou ou mexeu num objeto manda onde ele está, e todos veem igual.
- **Ninguém atravessa ninguém**: as personagens da sala são sólidas. Quem anda contra outra pessoa para encostado (ou
  desliza em volta dela).
- **Clicar na personagem de alguém** abre **três bolinhas** em cima dela (do alto para o lado): **Adicionar amigo**,
  **Ver perfil** e **Chat privado**. São brancas com a borda preta e mostram um desenho; passando o mouse (ou com o
  foco do teclado), a bolinha se estica e diz o nome da opção (no celular, os nomes já aparecem). Quem joga sem conta
  não tem perfil nem amigos (essas duas ficam apagadas). Esc ou um clique fora fecha.
- **Chat privado**: a outra pessoa recebe o pedido ("… quer conversar no privado", Aceitar ou Recusar). Aceito, abre
  uma janelinha embaixo à direita para cada conversa (minimizar e fechar no alto); as mensagens chegam só às duas
  pessoas, sem balão em cima da personagem e fora do bate-papo da sala. Fechar (ou sair da sala) encerra a conversa.
- **Opções** (o ☰ ou o **Esc**): no computador, as categorias numa coluna à esquerda e a escolhida à direita (abre na
  última vista); no celular, os quadrados das categorias e, tocando num, a categoria, com o voltar (o Esc volta aos
  quadrados). Onze categorias em quatro grupos:
  - **Jogo**
    - **Personagem**: trocar e importar personagem, roupas, captura de movimento, pacotes de movimento, ajustar
      esqueleto, exportar e apagar.
    - **Sala**: salas, o link, quem está na sala, as opções da sala, o cenário, voar, o vídeo, sair e fechar.
    - **Bate-papo**: abrir, os balões com as mensagens em cima das personagens, o aviso das mensagens novas e o
      tamanho do texto.
  - **Você**
    - **Conta**: entrar, criar conta, meu perfil, editar o perfil, trocar o nome (sem conta), sair e, no aparelho do
      servidor, as contas e o e-mail.
    - **Aparência**: o tema e o idioma.
    - **Acessibilidade**: tamanho da interface (normal, grande, maior), alto contraste, reduzir animações, mostrar os
      números das expressões e a **opacidade do menu e das opções** (100% a 40%: o fundo fica translúcido e dá para
      ver o jogo atrás; o texto continua inteiro).
  - **Ajustes**
    - **Gráfico**: a resolução do desenho (50%, 75%, 100%), luz e sombras realistas, sombras, as luzes do mapa, a
      qualidade das texturas, o fundo, a foto e a tela cheia.
    - **Som**: o volume dos vídeos da sala, silenciar o meu vídeo e ouvir os dos outros.
    - **Câmera**: a sensibilidade, inverter (para cima e para baixo) e a distância.
    - **Controle**: a velocidade ao andar e os pés no chão (IK).
    - **Teclado**: todas as teclas.
  - **Ajuda**: como jogar, atalhos e créditos.

  As cores vêm do tema (no do WEBC, preto, branco e vermelho nas expressões).
- **Temas**: a paleta abre a galeria com o tema do **WEBC** (preto e branco, como o mockup) e os **mesmos temas do
  VLC-Web** (31: escuro, claro, vidro, Frutiger Aero, Synthwave, Cyberpunk, pixel, Sakura, Nord, Drácula, Retrô 95,
  Steampunk...), com as cores, os fundos, os efeitos e as fontes deles (`temas/vlc-web-temas.css`). O tema fica
  guardado neste navegador.
- **Idiomas**: **português, English e 日本語**, oficiais. Na primeira vez vem do navegador (outro idioma: inglês);
  trocar (na tela de entrar ou no 🌐 do alto) traduz a página na hora, sem recarregar, e fica guardado. O dicionário
  fica em `js/textos.js` (cada texto em português → inglês e japonês); `js/idiomas.js` traduz sozinho o que aparece
  na tela (textos, `placeholder`, `title`, `aria-label`) e deixa como está o que as pessoas escrevem (nomes, bios,
  mensagens). Os e-mails do código também saem no idioma da pessoa.
- **Teclado e toque**: o **Tab** mostra sempre onde está o foco (um anel da cor de destaque); os menus do alto (idioma
  e você) andam com as **setas**, a paleta de temas também, e o **Esc** fecha e volta ao botão. As janelas e as Opções
  do jogo prendem o Tab dentro delas; no jogo, o **Enter** num botão com o foco aperta o botão (sem foco, abre o
  bate-papo). No celular (tela de toque), os botões ficam com pelo menos 40–44 px para o dedo.
- **Endereços**: `#modo=jogar` (sem a tela de entrar, para quem já tem o nome ou a conta), `#pagina=loja|sala|perfil|novidades` (abre direto na página),
  `#sala=código` (o link de uma sala) e `#modo=conversa` (o chat bot).

Neste modo **não há chat bot nem nenhuma função de IA**: somem os menus Conversa, IA e Voz, a memória, as respostas
da personagem e os toques com reação; quem fala são as pessoas, num bate-papo por texto. *Conversar com a
personagem* (no menu da conta) abre o chat bot, como descrito no resto deste guia; *Ajuda › Trocar de modo* volta à
tela de entrar.

### Salas

A página **Sala** lista as salas deste servidor (como a lista de servidores de um jogo): a miniatura do
cenário, o nome, a descrição, quem criou, quantas pessoas estão e cabem (👥 2/8), um 🔒 nas que têm senha e
"Cheia" nas lotadas. Ela se atualiza sozinha. Em cima ficam o **seu nome** e a **sua personagem** (uma das suas,
`.vrm`, ZIP ou avatar do Unity; uma da loja, com 🛍️; ou, sem escolher nenhuma, o **Y Bot**).

- **Entrar**: um clique na sala (pede a senha, se tiver). Uma sala **privada** não aparece na lista: entra quem
  tiver o link, que abre o WEBC já com ela em destaque ("A sala do seu link"); dá também para colar o link.
- **Criar** (＋ Criar sala): **não precisa da ponte**. Pelo link isolado (veja "Site publicado só com o
  WEBC"), quem chega cria a sala dele, se o dono do servidor deixar: ele vê na lista a opção *Deixar quem
  entra pelo link criar salas* (ligada por padrão). As opções:
  - **nome** e **descrição**;
  - **pública** (aparece na lista) ou **privada** (só com o link);
  - **senha** (opcional);
  - **quantas pessoas** cabem (de 2 a 16);
  - **bate-papo** por texto, ligado ou não;
  - **quem pode pôr vídeos na tela**: todos (padrão) ou só quem criou;
  - o **cenário**: o chão simples, um dos seus (*Movimento › Cenário*) ou um **mundo da loja**, com a prévia em
    3D antes de escolher. A miniatura da sala na lista é tirada dessa prévia.
- **Depois de criar**, aparece o link da sala para mandar. Quem criou continua dona dela neste navegador:
  *Sala › Opções da sala* muda tudo (inclusive tirar a senha ou fechar o bate-papo, que trava a caixa de texto de
  todos), *Trocar o cenário da sala* (também pelos mundos da loja), *Ajustar o cenário da sala* (tamanho, posição e
  onde se nasce, para todos), *Voar* (só quem criou atravessa as paredes) e *Fechar a sala para todos*.
- **Na sala**: cada pessoa anda com a própria personagem (W A S D, Shift, Espaço). Os outros veem você andar,
  correr, pular, **acenar** e mudar de **expressão** (os botões 👋 😀 😂 😮 😢 😠 😐) e, com a captura de movimento
  ligada, mexer os braços, as mãos e o rosto. O **bate-papo** aparece na conversa e num balão em cima da cabeça.
- **Internet instável**: uma troca com o servidor que fica sem resposta não trava a sala; depois de 10 segundos ela
  desiste e tenta de novo. Sair cancela o que ainda estava a caminho, então dá para sair e entrar de novo na hora.
- **Personagens dos outros**: cada um aparece com a personagem que escolheu (o `.vrm` passa pelo servidor da sala uma
  vez, sem limite de tamanho). Enquanto ela não chega, aparece um boneco simples. Você não precisa ter a personagem
  dos outros, nem eles a sua: ela vai junto ao entrar. Quem entra **sem escolher personagem** aparece como o
  **Y Bot** (o boneco do Mixamo, em `padrao/ybot.vrm`): cada aparelho abre o seu, então ele não passa pelo servidor,
  e o tamanho, as peças escondidas e as texturas trocadas valem do mesmo jeito.
- **A aparência vale para todos**: o que você muda na personagem aparece igual para os outros, na hora: o tamanho e as
  proporções (*Movimento › Ajustar esqueleto*: altura, cabeça, braços, mãos, pernas), os braços em descanso, as
  correções dos ossos, as peças de roupa escondidas, as texturas trocadas e a roupa vestida.
- **Para pessoas de fora**: use no LNUX *🧩 Apps Web › 💬 Publicar só o WEBC* (veja "Site publicado só com o
  WEBC", abaixo): o link abre só o WEBC, sem a ponte. A sala fica no servidor do aparelho de quem criou e
  existe enquanto ele estiver ligado. Na rede de casa também dá (`--endereco 0.0.0.0`).
- **Vídeo numa tela**: veja "Vídeo na tela", abaixo.
- Limites: 12 salas abertas no servidor (3 por pessoa, menos o dono) e até 16 pessoas por sala. O cenário e as
  personagens não têm limite de tamanho; só não podem deixar o aparelho do servidor com menos de 300 MB livres. Quem
  some por 45 segundos sai da sala (quem fecha a aba sai na hora); uma sala vazia **fecha sozinha** depois de
  30 segundos (a folga é para quem recarrega a página ou cai e volta). Com um cenário (ou andando), o **céu é do
  mundo**: um degradê próprio, igual em todos os temas — o tema da pessoa só pinta o fundo do retrato da personagem.

### Vídeo na tela

O botão **📺** (embaixo do palco) ou *Sala › Vídeo na tela* põe um vídeo numa **tela dentro do cenário**, na frente
da sua personagem. Serve um link do **YouTube** (vídeo, *shorts*, ao vivo ou playlist; o `t=` do link vale), do
**Vimeo**, da **Twitch** (canal ao vivo ou vídeo) ou de um **arquivo de vídeo** (`.mp4`, `.webm`, `.ogv`, `.mov`).
Outros sites não abrem: a tela só monta o player oficial de cada site, nunca uma página qualquer.

- **A tela**: *🚶 Segue a personagem* (fica sempre depois dela, na direção em que a sua câmera olha, aonde você
  for) ou *📌 Fica parada aqui* (no lugar do cenário onde estava; *↩* traz de volta para a frente dela). Cinco
  tamanhos: pequena (1,2 m), média, grande, cinema e telão (8 m).
- **A barra de controles** (só para quem pôs o vídeo): pausar ou continuar, voltar e pular 10 segundos,
  sincronizar, seguir ou parada, o tamanho, o som, trocar o vídeo e fechar. Com o mouse em cima da tela, os
  cliques vão para o próprio player (no celular, o toque seguinte, por 5 segundos); clique no cenário para voltar a
  andar.
- **Na sala, todos veem**: a tela de cada um aparece para os outros no mesmo lugar e no **mesmo pedaço do vídeo**
  (o servidor guarda quando o vídeo começou ou onde parou, e cada um calcula o ponto pelo relógio do servidor).
  Pausar, pular e continuar valem para todos. Quem entra depois pega o vídeo no ponto em que está. Quem pôs o vídeo
  e sai da sala continua com ele só para si.
- **O som** das telas paradas e das dos outros diminui com a distância. *Sala › Som das telas dos outros* deixa as
  dos outros mudas e *Ver as telas dos outros* as esconde (só para você).
- **Quem pode pôr vídeo**: nas opções da sala, *Quem entra pode pôr vídeos na tela*. Desligado, só quem criou põe; as
  telas dos outros somem na hora.
- Como funciona: os sites de vídeo só deixam tocar pelo player deles, que não pode virar textura do 3D. Então o player
  fica numa camada logo atrás do palco, posta em 3D junto com a câmera, e a cena abre um "furo" onde a tela aparece:
  quem estiver na frente dela (uma personagem, uma parede) aparece por cima, como num lugar de verdade. O vídeo vem
  direto do site dele para cada pessoa (o servidor só guarda o link, o lugar e o relógio). O YouTube abre pelo
  endereço sem cookies (`youtube-nocookie.com`). A Twitch só deixa o player em endereços `https` (como o do túnel).

### Contas e perfil

Dá para jogar sem conta, mas com uma conta você aparece com o **nome, a foto e o perfil** para os outros. Na lista
de salas (ou no menu *Conta*):

- **Criar conta**: nome, idade, e-mail e senha (pelo menos 8 caracteres). Chega por e-mail um **código de 6
  dígitos** (vale 15 minutos); com ele a conta é confirmada e você já entra. Dá para pedir outro código depois de 1
  minuto. A idade mínima é 13 anos (o dono do servidor pode mudar).
- **Entrar** com o e-mail e a senha; **Esqueci a senha** manda um código para criar uma senha nova. Com a conta, o
  nome no jogo é o dela.
- **Meu perfil**: foto e banner (a capa), nome, bio, pronomes, cidade, até 3 links e uma cor; também trocar a senha,
  sair e apagar a conta. Em *Sala › Pessoas na sala*, quem tem conta aparece com a foto, e um clique abre o perfil
  (sem o e-mail e a idade, que só a própria pessoa e o dono veem).
- **Foto e banner, do seu jeito**: ao escolher a imagem, ela abre para arrumar: arraste para posicionar e amplie ou
  reduza (o controle, os botões − e +, a rodinha do mouse ou dois dedos; *Imagem inteira* mostra tudo, *Preencher*
  cobre o quadro). A foto sai em 512 × 512 (com o círculo por cima, como vai aparecer) e o **banner em 750 × 325**. No
  seu perfil, os botões de trocar ficam no próprio banner e na foto (e também em *Editar perfil*).
- **O tema de cada um**: com conta, o tema que você escolhe (◐) vai para o seu perfil, e quem abre o seu perfil o vê
  nesse tema; o resto do site continua no tema de quem está vendo.
- **Onde fica**: tudo no aparelho de quem tem o servidor, em `~/.lnux-apps/contas/` (`contas.json`, permissão 600, e
  as fotos em `midia/`). A senha, os códigos e as sessões ficam só como hash (a senha com PBKDF2-SHA256). Este
  navegador guarda só a sessão.
- **Para o dono** (*Contas e e-mail*, na lista de salas, ou *Conta › Contas e e-mail do servidor*): o **e-mail que
  manda os códigos** — uma conta de e-mail sua (Gmail, Outlook, Yahoo ou outro servidor SMTP). No Gmail, crie uma
  "senha de app" (Conta Google › Segurança › Senhas de app) e use no lugar da senha normal; ela fica só no aparelho
  (`~/.lnux-apps/email.json`, permissão 600) e nunca volta para a tela. Há um botão de e-mail de teste. Também: a
  idade mínima, **só entra nas salas quem tem conta**, e a lista das contas (com a opção de apagar uma).
- Sem o e-mail configurado, dá para jogar e entrar, mas não para criar contas.
- **O nome é único**: no cadastro e ao trocar o nome, um nome que já é de outra conta é recusado, sem diferença de
  acentos, maiúsculas e espaços ("Ána  Clara" = "ana clara"). O formulário avisa já ao sair do campo. Quem joga sem
  conta também não entra nas salas com o nome de uma conta (ninguém se passa por outra pessoa, nem pelos títulos
  dela); o WEBC pede outro nome.
- **Títulos** (Admin, Moderador, Criador, VIP, Apoiador, Dev, Artista... ou um escrito à mão, com a cor): até 4 por
  pessoa, como selos coloridos no perfil, ao lado do nome em *Pessoas na sala*, no bate-papo e na placa em cima da
  personagem. Quem dá:
  - **o dono do servidor**, no aparelho dele (*Contas e e-mail* › *Títulos*, ou *Dar títulos...* no perfil de alguém);
  - **as contas com cargo**: o dono marca a conta dele como **dono do servidor** (só no aparelho do servidor) e dá a
    outras o cargo de **administrador**. Com a conta, eles dão títulos de **qualquer aparelho**, até pelo celular e
    pelo link público: *Dar títulos...* aparece no perfil das pessoas. Um administrador não muda o cargo de ninguém
    nem os títulos do dono.
- **Configurar o Gmail** (quem manda os códigos é o próprio servidor: não precisa configurar nada no app de e-mail do
  celular):

  | Campo | O que pôr |
  |---|---|
  | Servidor SMTP | `smtp.gmail.com` (o **de mandar**; `imap.gmail.com` é o de receber e não serve) |
  | Porta / Segurança | `465` com SSL/TLS (ou `587` com STARTTLS) |
  | Usuário e Remetente | o seu e-mail inteiro do Gmail |
  | Senha | uma **senha de app** de 16 letras: ligue a verificação em duas etapas e crie em [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) |

  Se o servidor posto for o de receber (IMAP/POP, portas 993, 143, 995 ou 110), o formulário avisa e o botão
  **Corrigir** troca pelo de mandar; o servidor também recusa salvar assim. Os erros do envio vêm explicados (senha
  recusada, porta bloqueada, segurança que não combina com a porta).

### Loja: mapas, personagens e animações

A **loja** (a página Loja, *Personagem › Loja* ou os botões 🛍️ da página Sala) mostra o que está guardado no
servidor, como uma vitrine: as três categorias (**mapas**, **personagens** e **animações**), a pesquisa, o filtro e
cartões com a miniatura, quantas **curtidas** (♥) e quantas pessoas **baixaram** (⤓).

- **#**: quem publica põe # no item (até 12, separados por espaço ou vírgula), e quem publicou ou o dono podem mudar
  depois. A pesquisa olha o nome, o autor, a descrição e os #: quem pesquisa *fnaf* acha o que tem **#fnaf**, mesmo
  sem "fnaf" no nome; *#fnaf* procura só pelo #. Pesquisar numa categoria sem resultado leva à categoria que tem. O
  filtro mostra os # mais usados, a ordem (mais curtidos, mais baixados, mais novos, nome) e "só os que eu salvei".
- **Curtir**: só com conta (sem conta, avisa e oferece entrar; o servidor responde 401). Cada conta curte uma vez;
  curtir de novo descurte.
- **Baixaram**: conta quem usou ou baixou o arquivo, uma vez por pessoa (pela conta, ou pelo endereço para quem não
  tem conta).
- **Salvar no perfil**: com conta, o item vai para os **salvos** do perfil (aparece para os outros também).
- **Ver antes de usar**: ao abrir um item, ele aparece em **3D**: a personagem de pé (arraste para girar, a rodinha
  aproxima), o mapa visto de cima e a animação num boneco.
- **Usar**: a personagem vira uma das suas (na página Sala, já fica escolhida), o mapa vai para *Movimento ›
  Cenário* (e pode ser o mapa de uma sala) e a animação para *Movimento › Pacotes de movimento*. *Baixar o
  arquivo* guarda o `.vrm`, `.glb`, `.vrma`, `.bvh` ou `.fbx`.
- **Publicar** (＋ Publicar): uma das suas personagens, um dos seus mapas ou movimentos, ou um arquivo do aparelho
  (avatares do Unity viram `.vrm`; mapas de qualquer formato viram `.glb`), com os #. A miniatura é tirada da
  prévia. **Só quem tem conta publica** (sem conta, ＋ Publicar pede para entrar ou criar uma; quem não tem conta só
  vê, baixa e usa). O autor é a conta, e quem publicou troca a miniatura ou apaga o que é seu entrando na conta, de
  qualquer aparelho. O dono do servidor publica mesmo sem conta.
- **O dono da loja** (quem abre no aparelho do servidor, com a ponte) apaga qualquer item, decide se quem tem conta
  pode publicar ("Deixar quem tem conta publicar"; as contas precisam do e-mail do servidor configurado) e vê onde
  fica a pasta: `~/.lnux-apps/loja` (ou `"loja"` em `ponte.json`, ou `--loja`),
  com as subpastas `personagens`, `mundos` e `animacoes`. Arquivos postos à mão nelas também aparecem na loja; as
  miniaturas que faltam o dono gera sozinho ao abrir a loja. Os #, as curtidas e os downloads ficam em
  `.social.json`, na mesma pasta.
- É a única pasta do aparelho que os visitantes alcançam. O formato de cada arquivo é conferido ao publicar.

### Mapas do Sketchfab na loja

Mapas do [Sketchfab](https://sketchfab.com) vêm direto para a loja, pela API dele, com a chave do dono do servidor:

1. **A chave**: em [sketchfab.com/settings/password](https://sketchfab.com/settings/password) (*API Token*), copie a
   sua chave e guarde no LNUX (*🧩 Apps Web › 🔑 Chaves das APIs*) ou no próprio botão **Sketchfab** da loja aberta
   no aparelho do servidor. Ela fica em `~/.lnux-apps/chaves.json` (permissão 600; ou na variável `SKETCHFAB_TOKEN`) e
   **nunca vai para o navegador**: quem busca e baixa é o servidor.
2. **Buscar**: o botão **Sketchfab** procura entre os modelos que podem ser baixados, com
   "Só os com animação" para achar os que se mexem. Cada cartão mostra a miniatura, o autor, a licença e quantas
   animações tem.
3. **Trazer para a loja**: o servidor baixa o modelo (o `.glb`, ou o glTF em ZIP, que ele junta num `.glb` com as
   texturas dentro), tira a miniatura e publica em *Mapas*, com os # que você puser mais os # do próprio Sketchfab.
4. **Arquivos e formatos**: a lista do que o Sketchfab oferece para aquele modelo, cada versão com o formato
   (**GLB**, **glTF** em ZIP, **USDZ** e, às vezes, o **original do autor** em ZIP), o tamanho máximo das texturas
   (**1K, 2K, 4K**... ou as originais) e o tamanho do arquivo. Em cada uma:
   - **Carregar** abre o mapa no jogo na hora (vai para *Movimento › Cenário*); vale para o GLB e o glTF (o servidor
     junta o glTF num `.glb`). Texturas menores (1K) carregam mais rápido, principalmente no celular.
   - **Baixar** entrega o arquivo como veio (o `.glb`, o ZIP, o `.usdz`...), com a resolução no nome
     (`moinho-4k.glb`). O USDZ e o original não abrem direto no jogo: baixe e abra em *Movimento › Cenário*.
   - **Pôr na loja** traz aquela versão (a de 1K deixa a loja mais leve para quem entra pelo link).

   Baixar e carregar valem para **todos** (com a chave do dono guardada), mesmo com a loja fechada para publicações;
   pôr na loja (ou **Trazer para a loja**) é publicar: só para quem tem conta (sem ela, o botão pede para entrar). Os de licença livre (Creative Commons) para todos; os comprados
   (*Standard*) só para o dono, que usa a própria conta (a licença não deixa passar para os outros). Os links do
   Sketchfab ficam no servidor (nunca vão para o navegador) e são guardados por uns minutos.

A janela mostra três modelos por fileira (dois no celular), cada um com a miniatura, o nome, o autor, a licença e os
botões.

**Todos usam, só o dono vê a chave.** Com a chave guardada, o botão aparece para todos: buscam, baixam e carregam, e
quem tem conta também traz para a loja (se o dono deixar, em "Deixar quem tem conta publicar"); o servidor usa a
chave por eles. Só o
dono vê se há chave e a troca; nenhuma resposta do servidor leva a chave, e ela não chega ao navegador de ninguém. Para
quem não é o dono há um limite de pedidos por endereço (40 buscas por minuto, 30 listas de arquivos a cada 10 minutos,
20 downloads e 10 mapas trazidos por hora), porque a cota da
chave e o disco são do dono. Quem trouxe aparece no crédito ("trazido por", o nome da conta) e pode apagar o que
trouxe, como ao publicar.

**Licenças.** A loja redistribui o arquivo para quem entra pelo link, então só entram modelos com licença Creative
Commons que deixa redistribuir: **CC0**, **CC BY**, **CC BY-SA**, **CC BY-NC** e **CC BY-NC-SA**. Os comprados na loja
do Sketchfab (licença *Standard* / *Editorial*) e os *sem derivados* (ND) aparecem com "Licença não deixa": esses
você baixa no site e usa só no seu *Cenário*, sem publicar. Todo item trazido mostra o **crédito**: o nome original,
quem fez (com o link), "Sketchfab" e a licença — é o que as licenças BY pedem.

### Mapas com movimento

Mapas com animação (moinhos, portas, água, ventiladores, plataformas...) **tocam dentro do jogo**: as animações do
`.glb` (e as que vêm do `.fbx`/`.dae` convertidos) rodam em laço. Numa sala, elas seguem o **relógio do servidor**:
todo mundo vê a mesma peça no mesmo lugar ao mesmo tempo. As partes que se mexem ficam fora da colisão (você não
fica preso numa pá girando) e fora da luz calculada por raios. A vitrine da loja já mostra o mapa se mexendo e
avisa quantas animações ele tem.

### Site publicado só com o WEBC

O servidor pode publicar **só o WEBC** (`python3 servidor/lnux_apps.py --so-app companhia`; no LNUX, *🧩 Apps
Web › 💬 Publicar só o WEBC*, que também liga o túnel):

- O endereço abre direto no WEBC; a página inicial dos Apps Web e os outros apps **não existem** nele, e o
  botão dos Apps Web some.
- De fora (pela rede ou pela internet, pelo túnel) a **ponte não abre, nem com a chave**: só as salas e a loja.
  Quem chega pelo link vê o site, entra numa sala e cria a sua (se o dono deixar). A chave só vale para quem abre
  no próprio aparelho do servidor (`127.0.0.1`).
- O link para as pessoas nunca leva a chave.

## Personagens VRoid (.vrm) e troca de roupa

Personagens feitas no **VRoid Studio** (ou qualquer modelo **VRM 0.x / 1.0**) abrem num palco 3D, com o
[three.js](https://threejs.org) e o [three-vrm](https://github.com/pixiv/three-vrm), a biblioteca oficial da pixiv.
Basta *Personagem › Importar ZIP ou .vrm* (ou arrastar o arquivo). No VRoid Studio, use **Exportar como VRM**.
O núcleo do Live2D não é preciso para elas.

**Sempre de frente.** O WEBC decide para que lado a personagem olha pela própria geometria (de frente, o lado esquerdo
dela fica em +X), não só pela versão declarada no arquivo: um VRM 1.0 exportado olhando para −Z, ou um 0.x olhando para
+Z, aparecia de costas na loja, nas miniaturas e no jogo. Vale para a sua personagem, para as dos outros na sala e para
a vitrine; as miniaturas de personagens tiradas antes disso são refeitas uma vez (pelo dono ou por quem publicou).

- **Tudo que as Live2D fazem:** conversa, voz, memória, as 15 emoções (nas expressões do VRM: happy, sad, angry,
  relaxed, surprised...), boca acompanhando a voz, piscar, olhar, gestos no esqueleto (concordar, negar, acenar,
  pular...) e toques. Aqui as áreas de toque seguem o corpo sozinhas (cabeça, orelhas, rosto, ombros, mãos, barriga
  e pés).
- **Troca de roupa** (o botão 👗 no palco, ou o **Editor de personagem**, abaixo):
  - **Várias roupas:** cada roupa é um `.vrm` da mesma personagem (uma *versão* no editor). No VRoid Studio, vista
    outra roupa e exporte de novo; depois use *Adicionar .vrm* no editor. Um ZIP com vários `.vrm` vira uma personagem com várias roupas.
    Pela conversa também dá: "troca de roupa" (sem gastar tokens).
  - **Peças:** as peças de roupa do modelo (Tops, Bottoms, Onepiece, Shoes, acessórios...) podem ser escondidas.
    O VRoid apaga a pele que a roupa cobre, então pode aparecer um buraco.
  - **Cores e estampas:** a textura de uma peça pode ser trocada por outra imagem no mesmo molde, como as versões
    de cor que vêm nos pacotes de roupa do VRoid (ex.: `Black.female/Dress.Black.png` e
    `White.female/Dress.White.png`). Guarde essas texturas em *Guardar texturas para trocar* (no painel de uma parte
    do editor) e escolha em cada peça. Se o modelo foi exportado com as texturas juntas num atlas, a imagem não encaixa.
  - Tudo fica guardado: ao abrir de novo, a roupa, as peças e as texturas continuam como estavam. *Exportar
    personagem* gera um ZIP com as roupas e as texturas, que dá para importar em outro aparelho.
- **Editor de personagem** (o quadrado *Editor* no início do site; *Personagem › Editor de personagem*; ou o botão
  👗): o mesmo jeito da página Conversão. À esquerda, a **prévia 3D** do avatar como vai ficar; à direita, a
  personagem e a versão, e as **partes** em botões: **roupa, cabelo, olhos e rosto, acessórios, corpo** (e outras
  peças), cada um com quantas peças estão à mostra. Uma parte abre o painel dela (o X volta): cada peça com ligar e
  desligar e a **textura** (a original, uma imagem, ou as outras cores e tons de pele que vieram no pacote; numa peça
  com vários materiais, como o corpo, uma para cada). A prévia muda na hora; **Salvar** vale para a personagem e para
  quem a vê na sala; **Restaurar o padrão** volta ao que o autor deixou. *Usar esta personagem* troca de avatar.
  - Num avatar **convertido do Unity**, cada objeto com malha é uma peça (como no prefab: `HAIR_BRAIDS`, `Skirt_Wrap`,
    `Bikini_Top`...), na parte certa pelo nome. Um avatar do VRChat costuma trazer tudo o que o autor fez — vários
    cabelos, roupas e acessórios, ligados e desligados por menus no VRChat. A Conversão guarda quais estavam
    **desligados** na cena ou no prefab do Unity, e eles **começam escondidos** (no Creme: os cabelos `HAIR2`,
    `HAIR PIGTAILS` e `HAIR BRAIDS`) — antes, tudo aparecia misturado.
  - Num avatar do VRoid, as peças são as de roupa (Tops, Bottoms, Shoes...); o cabelo e o rosto são uma malha só.
  - **Shader** (em *Textura e shader* de cada peça; um por material): **desenho** (sombra em degraus, como lilToon e
    Poiyomi), **desenho com contorno** (a linha em volta), **realista**, **sem luz**, **látex** (brilhante, com reflexo e
    verniz), **cristal** (transparente, com refração e arco-íris), **fantasma** (transparente, desbotado, com a borda
    acesa), **olhos que brilham** (pulsam e mudam de cor) e **neon** — e os **shaders da biblioteca** (*Da biblioteca:
    Crystal Shader (Cristal)*): cada um aplica o efeito dele. Os da biblioteca com o código guardado têm também
    **rodar o código do shader** (*Da biblioteca: Crystal Shader — rodar o código do shader*): o código do shader é
    traduzido para o navegador e a peça usa o próprio shader (veja *O código dos shaders* abaixo). **Shader em todas as peças** põe o mesmo na parte toda;
    *Biblioteca de shaders...* carrega mais. A prévia muda na hora; **Salvar** guarda na personagem, e quem está na
    sala vê o mesmo. *O do arquivo* volta o material de antes.
  - **Tamanho e lugar** (em cada peça, menos as do rosto): para a roupa que ficou pequena ou entrando no corpo.
    **Tamanho** (70% a 140%, em volta do meio da peça), **Folga** (−20 a +50 mm: a peça cresce para fora, pela
    superfície, e sai de dentro do corpo sem mudar de lugar), **Altura**, **Frente / trás** e **Lados** (até 20 cm, na
    frente da personagem). A peça continua presa nos ossos (segue o corpo nas animações); a prévia muda na hora,
    **Salvar** guarda na personagem (no palco e para quem a vê na sala) e **Voltar ao original** desfaz. Numa
    personagem do VRoid, só as partes com o material da peça se mexem.
- **Item de roupa do VRoid Studio (`.vroidcustomitem`):** não é uma personagem. Ele guarda ajustes das roupas que
  só existem dentro do VRoid Studio, então **só abre lá**. Aplique o item na personagem no VRoid Studio e exporte
  como VRM. Se você importar o pacote do item com uma personagem VRoid aberta, o WEBC explica isso e oferece
  guardar as texturas PNG do pacote como variações de cor.
- **Licença:** o `.vrm` traz a licença do autor. Se ela não deixa redistribuir, o WEBC avisa ao importar e ao
  exportar.
- O pacote do three.js com o three-vrm (`vendor/three-vrm-pacote.min.js`, ~1 MB) só carrega quando uma
  personagem VRoid abre. Para montar de novo: `sh tools/montar_vrm.sh`.
- Abrem os modelos **VRM 0.x** (VRoid Studio estável) e **VRM 1.0**.

Nos modelos **Live2D**, as roupas e os acessórios que o autor separou ficam nas expressões (como os atalhos do
VTube Studio). Quando o nome parece roupa (clothe, outfit, hat...), elas também aparecem no botão 👗.

## A página Conversão

Todo avatar ou mapa de outro programa passa por **um lugar só**: a página **Conversão** (o quadrado *Conversão* no
início do site; no modo conversa, *Personagem › Conversão*, que abre a mesma página numa janela). Ela tem a **prévia
3D** (à esquerda: arraste para girar, a rodinha aproxima) e, à direita, numa grade 2 × 2, **converter avatar**,
**converter mapa**, **converter roupa** e **PC → Meta Quest** (mais abaixo). Cada um abre um painel (o X volta) com:

- o **arquivo** (escolher, ou soltar na página);
- a **resolução das texturas** (512, 1024, 2048 ou 4096 px) e o **formato** (automático — JPG nas fotos, PNG onde há
  transparência —, JPG, PNG, KTX2 nos mapas, ou como vieram);
- no avatar: **escolher os ossos à mão** e a **biblioteca de shaders** do Unity;
- a **ajuda da IA**: com o Gemini (ou outra IA) configurado em *IA › Provedores*, quando o arquivo não diz, a IA
  sugere **quais ossos são quais** (a janela "Escolher os ossos" vem preenchida para conferir) e **qual imagem é a
  textura** de cada material. Só os nomes (dos ossos, dos materiais e das imagens) vão para a IA, e só valem respostas
  com nomes que existem no arquivo.

Convertido, a prévia mostra o resultado e o painel diz o que foi feito (o resumo completo do avatar), com **Baixar**
(`.vrm` ou `.glb`) e **Usar** (*Carregar o avatar*, que vira a personagem; *Usar como cenário*, que guarda em
*Movimento › Cenário* e, com uma personagem 3D aberta, abre nele).

Os outros lugares não convertem mais: *Importar ZIP ou .vrm*, soltar um arquivo no palco e *Abrir cenário* aceitam o
que já está pronto (`.vrm`, ZIP do VRoid/Live2D, `.glb`) e mandam o resto para a Conversão, já com o arquivo. Na loja,
publica-se o `.vrm` ou o `.glb` que saiu de lá.

### Arquivos .7z

Em todo lugar que aceita **ZIP** — importar uma personagem, a Conversão (avatar, mapa e roupa), abrir um cenário, os
movimentos, os shaders, as texturas de roupa e publicar na loja — também entra **`.7z`** (7-Zip). O `.7z` é aberto no
próprio navegador (`js/sete-z.js`, sem nada de fora): **LZMA2** (o padrão do 7-Zip) e LZMA, sem compressão, Deflate,
os filtros BCJ (x86) e Delta, os arquivos "sólidos" (vários arquivos num bloco só) e o cabeçalho comprimido. Não
abrem: com **senha**, PPMd, BZip2 e BCJ2 (o WEBC diz qual método é e quais arquivos ficaram de fora; refaça o `.7z`
com o LZMA2 ou use um ZIP). O tipo é reconhecido pelo começo do arquivo, não pelo nome. Uma personagem Live2D que veio
em `.7z` é guardada em ZIP.

O **`.rar`** também entra nos mesmos lugares (`js/rar.js`, RAR5 e RAR4), quando guarda os arquivos **sem compressão**
(o modo *Armazenar*/Store) — o caso comum dos pacotes do Unity e dos shaders vendidos em `.rar`, porque o
`.unitypackage` já vem compactado. Um `.rar` comprimido (o algoritmo do RAR é fechado), com senha ou em partes não
abre: o WEBC diz quais arquivos ficaram de fora e pede um ZIP ou `.7z`.

### Converter roupa

O terceiro botão da Conversão, **converter roupa**, veste uma roupa ou um acessório numa personagem `.vrm` (as
guardadas): o arquivo (`.fbx`, `.glb`, um ZIP com o modelo e as texturas, ou um `.unitypackage`), **quem veste**, a
**textura** (a do arquivo ou uma das imagens que vieram junto: as cores, como "Black and White" e "Colorful"), a
resolução e o **balanço**. **Vestir e converter** mostra a personagem vestida na prévia.

- **Roupa com os ossos do corpo** (uma camisa, um vestido feitos para outro avatar): cada osso da roupa é ligado ao osso
  igual da personagem — pelo mesmo nome, ou pelo papel (`Hips`, `J_Bip_L_UpperArm`, `mixamorig:LeftForeArm`,
  `Thigh.R`...) — e cada parte da roupa vai junto com o osso dela, no tamanho da personagem (como o *Merge Armature*).
- **Acessório só com ossos próprios** (um rabo, orelhas, asas, um chapéu): é preso num osso da personagem — pelo nome
  dos ossos dele: rabo e saia no quadril; orelhas, cabelo, chapéu e óculos na cabeça; asas e capa no peito — na altura
  e no tamanho dela. Ajuste **Prender em**, **Tamanho**, **Altura** e **Para a frente**: a prévia refaz na hora.
- **Balanço**: os ossos que a roupa traz e a personagem não tem (o rabo, a saia, as fitas) viram *spring bones* do VRM
  (no VRM 1.0, `VRMC_springBone`; no 0.x, `secondaryAnimation`).
- O `.vrm` da personagem **não é refeito**: a roupa (a malha, os materiais em MToon, as texturas e os ossos novos) é
  acrescentada ao arquivo, e o resto — o esqueleto de pessoa, as expressões, os materiais e o balanço que já tinha —
  fica igual. **Baixar .vrm** entrega a personagem vestida; **Vestir na personagem** guarda como uma **versão** nova
  dela ("Creme + Streamer Tail"), já em uso, e as peças aparecem no Editor de personagem.

### PC → Meta Quest

O quarto botão da Conversão, **PC → Meta Quest**, deixa uma personagem `.vrm` leve para o óculos — no padrão da
classificação do VRChat para Quest (*Excellent*, *Good*, *Medium*, *Poor*, *Very Poor*). Escolha a **personagem** (as
guardadas; a de agora já vem escolhida) **ou um arquivo** `.vrm`; o painel mostra como ela está agora. O resultado de
**converter avatar** também tem o botão **Otimizar para Meta Quest**, que traz o avatar convertido direto para cá.

- **Nível no Quest**: Excelente (até 7.500 triângulos), **Bom** (até 10.000, o padrão), Médio (15.000), Ruim (20.000)
  ou só texturas e materiais. Os triângulos são reduzidos pelo erro quadrático (QEM): cada ponto que sai vai para cima
  de um vizinho, então os pesos dos ossos, as formas do rosto e as texturas continuam certos; nas costuras de textura
  os dois lados vão juntos; as bordas, o rosto (os pontos que as expressões mexem) e as juntas entre ossos saem por
  último, e nenhum triângulo vira do avesso.
- **Texturas**: 512, 1024 (o padrão) ou 2048 px; JPG onde não há transparência. Os mapas que o Quest não usa (relevo,
  matcap, borda, oclusão) saem.
- **Juntar malhas e materiais (atlas)**: as malhas presas nos ossos viram uma só (uma pele com os ossos de todas; as
  formas do rosto uma depois da outra, e as expressões passam a apontar para a malha nova); as texturas de cada tipo
  de material (opaco, recortado, transparente) viram um atlas, com a cor do material já aplicada (e a da sombra do
  MToon num segundo atlas); as partes com o mesmo material viram uma. O que repete a textura (coordenadas fora de 0–1,
  animação de textura) e as malhas que aparecem diferente em primeira pessoa ficam separados.
- **Tirar o balanço**: tira os *spring bones* (o Quest conta cada um).

O resultado é uma tabela **antes → depois** (triângulos, materiais, malhas, ossos, balanço e a memória das texturas no
óculos, cada um com o nível) e **Baixar .vrm**, **Salvar como versão da personagem** (a versão "… + Meta Quest", para
trocar no Editor de personagem) ou **Carregar o avatar**. O esqueleto de pessoa, as expressões, o olhar e o resto do
VRM (0.x ou 1.0) continuam no arquivo. Ele serve para jogar o WEBC **no Meta Quest** (pelo navegador do óculos, veja
"Óculos de VR") e para levar ao **Unity** com o UniVRM. Para o **VRChat no Quest**, o envio continua sendo pelo Unity
(o VRChat só aceita os pacotes que o próprio Unity gera para Android); este `.vrm` já chega lá leve. Arquivos com as
malhas comprimidas (Draco, Meshopt) precisam ser salvos sem compressão antes.

## Avatares do Unity e do VRChat (.unitypackage, .fbx)

A **Conversão** (converter avatar) aceita o **`.unitypackage`** de um
avatar (como os do VRChat e os vendidos no BOOTH), um **ZIP** com o `.unitypackage` dentro, um **`.fbx`** com as
texturas ao lado (num ZIP) ou um **`.glb`** com esqueleto. O avatar é **convertido para `.vrm`** (VRM 1.0) no
próprio aparelho e vira uma personagem como as do VRoid: conversa, roupas, captura de movimento, pacotes de
movimento, andar e salas. Se o pacote já traz um `.vrm`, é ele que entra.

- **Esqueleto**: os ossos de pessoa vêm da ficha que o Unity guarda ao lado do `.fbx` (o `.meta`, com o avatar
  "Humanoid") ou, sem ela, dos nomes dos ossos (mixamo, Unity, VRoid, Blender: `Left arm`, `Left elbow`,
  `Left knee`...). O avatar é posto **de pé, de frente, em metros** (os `.fbx` costumam vir em centímetros), sem as
  escalas escondidas no esqueleto, com os braços e as pernas na **pose em T** (avatares em A também servem).
- **Materiais e texturas**: os materiais `.mat` do Unity são ligados às texturas do pacote (pela ficha e pelo
  nome; as propriedades da cor principal do Standard, URP, HDRP, lilToon, Poiyomi e UTS). Material sem `.mat` ganha
  a imagem cujo nome mais combina com o dele (`Body` ↔ `T_Body_BaseColor.png`), deixando de fora as que não são de
  cor (normal, máscara, matcap, rugosidade...); o resumo avisa quantas foram ligadas assim. Entra: cor, textura principal, recorte (cabelo, cílios), transparência, dois lados e brilho próprio. Entram no
  estilo de desenho das personagens VRoid (MToon). PNG e JPEG entram como vieram; **TGA** e **PSD** (do Photoshop)
  são convertidos. Num avatar convertido, cada objeto é uma peça no **Editor de personagem** (para escolher o
  que ela veste ou trocar a textura de cada material). Os pedaços de uma malha com o mesmo material viram um só (o
  cabelo do Creme vinha em ~300 pedaços; o avatar inteiro passou de ~1.500 para 34 desenhos na placa de vídeo).
- **Rosto**: as formas do rosto viram expressões do VRM: boca (`vrc.v_aa`, `vrc.v_oh`..., `あ`, `A`), piscar
  (`vrc.blink`, `まばたき`), alegre (`Joy`, `笑い`), brava, triste, surpresa; outras como `照れ` (rubor), lágrima e
  língua viram atalhos. Só as formas usadas ficam no arquivo.
- **Balanço**: os ossos soltos de **cabelo, saia, rabo, orelhas e fitas** (pelo nome) ganham balanço, com
  colisores na cabeça, no corpo e nas coxas. Os olhos (ossos `LeftEye`/`RightEye`) seguem a pessoa.
- Antes de importar, um **resumo** mostra o que foi reconhecido (ossos, expressões, texturas, balanço) e o que não
  veio.
- **Pacotes com vários modelos** (a personagem, roupas, cabelos, itens e às vezes um mundo): a janela
  *"O que é cada modelo?"* dá um papel para cada um, e tudo entra numa importação só:
  - **Personagem**: o modelo convertido para `.vrm` (o WEBC chuta o que tem a ficha de pessoa do Unity);
  - **Junto da personagem**: roupas e acessórios feitos para o mesmo corpo. As malhas com os mesmos ossos (pelo
    nome) passam a seguir o esqueleto da personagem; as peças rígidas (chapéu, óculos) vão no osso em que estavam.
    A roupa é **vestida no corpo**: o tamanho, o lugar e o giro vêm dos ossos que batem (o melhor ajuste entre os
    ossos da roupa e os da personagem — outra unidade, metros ou centímetros, a armadura com outra escala, o arquivo
    de costas), e cada parte vai com o osso dela até o osso da personagem (uma roupa em pose A entra na pose em T).
    Depois, os pontos que ainda ficam **dentro do corpo** saem para fora, com uma folga de ~3 mm (o cabelo fica como
    veio: ele entra na cabeça de propósito). O resumo conta o que foi ajustado; o resto se acerta no *Editor de
    personagem › Tamanho e lugar*. Antes, presa com as medidas do arquivo dela, a roupa podia encolher ou ficar
    dentro do corpo;
  - **Item**: convertido para `.glb` e guardado em *Opções › Itens* (a mochila);
  - **Cenário**: guardado em *Movimento › Cenário* (uma cena `.unity` é montada com cada peça no lugar);
  - **Não importar**: animações, colisores e outras versões da personagem.
- **Materiais como a cena põe**: quando o pacote traz a cena (ou o prefab) do avatar, cada parte do corpo recebe o
  `.mat` que o autor pôs ali — e não um parecido pelo nome. As **outras versões** do mesmo material que vêm no pacote
  (outro tom de pele, outra cor de cabelo: "Pele", "Pele 1", "Pele 2"...) viram **variações** no *Editor de personagem*
  (a textura de cada peça), em vez de se misturarem.
- **Shaders**: cada material aponta para um shader. Reconhecido (pelo `.shader` que vem no pacote, pelos embutidos do
  Unity ou pela biblioteca de shaders, no painel do avatar da Conversão), ele vira o material do WEBC:
  - **desenho** (Poiyomi, lilToon, UTS, Sunao, Arktoon, MToon...) → MToon com a **cor da sombra**, o **brilho na
    borda** (rim), o **contorno** (outline) e o **relevo** (normal map) do material;
  - **realista** (Standard, Rero Standard, URP/HDRP Lit...) → o material padrão do glTF com **metal** e **rugosidade**;
  - **sem luz** (Unlit) → MToon sem sombra;
  - **de efeito**: **cristal** (Crystal Shader: transparência com refração e arco-íris, `KHR_materials_transmission`,
    `ior`, `volume` e `iridescence`), **látex** (Instant Latex: verniz por cima, `KHR_materials_clearcoat`),
    **fantasma** (Ghost Shader: transparente, desbotado, com a borda acesa) e **olhos animados** (Audiowave Eyes:
    acendem sozinhos).
  **Quando o shader não vem** (nem no pacote, nem na biblioteca) — o caso comum de um avatar de desenho que perdia o
  jeito de desenho ao converter —, o **próprio material diz qual é**: os valores que o `.mat` guarda são os do shader
  (o lilToon guarda `_lilToonVersion` e `_ShadowColor`; o UTS, `_1st_ShadeColor`; o Poiyomi, `_ShadingEnabled`; o
  MToon, `_ShadeToony`...), e o material sai em desenho do mesmo jeito. Do desenho vêm também **onde a sombra começa e
  o quanto ela é dura** (o degrau: `_ShadowBorder`/`_ShadowBlur` do lilToon, `_BaseColor_Step`/`_BaseShade_Feather` do
  UTS, `_ShadeShift`/`_ShadeToony` do MToon), a **força da sombra** e o **matcap** (o brilho de "esfera" dos cabelos e
  olhos: `_MatCapTex` do lilToon, `_Matcap` do Poiyomi...), que vai para o matcap do MToon.
  A biblioteca (*Conversão › converter avatar › Biblioteca de shaders... › Carregar shaders...*, ou no Editor de
  personagem) aceita o `.shader`, o `.unitypackage` e os compactados (ZIP, `.7z`, `.rar`) — também um dentro do outro,
  como vêm das lojas (o `.unitypackage` dentro do ZIP ou do `.rar`). O nome e as propriedades dizem o efeito; o código
  (até 400 KB, com os `#include` do próprio pacote) também é guardado, para rodar no Editor. Os shaders ficam guardados
  no aparelho para os próximos avatares e aparecem no **Editor de personagem**, para aplicar em qualquer peça. O resumo
  diz quais shaders foram traduzidos.
- **O código dos shaders** (*rodar o código do shader*, no Editor de personagem): o WEBC traduz o HLSL/CG do Unity
  para o GLSL do navegador e imita as peças do Unity (as matrizes, `_Time`, a câmera, a luz, a luz ambiente, o reflexo
  do ambiente `unity_SpecCube0`, a iluminação Standard — GGX, Fresnel, GI — e o **AudioLink**, com uma música de
  mentira que pulsa sozinha). Roda os **surface shaders** (`#pragma surface`, como os do Amplify Shader Editor, com a
  luz própria `LightingXxx`) e os de **vértice e fragmento** (Shader Forge e os feitos à mão: a primeira passada que
  desenha), em personagens com ossos e formas do rosto. As manias do HLSL que o GLSL não aceita são resolvidas: as
  matrizes escritas por linha, `mul`, `lerp`/`frac`/`fmod`..., o `%` com números quebrados, o vetor maior cortado
  sozinho (`float3 c = tex2D(...)`), o número virando vetor, `float` como `bool` (`if (_Botao)`, `a ? b : c`),
  `switch` e `for` com `float`, `#if` com nomes não definidos, `struct` nos parâmetros, as texturas do Unity que não
  existem aqui (a profundidade e o GrabPass viram cores neutras). Antes de usar, o shader é **compilado de verdade** na
  placa de vídeo; se não der, a peça fica com o **efeito parecido** e um aviso diz por quê. Testado com Crystal Shader,
  Ghost Shader, Instant Latex e Audiowave Eyes. **Não rodam**: os gigantes de muitos arquivos e variantes (lilToon,
  Poiyomi: a passada de verdade fica em outro shader, grande demais para guardar — eles já viram desenho pelo MToon),
  geometry shader e tessellation (o navegador não tem) e o GrabPass de verdade (o que está atrás da peça).
- **Escolher os ossos**: quando o esqueleto não é reconhecido (ossos de nomes que não dizem nada, sem a ficha de
  pessoa do Unity), abre a janela *Escolher os ossos*: para cada parte do corpo (quadril, coluna, cabeça, braços,
  pernas...; os obrigatórios com \*), um osso do arquivo, numa lista em árvore. O botão *Escolher os ossos...* do
  resumo também abre a janela para corrigir um reconhecimento errado.
- **Não vêm na conversão**: os efeitos que dependem do código do shader (glitter, dissolve, AudioLink, a rampa: no
  Editor, *rodar o código do shader* usa o próprio shader), os materiais
  guardados em binário pelo Unity (só os de texto, o padrão), as físicas do
  VRChat (PhysBones, que ficam no prefab, não no modelo), as animações, os menus e as peças ligadas ou desligadas
  pelo prefab.
- **Licença**: um pacote do Unity não diz o que o autor deixa fazer, e avatares comprados quase nunca deixam
  redistribuir. O `.vrm` convertido fica marcado como **"não redistribuir"**: a personagem fica só neste aparelho e
  o WEBC avisa antes de mandá-la para outras pessoas numa sala. Confira os termos de quem fez o avatar.

## Movimento: captura, pacotes de movimento, cenário e esqueleto (personagens VRoid)

O menu **Movimento** (ou o botão 🎬 no palco) vale para as personagens VRoid, que têm esqueleto. Os painéis abrem ao
lado da personagem, para ver o resultado enquanto você mexe.

### Captura de movimento (câmera)

*Movimento › Captura de movimento* liga a câmera do aparelho e a personagem passa a fazer o que você faz:

| O que rastreia | Como aparece na personagem |
|---|---|
| **Rosto e expressões** | piscar (cada olho), boca (aa, ih, ou, ee, oh), sorriso, sobrancelhas, olhos arregalados e a cabeça (virar, inclinar, abaixar). Nos modelos do VRoid, o sorriso e as sobrancelhas usam as formas separadas do rosto (`Fcl_BRW_*`, `Fcl_MTH_*`, `Fcl_EYE_*`), então sorrir não fecha os olhos. Modelos com as 52 formas do ARKit ("perfect sync") recebem as 52 direto |
| **Olhos** | para onde você olha (os olhos da personagem acompanham) |
| **Corpo** | tronco (inclinar e girar), ombros (subir, um mais alto que o outro) e braços (ombro, cotovelo e pulso) |
| **Mãos e dedos** | o pulso e cada falange dos cinco dedos, das duas mãos |
| **Pernas e postura inteira** | quadril, joelhos e pés, com os pés mantidos no chão (agachar desce o quadril). Precisa do corpo inteiro na câmera; fica desligado por padrão |

- **Espelhar** (ligado por padrão): como num espelho, sua mão direita mexe a mão do lado direito da tela.
  Desligado, sua mão direita mexe a mão direita da personagem.
- **Suavizar** tira o tremido; **Calibrar** faz da posição atual da cabeça o "olhando para a frente".
- A janelinha no canto mostra a câmera com os pontos achados (dá para esconder).
- Em *Câmera e desempenho*: qual câmera, precisão do corpo (leve ou completa), processar pela placa de vídeo ou
  pelo processador e quantos quadros por segundo. No celular, desligue o que não usar (as mãos pesam mais).
- **A imagem não sai do aparelho.** O rastreamento é o [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/guide)
  (Google, Apache-2.0), rodando no próprio navegador, num Worker (o desenho da personagem não trava). Nada é enviado
  nem gravado.
- **Arquivos do rastreamento.** O WebAssembly e os modelos do MediaPipe somam uns 30 MB (uns 25 MB com tudo ligado
  no modo leve) e não vêm no repositório. Na primeira vez eles são buscados nesta ordem: na cópia guardada no
  navegador; na **ponte** (que baixa das fontes oficiais uma vez e guarda em `~/.lnux-apps/mediapipe/`); ou direto da
  internet (e aí ficam guardados no navegador). Depois disso a captura funciona sem internet.
- A câmera só abre em **endereço seguro**: `http://127.0.0.1` / `localhost` (como o LNUX abre) ou `https` (o túnel).
- Com a captura ligada a personagem continua conversando: a boca soma a voz dela com a sua, e as emoções da
  conversa continuam valendo no rosto.

### Pacotes de movimento

*Movimento › Pacotes de movimento › Importar* (ou arraste o arquivo para o palco):

| Formato | |
|---|---|
| **`.vrma`** | VRM Animation, o formato oficial de movimentos do VRM (os pacotes da pixiv/VRoid vêm assim). Pode trazer expressões do rosto |
| **`.fbx`** | animações do [Mixamo](https://www.mixamo.com) e de outros programas, com ou sem a malha junto |
| **`.bvh`** | captura de movimento |
| **`.glb` / `.gltf`** | modelos com animação: cada animação do arquivo vira um movimento |
| **`.anim`** | animações "Humanoid" do Unity, como as do VRChat (sentar, deitar, se abaixar, emotes) — veja abaixo |
| **`.unitypackage`** | pacotes de animação do VRChat: as `.anim` de dentro, com os nomes, ícones e a ordem do menu do pacote |
| **`.zip`** | um pacote com vários desses |

- Cada movimento serve para **qualquer personagem** VRoid (e para todas as roupas dela): ele é guardado como
  rotação de cada osso do VRM a partir da pose em T, e o quadril em "alturas do quadril".
- Nos `.fbx`, `.bvh` e `.glb`, o esqueleto do arquivo é reconhecido pelos **nomes dos ossos** (Mixamo, Unity/VRM,
  VRoid, Unreal, Blender, BVH da CMU...). O WEBC corrige sozinha para onde o esqueleto do arquivo olha e se
  ele descansa em T ou em A. Se um membro mexer errado, **⋯ › Ossos...** deixa ligar à mão cada osso da
  personagem a um osso do arquivo.
- **Repetir**, **velocidade** e **parar**; a emoção e a boca continuam funcionando por cima do movimento.
- **No cenário:** em ⋯ dá para usar um movimento ao **ficar parada, andar, correr ou pular**. Os nomes `idle`,
  `walk`, `run` e `jump` já são ligados sozinhos ao importar.
- Não abre: `.vmd` (MikuMikuDance).

### Animações do VRChat e o menu de ações

As animações do VRChat são `.anim` do Unity em modo **Humanoid**: não guardam ossos, guardam **"músculos"** (95
números de −1 a 1, como "Left Arm Down-Up" ou "Spine Front-Back") e o **corpo inteiro** (`RootT`: onde fica o centro
de massa, em alturas do quadril; `RootQ`: para onde o tronco aponta). É o `RootT` que faz a personagem **descer**
(se abaixar, sentar no chão) e o `RootQ` que **deita** o tronco. O conversor (`js/animacao-unity.js`) faz a conta do
Unity em cada quadro:

1. cada músculo vira um ângulo (os limites de cada músculo, em graus);
2. os três ângulos de cada osso (torção, frente-trás, lado) viram a rotação dele num esqueleto de referência em pé
   em T (a torção do braço e da perna é dividida com o osso de baixo, como no Unity);
3. o tronco gira até o `RootQ` e o quadril vai para onde o centro de massa cai no `RootT`;
4. o quanto cada osso girou desde a pose em T vira um movimento comum do WEBC (serve em qualquer personagem).

Também valem as opções do clip no Unity: **Mirror** (a mesma animação para o outro lado: "Lay Side Left" é a
"Right" espelhada), **Loop Time**, o deslocamento de altura (**Offset**) e o giro (**Orientation Offset**). As
tabelas e a conta vêm do [unidot_importer](https://github.com/V-Sekai/unidot_importer) (Apache-2.0) e as poses de
referência do `SkeletonProfileHumanoid` do Godot (MIT).

Num **`.unitypackage`**, o WEBC lê também o **menu do VRChat** (o *Expression Menu* com os submenus, e a camada
*Action* do *Animator Controller*): cada botão do menu (parâmetro = valor) leva à transição com a mesma condição, ao
estado e à animação (direto, ou a primeira de uma *Blend Tree*). Assim as animações chegam com o **nome**, o
**ícone** e a **ordem** do menu, e ficam de fora as que o menu não usa (as variações para VR, como as `_UP`) e as
que não mexem no corpo (um `Dummy`).

**O menu de ações** (radial, como o *Action Menu* do VRChat): no jogo, a tecla **B** ou o botão do canto (fora do
jogo, *Movimento › Menu de ações*). Com vários pacotes, o primeiro anel mostra as **pastas**; dentro, as animações
com o ícone do pacote (ou um desenho nosso pelo nome: sentar, deitar, dormir, se abaixar, dançar...). **Mais** passa
de página, **Voltar** volta, **Parar** tira a ação; as setas giram, **1** a **9** escolhem, **Esc** fecha. Uma pose
fica enquanto durar a ação; **andar tira a ação**, como no VRChat, e os pés não procuram o chão enquanto ela está
sentada ou deitada. Numa **sala**, os outros veem a ação (vai a pose da animação, sem as suas correções de osso).

Não convertidos: os alvos de IK das mãos e dos pés gravados no clip (o resultado é o dos músculos, que na maioria
das animações já é o mesmo), as animações comprimidas pelo Unity e os `.anim` binários (só os em texto, o padrão).

### Efeitos de partículas (ParticleSystem do Unity)

Fogo, aura, faíscas, pegadas, confete: os efeitos dos pacotes do Unity e do VRChat (`.unitypackage`, ZIP/.7z/.rar
com eles, ou o `.prefab` com os `.mat` e as imagens) viram efeitos presos à personagem. Importe em
*Personagem › Efeitos de partículas...* (ou solte o pacote na janela). Cada prefab com partículas vira um efeito;
ligue ali ou no **menu de ações** (tecla **B**) › **Efeitos**. Numa **sala**, todos veem: vai a descrição do efeito
(com as texturas pequenas) uma vez, e depois só quais estão ligados.

- **Onde fica no corpo**: pés (no chão), quadril, peito, cabeça, boca, mãos ou pés, com um palpite pelo nome
  (o lança-chamas na boca, as pegadas "L"/"R" nos pés). Num osso, o meio dos emissores vai para o osso (os prefabs
  costumam vir montados na raiz do avatar deles).
- **Punho**: se o pacote liga o efeito com o gesto da mão (as camadas Gesture do Animator: `GestureLeft`/
  `GestureRight` = 1), ele só solta partículas com a mão fechada: segure **Z**, ou feche a mão no VR.
- **Os de uma vez só** (nenhum sistema repete, como as pegadas): no VRChat uma animação liga a cada passo; aqui
  tocam de novo cada vez que o lugar anda um passo.
- **Mapas**: as cenas do Unity convertidas levam os ParticleSystem no `.glb` (extras `webc.particulas`); o mundo
  toca as partículas do mapa.

O motor (`js/particulas.js`) é nosso, feito com instâncias do three.js: duração, repetir, atraso, pré-aquecer,
espaço local ou do mundo, escala (hierarquia, local), vida, velocidade, tamanho (3D), giro, cor, gravidade, máximo;
emissão por segundo, por distância e rajadas (ciclos, intervalo, chance); formas (esfera, meia esfera, cone, cone
com volume, caixa, círculo, borda); velocidade, força e limite de velocidade ao longo da vida, cor, tamanho e giro
ao longo da vida, orbital e radial (girar em volta do centro, afastar ou aproximar); o ruído de verdade (um campo
3D com oitavas, frequência, rolagem, amortecer, eixos separados, e o quanto mexe a posição, o giro e o tamanho); colisão com o chão do mapa (ou com os planos do prefab), com quique;
sub-emissores (nascer, colisão, morte); folha de quadros (texture sheet); desenho virado para a câmera, esticado,
deitado, em pé e de malha (as malhas prontas do Unity). As curvas e os degradês do Unity (constante, curva, entre
duas, aleatório) são lidos como no Unity. As misturas vêm do shader: os embutidos pelo número e o `_Mode`, os
antigos de partícula (`_TintColor`, dobrado), os do pacote pela linha `Blend`, e, se o shader não veio, o
`_SrcBlend`/`_DstBlend` do material; uma máscara sem alfa (fundo preto) usa a luz como alfa.

- **Rastros (Trails)**: um rastro atrás de cada partícula, ou uma **fita** (Ribbon) ligando as partículas pela
  ordem em que nasceram (várias fitas, se o módulo pedir); a vida, a distância mínima entre os pontos, a largura e a
  cor ao longo do rastro, a largura pelo tamanho, herdar a cor, e a textura esticada ou repetida. O material do rastro
  é o segundo do renderer; sem o primeiro, só o rastro aparece.
- **Luzes (Lights)**: o módulo Lights acende luzes de verdade (do three.js) nas partículas, com a cor, o alcance e
  a força do Light do prefab (multiplicados pela cor, pelo tamanho e pelo alfa da partícula, se o módulo pedir).
  A cena tem um conjunto fixo de luzes (6; 2 no celular e no Quest), emprestadas a até 3 por sistema, para o shader
  não recompilar.
- **Vidro (GrabPass)**: os shaders que entortam o fundo (calor, buraco negro, água) copiam a tela e desenham a cópia
  deslocada pela textura normal (ou de ruído) do material, ou como uma lente, se não houver textura.

### Cenário e andar

(No jogo: dentro de uma sala o cenário é o da sala; trocar de personagem lá dentro mantém o cenário — antes, voltava o
último cenário aberto, o da primeira sala. O chat bot não tem cenário.)

*Movimento › Cenário (mapa)* abre um modelo 3D como lugar: **`.blend`** (Blender), **`.glb` / `.gltf`** (com Draco
e Meshopt), **`.fbx`**, **`.obj`**, **`.dae`**, **`.stl`**, **`.ply`**, **`.3ds`**, **`.3mf`**, **`.usdz`**, um **ZIP** com
o modelo e as texturas, ou um **`.unitypackage`** (o WEBC abre o pacote e lista os modelos de dentro). Tudo
é **convertido para `.glb`** ao abrir (veja "Converter mapas", abaixo). Mapas com o material **specular/glossiness**
(`KHR_materials_pbrSpecularGlossiness`, das exportações antigas do Sketchfab e do 3ds Max), que o three.js deixou de
abrir (vinham cinzas, sem textura), abrem com as texturas; ao salvar ou publicar, o `.glb` ganha também a versão padrão
do material, para abrir em qualquer programa. No retrato o cenário aparece atrás da
personagem; em **Andar pelo cenário** ela anda por ele:

| | |
|---|---|
| **W A S D** ou as setas | andar (em relação à câmera) |
| **Shift** | correr |
| **Espaço** | pular |
| **V** | voar, atravessando as paredes (numa sala, só quem criou): **Espaço** sobe, **C** desce, **Shift** mais rápido |
| arrastar | girar a câmera (ela não atravessa as paredes) |
| rodinha | aproximar e afastar |
| celular | direcional, botão de correr e botão de pulo na tela; voando, 🕊 e os botões de subir e descer |

- **Pés no chão (IK)**: as pernas se adaptam ao chão (cinemática inversa). Um raio desce sob cada pé; o quadril desce
  o quanto o pé mais baixo precisa, o joelho dobra (IK analítica de duas partes, coxa e canela) e o pé inclina com
  a rampa (até ~35°) quando está pisando. Num degrau, um pé fica em cima e o outro embaixo; numa rampa, os dois
  pisam inclinados. Vale para as personagens dos outros na sala. Pular e voar desligam aos poucos; dá para desligar
  em *Opções › Controle*.
- A personagem é uma cápsula que desliza no chão, nas paredes, nas rampas e nos degraus baixos. As malhas do mapa
  são juntadas numa árvore ([three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh)), então mapas grandes
  não pesam a cada quadro. Caiu para fora do mapa, volta ao começo.
- **Onde ela nasce**: no ponto de partida guardado ou, sem ele, no chão do meio do mapa. Num **mapa fechado** (uma
  casa, um salão com teto), o primeiro chão que se vê de cima é o telhado; por isso vale o chão que tem um teto por
  perto e onde ela cabe em pé: ela nasce **dentro**, não em cima. Se ainda não for o lugar certo, **voe** até lá
  (V, ou o botão *Voar* do painel) e use **Começar aqui**.
- **Tamanho** (os `.fbx` costumam vir em centímetros: use ÷ 10 / × 10), **girar**, **O mapa veio deitado** (para
  arquivos com o Z para cima, como `.stl` e `.ply`), **Posição do mapa** (X, Y e Z: o mapa inteiro anda e a
  personagem fica onde está, bom para encaixar o mapa em volta dela), **Começar aqui** (o ponto de partida) e a
  **velocidade** de andar ficam guardados por cenário. Sem cenário, há um chão simples.
- **Voar** (V): sem gravidade e atravessando as paredes, para entrar num mapa fechado, achar um lugar e marcar o
  começo. Parou de voar onde não há chão, cai e volta ao começo. Sozinho, sempre pode; **numa sala, só quem criou**
  (para quem visita, o V avisa e o botão some).
- **Na sala**, o cenário é o de quem criou: só essa pessoa muda o tamanho, o giro, a posição e o começo (*Sala ›
  Ajustar o cenário da sala*), e o ajuste chega a todos na hora, **sem baixar o mapa de novo** (quem estava andando
  volta ao começo, para não ficar dentro de uma parede). Para quem visita, esses controles ficam travados.
- Andar tem um movimento próprio (andar, correr, pular); os movimentos de um pacote podem ficar no lugar.
  A captura pela câmera funciona junto: você anda com as teclas e os braços e o rosto seguem a câmera.
- Rosto / Busto / Corpo voltam ao retrato.

### Companheiro (um bot que anda com você)

Em *Opções › Companheiro* (tecla **N**, ou o botão do canto) você escolhe quem anda com você no mapa: o **Y Bot** ou
uma das suas personagens VRoid (`.vrm`, com a roupa, as peças escondidas, as texturas e o ajuste do esqueleto que
você deixou). Ele aparece do seu lado e fica guardado: da próxima vez que você andar pelo cenário, ele volta.

- **Ordens**: **Seguir** (vem atrás de você, um pouco à direita; corre quando você corre ou fica longe; parado,
  vira a cabeça e o corpo para você), **Ficar aqui**, **Vir até mim**, **Ir até onde olho** (a janela fecha e ele vai
  até o ponto do mapa no meio da tela), **Passear** (anda por perto, até uns 5 m, e para de vez em quando) e
  **Acenar**. Recebendo uma ordem, ele fala (um balão com uma frase curta; dá para desligar).
- **Objetos do mapa** (os de pegar, dos mapas do Unity com VRC Pickup; veja "Objetos com física"): **Pegar e trazer** (vai até o
  objeto que a câmera aponta, ou o mais perto dele, pega com a mão, traz e entrega na sua frente), **Buscar e jogar
  para mim** (de longe, joga em arco para a sua mão: com a mão livre, você **pega no ar**), **Entregar**, **Jogar** e
  **Soltar aqui**. Na mão dele, você não pega o objeto; numa sala, os outros veem o objeto ir junto.
- **Animação**: escolha um movimento dos seus pacotes (Movimento › Pacotes de movimento: sentar, dançar, emotes do
  VRChat, `.vrma`, `.fbx`, `.bvh`) e **Tocar**; andar tira a animação, como a sua (para ele ficar fazendo, use
  *Ficar aqui*). **Imitar as minhas ações**: ele toca a mesma ação do menu de ações (B) que você, faz a mesma
  expressão e pula junto. Os movimentos de andar dos pacotes (parado, andando, correndo) servem para ele também.
- **Expressão**: as mesmas 9 da barra (feliz, rindo, brava...), por uns segundos.
- **Ajustes**: a distância ao seguir (1 a 4 m) e falar ou não.

O corpo dele é como o seu: uma cápsula com gravidade, que desliza no chão, nas paredes, nas rampas e nos degraus, os
pés no chão (IK) e o andar próprio. Não há mapa de caminhos: ele vai reto até o lugar, desvia do que estiver na frente
(raios em leque, insistindo no mesmo lado até contornar a parede), pula quando trava e, preso de vez, desiste e
avisa; seguindo você, se ficar preso ou muito longe (35 m), aparece do seu lado. Ninguém atravessa ninguém: você
não passa por ele, e ele empurra as bolas como você.

### Óculos de VR (Meta Quest)

O jogo também roda **dentro de um óculos de realidade virtual** (Meta Quest 2, 3, 3S e Pro, e outros com WebXR).
Abra o site no **navegador do próprio óculos**; dentro do jogo aparece o botão **VR** no canto (ele só aparece
quando o navegador tem realidade virtual). O site precisa estar em `https://` (ou em `localhost`): o navegador só
libera o VR em páginas seguras.

- **Visão 360°**: você olha para qualquer lado e a cabeça da personagem segue a sua (a câmera fica nos olhos dela;
  a cabeça some só para você, como na primeira pessoa). Virando muito a cabeça, ou andando, o corpo vira junto.
- **Seu tamanho**: a altura dos seus olhos vira a altura dos olhos da personagem (uma personagem pequena vê o mundo
  de baixo). Jogando sentado, use *Movimento › Recalibrar a altura* em pé uma vez, ou sentado para ficar assim.
- **Andar de verdade**: dar passos pela sala anda com a personagem (as paredes do mapa seguram); **se abaixar**
  abaixa a personagem, com as pernas dobrando e os pés no chão.
- **As mãos**: os controles levam as mãos da personagem (os braços dobram sozinhos, com o cotovelo para baixo); o
  gatilho fecha o indicador, o aperto (grip) fecha os outros dedos e encostar o polegar nos botões abaixa o
  polegar. Com o **rastreamento de mãos** do Quest (sem controle), as mãos e os dedos seguem os seus de verdade, e
  a pinça (polegar no indicador) aperta os botões e pega as coisas.
- **Controles**: analógico esquerdo anda (para onde a cabeça olha, ou para onde a mão esquerda aponta: *Movimento*)
  e, apertado, liga o correr; o direito vira 30°, 45° ou suave (voando: para cima sobe, para baixo desce);
  **A** pula, **X** voa (quem pode voar na sala), **B** abre as ações, **Y** abre o painel. O **aperto** pega um
  objeto com física do mapa perto da mão; soltar com a mão andando joga. Com um item na mão, o gatilho usa o item.
- **O painel** (na sua frente, apontando com o raio da mão e apertando o gatilho): *Expressões* (as 9 do jogo),
  *Ações* (os movimentos dos seus pacotes, como sentar e dançar), *Movimento* (voar, correr sempre, pular, cair como
  boneco de pano, o jeito de virar e de andar, recalibrar a altura), *Bate-papo* (as últimas mensagens e um
  teclado: *Enviar* manda para a sala, ou para a personagem no chat bot), *Opções* (os itens da janela Opções;
  um que abre uma janela da página fecha o VR, para a janela aparecer) e *Sair do VR*.
- **Na sala**, os outros veem a sua cabeça, os braços, as mãos e os dedos se mexendo (e você abaixada), mesmo sem
  óculos.

Sem óculos, dá para ver a ideia no computador com uma extensão que imita o WebXR (como a *Immersive Web
Emulator*). O teste `companhia_vr` usa um óculos de mentira.

### O céu (skybox do Unity)

No cenário (com um mapa aberto ou andando), o céu pode ser o **céu de um pacote do Unity** no lugar do degradê
azul de sempre (*Cenário › Céu*):

- **Solte o `.unitypackage` de um céu** no palco (ou *Cenário › Céu › Adicionar céu...*: `.unitypackage`, ZIP, os
  `.mat` + `.shader` + texturas soltos, ou uma foto). O WEBC acha o material de céu (o shader `"Skybox/..."` ou
  marcado com `PreviewType = Skybox`), guarda neste navegador e passa a usar.
- **O shader do céu roda de verdade**: o código HLSL é traduzido para o navegador (o mesmo tradutor dos shaders das
  peças, veja *O código dos shaders*), com os valores do `.mat`, as texturas e as **palavras-chave ligadas** no
  material (`#pragma multi_compile`, como o `_IS_BLOOM_ON`). Fica numa esfera que acompanha a câmera, atrás de
  tudo, e se mexe com o tempo (`_Time`) — por exemplo o *Night Building*: estrelas, aurora, prédios e lua.
- **Os céus prontos do Unity**: *Skybox/6 Sided* (seis imagens; o "Left" do Unity é o +X), *Skybox/Cubemap*
  (cubo em cruz 4:3 ou 3:4, em tira ou panorâmico), *Skybox/Panoramic* (a foto 360°) e *Skybox/Procedural* (o céu
  padrão do Unity, refeito aqui, com o sol da luz realista). Exposição, giro e cor (*Tint*) do material valem.
- **Uma foto solta** panorâmica (2:1) ou em cruz (4:3) também vira céu.
- **Num mundo do Unity convertido**, o céu da cena (*Lighting › Skybox Material*, o `RenderSettings` da `.unity`)
  vai junto **dentro do `.glb`**: abre com o mapa e, numa sala, todos veem o mesmo céu.
- **A escolha**: *Automático* (o céu do mapa, se ele tiver; senão o degradê), *Degradê simples* ou um céu da lista.
  *Apagar este céu* tira da lista.

Limites: texturas `.hdr`/`.exr` não abrem no navegador (o céu fica sem elas); um shader de céu que não traduz fica
com a textura dele como panorama (ou o degradê), e o motivo aparece no painel. Céus muito pesados (muitos laços por
pixel) podem deixar celulares lentos.

### Luz e sombras

No cenário (com um mapa aberto ou andando), a **luz realista** troca a luz de frente por um **sol que faz sombra**:
a personagem, as outras pessoas da sala e o próprio mapa fazem e recebem sombra, com céu azulado, chão quente e
tons mais naturais. No painel *Cenário* (e em *Exibir*):

- **Luz e sombras realistas**: liga e desliga tudo (desligada, volta a luz simples de antes, mais leve).
- **Sombras**: só as sombras (o sol continua). Sem elas, volta a sombra redonda embaixo da personagem.
- **Hora do dia**: *☀️ Dia*, *🌇 Fim de tarde* (sol baixo e alaranjado) e *🌙 Noite* (só um luar fraco: as luzes do
  mapa é que iluminam).
- **Direção do sol** e **altura do sol** (de 10° a 85°: baixo, sombras compridas; alto, sombras curtas).
- **Avançado**: a força e a cor do sol, do céu e do chão (a luz que vem de baixo), a **exposição** (mais claro ou
  mais escuro), o **tom das cores** (neutro, cinema/ACES, AgX ou sem ajuste) e a **qualidade da sombra do sol**
  (baixa, média ou alta).

A escolha fica guardada. No **celular** começa desligada, porque as sombras pesam; ligue se o aparelho aguentar.
No retrato de conversa (sem cenário) a luz é sempre a de frente.

### Luzes do mapa

Ao abrir um cenário, o WEBC **acha as luzes dele**, e de cada uma sai luz de verdade:

- 💡 as **lâmpadas que vêm no arquivo** (pontuais e spots do glTF, do FBX e do Blender: a conversão para `.glb` agora
  as mantém);
- ✨ as **superfícies que brilham** (materiais emissivos: lâmpadas, neon, janelas acesas, telas). Uma peça grande (uma
  faixa de neon, um teto de luz) vira várias luzes, uma a cada 2,5 m; um painel virado para um lado ilumina para
  aquele lado. Um mapa em que quase tudo brilha já vem com a luz pintada: aí o brilho não vira luz;
- 🏷️ as **peças com nome de luz** (lâmpada, luminária, lustre, abajur, vela, lanterna, tocha, fogueira, lareira...,
  também em inglês), com a cor de chama nas de fogo;
- 📍 as **suas**: *Pôr uma luz aqui* põe uma luz acima e na frente da personagem, na cor escolhida.

Para não pesar, ficam acesas **as mais perto da personagem** (*Acesas ao mesmo tempo*: 2 a 16; 4 no celular), e elas
trocam devagar enquanto ela anda. Também dá para mudar a **força** e o **alcance** de todas, apagar uma pela **lista
das luzes** e deixar as mais perto fazerem **sombra** (uma ou duas; precisa de *Sombras* ligado, e pesa: cada uma
desenha a cena mais seis vezes). Apagar, acender e pôr luzes fica guardado com o cenário; numa sala, só quem criou
mexe, e todos veem igual.

### Luz calculada por raios (ray tracing)

Ray tracing em tempo real não roda num navegador (nem num celular), mas dá para calcular **uma vez** e deixar pintado,
como os jogos fazem. Em *Luz calculada por raios*, **Calcular a luz**:

1. Os triângulos grandes do mapa são divididos, para caber detalhe (até o limite da qualidade: rápida, boa, alta).
2. Cada pedacinho lança **raios para cada luz do mapa** (todas, não só as mais perto), com **sombras suaves** (a luz
   tem tamanho: 1, 2 ou 4 raios por luz), para o **sol** e para o **céu** — o céu só entra por onde dá para vê-lo,
   então dentro de uma casa fica escuro e entra luz pelas janelas e portas.
3. O **rebote**: a luz que bateu nas paredes e no chão volta e clareia o que está em volta (*Rebote da luz*).
4. Uma passada tira o "chuvisco" (a média com os vizinhos virados para o mesmo lado).

O resultado fica pintado nos vértices do mapa, que passa a custar **quase nada** para desenhar (até mais leve que a
luz em tempo real). As personagens continuam com a luz em tempo real (o sol, o céu e as luzes do mapa mais perto) e a
sombra redonda embaixo delas. Quem brilha continua brilhando.

A luz calculada **fica guardada** com o cenário: com *Calcular sozinho ao abrir um cenário*, ela volta na hora (ou é
calculada em segundo plano, se ainda não houver). Mudar o tamanho, o giro ou o lugar do mapa tira a luz calculada;
mudar as luzes, o sol ou o céu a deixa **desatualizada** (o painel avisa). Numa casa de teste (uns 340 mil raios na
qualidade *rápida*), leva poucos segundos num computador; no celular e nas qualidades mais altas, mais.

### Converter mapas para `.glb`

O `.glb` (glTF binário, com as texturas dentro) é o formato em que o WEBC guarda e abre os cenários. Os outros
formatos são convertidos na página **Conversão** (converter mapa): **Baixar .glb** só converte; **Usar como
cenário** guarda e abre. *Cenário › Abrir cenário* abre o `.glb` pronto (e manda os outros formatos para a
Conversão); **Salvar em .glb** entrega o cenário aberto.

| De | Como |
|---|---|
| **`.blend`** (Blender) | **Com a ponte e o Blender instalado no aparelho** (o programa `blender` ou o módulo `bpy` do Python; `LNUX_APPS_BLENDER` aponta outro), é o próprio Blender que abre o arquivo e exporta: sai igual ao que ele mostra, com os modificadores aplicados. O arquivo é aberto sem rodar os scripts que traz. **Sem o Blender** (no celular, por exemplo), entra o **leitor próprio** de `.blend`, que roda no navegador |
| `.fbx`, `.obj` (+ `.mtl`), `.dae`, `.stl`, `.ply`, `.3ds`, `.3mf`, `.usdz` | pelos carregadores do three.js; os materiais viram materiais do glTF |
| `.gltf` com `.bin` e texturas soltas, `.glb` | juntados num arquivo só |
| `.zip`, `.unitypackage` | abertos antes; se houver vários modelos (ou uma cena `.unity`), você escolhe: **montar a cena do Unity**, **todos os modelos lado a lado** ou só um |

**As texturas do cenário convertido** (no painel da Conversão; a escolha fica guardada):

| Escolha | O que faz |
|---|---|
| **Tamanho máximo** (512, **1024**, 2048, 4096 px) | reduz as texturas maiores que isso (1024 é o padrão; 512 para celular) |
| **JPEG/PNG automático** (o padrão) | JPEG nas texturas que parecem foto (madeira, pedra, tecido: bem menores) e PNG onde há transparência usada (folhas, grades, vidro) ou áreas lisas (letreiros, logotipos: menores e sem borrão em PNG) |
| **KTX2** | as texturas viram KTX2 com Basis Universal (`KHR_texture_basisu`): comprimidas na própria placa de vídeo (bem menos memória de vídeo) e o arquivo menor. A cor em ETC1S, o relevo (normal map) em UASTC, com mipmaps. Mais lento para converter (o mapa do Popcorn Palace: ~50 s); o codificador (~3,4 MB) só é baixado na primeira vez. Um `.glb` pronto também pode ser regravado assim |
| **Como vieram** | PNG, sem reduzir (como antes) |

Cenários que já vêm com texturas **KTX2/Basis** abrem (o transcodificador escolhe o formato que a placa entende). O
resumo da conversão diz o que foi feito ("Texturas: 3 reduzidas para 1024 px, 12 em JPEG"). Num mundo do Unity, o
segundo mapa UV (o das luzes assadas, que não vêm) fica de fora: quase 20% a menos no arquivo.

O **leitor próprio de `.blend`** lê o "DNA" que cada arquivo traz (a descrição das estruturas da versão que o
gravou), então abre arquivos do Blender 2.6 ao 5.x, compactados (gzip ou zstd) ou não. Ele tira: as malhas, a
posição de cada objeto no mundo (inclusive filhos de outros objetos), o mapa UV, os materiais (cor, rugosidade,
metal e a imagem ligada à cor do Principled BSDF) e as texturas embutidas no arquivo (ou as que vierem junto, pelo
nome). **Não tira**: modificadores (espelho, matriz, subdivisão...), curvas, textos, metaballs, instâncias de
coleção, partículas e animações — para isso, use a conversão pelo Blender (instale o Blender e abra o WEBC
pelo LNUX) ou, no Blender, *Arquivo › Exportar › glTF 2.0*. O WEBC avisa quando converteu pelo leitor próprio.
Se as texturas do `.blend` ficam em arquivos separados, escolha as imagens junto com ele (ou embuta no Blender:
*Arquivo › Dados externos › Empacotar recursos*).

**Mapas do VRChat.** Um mundo publicado do VRChat (`.vrcw`) é um pacote fechado do motor Unity: malhas, materiais,
shaders e scripts num formato do próprio motor, que não abre fora dele (e baixar o mundo de outra pessoa fere os
termos do VRChat). O que dá para usar aqui são os **arquivos do projeto** do mundo: o `.blend` do Blender, os
modelos `.fbx`/`.obj`/`.dae` (direto ou de dentro do `.unitypackage`) ou a cena exportada do Unity com o
[UnityGLTF](https://github.com/KhronosGroup/UnityGLTF) ("Export scene as GLB") — o WEBC converte para `.glb`. De um `.unitypackage`, o WEBC
**monta a cena** (`.unity`): cada peça no lugar, girada e no tamanho que o Unity guardou (as instâncias de
prefab, com as mudanças da cena, e os prefabs dentro de prefabs), os cubos, esferas, cilindros e planos do próprio
Unity e os materiais `.mat` (cor e textura principal). Sem cena, dá para trazer **todos os modelos** do pacote lado a
lado. Os modelos sem `.mat` ganham as texturas pelo nome.

- **Mundos sem `.fbx`**: muitos pacotes de mundo trazem cada malha e cada textura no formato guardado pelo próprio
  Unity (`Mesh.asset`, `Texture2D.asset`). O WEBC lê as malhas (cruas ou comprimidas) e as texturas RGBA, RGB, DXT1 e
  DXT5; as comprimidas com *crunch* e as BC7 ainda não: no lugar entra a miniatura que o pacote traz (as cores
  certas, com pouca resolução).
- **Salas desligadas**: mundos com várias salas costumam guardá-las desligadas e ligar por script quando alguém
  entra. Um grupo desligado com muitas peças entra no mapa; o que tem cara de sobra (versão *old*, *debug*,
  *test*, a versão para *Quest*/celular, *occluder*) fica de fora.
- **A física vai junto** (nos "extras" do `.glb`): os colisores sólidos do Unity (Box, Sphere, Capsule, Mesh, fora os
  *Is Trigger* e as camadas que o VRChat deixa atravessar: *Pickup*, *Walkthrough*, *UI*...), os corpos com
  **Rigidbody** e os objetos com **VRC Pickup**, e o **ponto de nascer** do *VRC Scene Descriptor*. Veja *Plantas que
  dobram* e *Objetos com física* em Movimento.
- **Não vêm**: os shaders do Unity, os terrenos (Terrain), as luzes assadas (lightmaps), as articulações (portas e
  correntes com *HingeJoint*/*ConfigurableJoint*) e os scripts (Udon): portas, fechaduras e botões que um script
  abre ou liga ficam parados. Use só mapas que você tem o direito de usar.

### Ajustar esqueleto

*Movimento › Ajustar esqueleto* corrige o esqueleto de cada personagem. Vale para tudo (a pose parada, os
pacotes de movimento e a captura) e fica guardado com ela (e vai junto no ZIP exportado):

- **Braços em descanso**: de 0° (abertos em T) a 90° (colados no corpo). O padrão é 69°.
- **Proporções**: altura, cabeça, braços, mãos e pernas (com pernas mais compridas, o quadril sobe e os pés
  continuam no chão).
- **Correção por osso**: escolha o osso (ele fica marcado no esqueleto desenhado na tela) e gire em X, Y e Z;
  **Espelhar no outro lado** aplica o mesmo no osso do outro lado. Serve, por exemplo, para os braços de um pacote
  de movimento que atravessam a roupa, ombros caídos ou pés virados.

### O defeito dos braços para cima (VRM 0.x)

Os modelos **VRM 0.x** (os exportados pelo VRoid Studio "estável") olham para −Z e têm o braço esquerdo em −X; o
VRM 1.0 olha para +Z com o braço esquerdo em +X. O WEBC girava o modelo inteiro, mas as rotações dos ossos
continuavam espelhadas: nesses modelos os braços iam para **cima** em vez de para baixo, e a cabeça e o tronco
inclinavam ao contrário. Agora a pose é montada num espaço só (o do VRM 1.0) e convertida no fim, para os dois
tipos. Nos VRM 0.x do VRoid, a expressão "Surprised" (que vem como expressão própria) também passou a valer
como a "surpresa" padrão.


## IA: provedores e economia de tokens

O jeito rápido: a página **IA** (no alto do site, ou *IA › Conectar uma IA* e o selo da IA no chat bot), descrita no
começo. *IA › Provedores e chaves* tem tudo (o modelo, o endereço, listar modelos, testar):

| Provedor | Como |
|---|---|
| **ChatGPT (OpenAI)**, **Claude (Anthropic)**, **Gemini (Google)** | chave da API de cada um |
| **OpenRouter**, **Groq**, **DeepSeek**, **Mistral**, **xAI (Grok)**, **Together**, **Fireworks**, **Cerebras** | chave da API |
| **IA local**: **Ollama**, **LM Studio**, **llama.cpp** (`llama-server`) | roda no aparelho/computador; nada sai para a internet |
| **claude-code-router** | o roteador ([musistudio/claude-code-router](https://github.com/musistudio/claude-code-router)) ligado no aparelho (`ccr start`, porta 3456) vira um provedor: ele escolhe o modelo pelas regras dele |
| **Outro** | qualquer servidor compatível com a API da OpenAI (ou com a da Anthropic / Gemini) |

*Listar modelos* mostra os modelos do provedor, para não precisar decorar nomes. *Testar* faz um pedido curto.

**Para gastar menos** (a ideia vem do claude-code-router): em *IA › Rotas*, cada tipo de tarefa vai para um
modelo:

- **Padrão**: a conversa do dia a dia.
- **Leve**: reações aos toques, saudações e a análise da memória. Use um modelo barato ou local.
- **Pensar**: perguntas difíceis (explicar, calcular, comparar, código). Pode ser um modelo mais forte.
- **Contexto longo**: quando o contexto passa do limite que você definir.

E mais: o **motor local** responde o simples sem chamar a IA (0 tokens), e o contexto vai enxuto. Ele leva o
perfil, o resumo da memória, só os fatos e trechos antigos que têm a ver com a mensagem (busca BM25) e as
últimas trocas (8, por padrão). As reações a toque pela IA têm um intervalo mínimo; no meio, ela usa falas
prontas. No Claude, o perfil vai com *prompt caching*. No rodapé da conversa aparece quantos pedidos foram à IA
e quantos o motor local respondeu.

**Chaves.** Com a ponte, a chave fica em `~/.lnux-apps/ia.json` (permissão 600) e é a ponte que faz o pedido:
a chave nunca passa pelo navegador. Ela só é enviada para o mesmo endereço em que foi cadastrada. A ponte só
repassa para os provedores conhecidos, para programas do próprio aparelho (`127.0.0.1`) e para os endereços da
rede que você liberar. Sem a ponte, a chave fica guardada no navegador e o pedido vai direto ao provedor (a
tela avisa).

## Emoções, gestos e expressões

A IA escreve marcas no começo das frases, por exemplo `[feliz][acenar] Oi!`, e pode mudar no meio:
`[surpresa] Sério? [rindo] Que engraçado!`. As marcas não aparecem no chat nem são faladas, e o rosto muda na
hora em que chegam.

- **15 emoções**: neutra, feliz, rindo, tímida, triste, chorando, brava, surpresa, assustada, pensativa,
  apaixonada, animada, sonolenta, provocadora, confusa. Cada uma mexe nos parâmetros padrão do Live2D (boca,
  olhos, sobrancelhas, ângulo da cabeça e do corpo, bochecha corada) dentro dos limites do próprio modelo, então
  funciona em qualquer modelo. Algumas têm movimento próprio (rir, soluçar, tremer, cochilar).
- **12 gestos do corpo**: concordar, negar, inclinar, pular, tremer, suspirar, piscar, olhar em volta,
  encolher, aproximar, acenar, desviar o olhar.
- **Expressões do modelo** (`.exp3.json`): em *Personagem › Emoções*, cada emoção liga as expressões que você
  marcar (lágrimas, corações, estrelinhas...); o WEBC já sugere pelo nome. Os botões embaixo da
  personagem ligam e desligam à mão, várias ao mesmo tempo, como os atalhos do VTube Studio.
- Se a IA esquecer as marcas, a emoção é adivinhada pelo texto. Ações escritas como `*sorri*` também viram
  emoção ou gesto.
- Sempre: piscar, respirar, olhar para o seu dedo ou mouse, e a **boca acompanhando a voz**.

## Toques

Toque, toque duas vezes, segure, faça carinho (vai e volta) ou puxe:

| Área | Por exemplo |
|---|---|
| Cabeça | cafuné, bagunçar o cabelo |
| Chapéu / topo | mexer, tentar tirar |
| Orelhas | carinho, puxar (provocação) |
| Rosto e bochechas | cutucar, apertar, carinho |
| Ombros e braços | chamar a atenção, massagem |
| Mãos | "toca aqui", segurar a mão |
| Barriga e pés | cócegas |

Carinho aumenta o **afeto** (o coração no alto da tela), e provocação diminui. Provocar várias vezes seguidas
deixa ela brava; muito carinho, apaixonada. O afeto muda o jeito dela tratar você. As áreas se ajustam em
*Personagem › Áreas de toque* (arraste os retângulos) e aparecem em *Exibir › Mostrar áreas de toque*.

## Voz

| Gerador | |
|---|---|
| **Voz do navegador** | grátis; a boca mexe no ritmo das palavras |
| **ElevenLabs** | `eleven_flash_v2_5` (rápido e pela metade do preço), `eleven_multilingual_v2`, `eleven_v3` (entende emoções como `[laughs]`) |
| **OpenAI TTS** | `gpt-4o-mini-tts` muda o tom conforme a emoção; usa a mesma chave da IA |
| **VoiceStudio** | o [VoiceStudio](https://github.com/debpalash/VoiceStudio), de debpalash, rodando no aparelho (`http://127.0.0.1:3900`): vozes clonadas e desenhadas, sem internet. O WEBC usa a API dele, compatível com a da OpenAI |
| **Outro compatível com OpenAI** | Kokoro-FastAPI, openedai-speech... |
| **Voz do aparelho (ponte)** | `termux-tts-speak` ou `espeak` |

A resposta é falada **frase por frase**: a próxima frase é gerada enquanto a atual toca. A emoção muda o jeito
de falar. As frases curtas ficam guardadas, para não gastar créditos de novo. Cada personagem pode ter a própria voz
(*Personagem › Voz desta personagem*). Se o gerador falhar, a voz do navegador fala no lugar.

**Ouvir** usa o reconhecimento de fala do navegador (Chrome, Edge, Safari). No Chrome ele usa a internet.

## Memória

- Todas as conversas e toques ficam no **IndexedDB deste aparelho**, separados por personagem.
- **Ao abrir o app**, as mensagens que ainda não foram analisadas são relidas:
  - A **análise local** (sempre, 0 tokens) acha seu nome, idade, onde mora, trabalho, estudo, gostos, o que não
    gosta, favoritos, aniversário, bichos, pessoas da família e planos ("amanhã tenho prova").
  - Com uma IA, a **rota leve** atualiza também o **resumo** e o **afeto**, em blocos e só quando há conversa nova
    suficiente.
- Ela **cumprimenta** lembrando de você e pergunta dos planos ("e aí, como foi a prova?") quando você volta
  depois de um tempo.
- *Conversa › O que ela lembra*: ver e corrigir os fatos, o resumo e o afeto, ensinar algo, reanalisar, apagar.
  Também dá para **exportar e importar** (JSON) e, com a ponte, **copiar para uma pasta do aparelho**
  (`~/LNUX/Companhia/`), inclusive sozinho ao sair. *Conversa › Histórico* procura em tudo.
- *Conversa › Nova conversa* começa um assunto novo: o contexto recente recomeça, e a memória continua.

## Layouts e exibir

**Personagem e conversa** (lado a lado), **Foco na personagem** (a conversa flutua por cima) e **Celular**
(personagem em cima, conversa embaixo; entra sozinho em tela pequena). Também dá para:

- enquadrar em **Rosto**, **Busto** ou **Corpo**, com zoom pela rodinha do mouse e *Posição e tamanho*;
- trocar o fundo (inclusive tela verde, para gravar a tela, ou uma imagem sua);
- salvar uma foto PNG da personagem.

## Texturas grandes (personagem preta ou lenta)

Muitos modelos vêm com texturas enormes. O do VTube Studio usado nos testes, por exemplo, tem uma de
**4096 × 8192 px**, que ocupa 128 MB na placa de vídeo. Vários celulares só aceitam texturas de até 4096 px, ou não
têm memória de vídeo para isso. Aí a textura não sobe e a personagem aparece **toda preta**. Para evitar isso:

- **Ao abrir**, as texturas maiores que o limite viram uma cópia menor: até **2048 px no celular** e até
  **4096 px no computador**, nunca acima do que a placa de vídeo aceita. As coordenadas de textura do Live2D vão
  de 0 a 1, então a cópia serve no lugar da original, e na tela quase não muda. A cópia fica guardada no
  navegador, para não refazer a cada vez.
- **Depois do primeiro desenho**, o WEBC confere se as texturas chegaram à placa de vídeo. Se vierem pretas,
  ela tenta de novo com metade do tamanho, avisa e guarda o tamanho que funcionou.
- Se a placa de vídeo reiniciar por falta de memória, a personagem é recarregada com texturas menores.
- Trocar de personagem libera as texturas da anterior na memória de vídeo.
- *Exibir › Qualidade das texturas* (ou *Ajuda › Diagnóstico*) mostra a placa de vídeo, o maior tamanho que ela
  aceita, a memória do aparelho e o tamanho original e o usado de cada textura. Ali dá para escolher **Automática**,
  **Original**, **Alta (4096)**, **Média (2048)** ou **Leve (1024)** para cada personagem.

## O núcleo do Live2D (importante)

Os modelos Live2D precisam do **Live2D Cubism Core**, que é da Live2D Inc. e tem licença própria. Por isso ele
**não vem junto** com o LNUX-APPs. O WEBC carrega o núcleo na primeira fonte que der certo:

1. A cópia guardada pela ponte (`~/.lnux-apps/live2d/`). A ponte baixa do site oficial uma vez e depois funciona
   sem internet.
2. O arquivo que você escolheu, guardado no navegador.
3. `apps/companhia/vendor/live2dcubismcore.min.js`, se você puser lá (está no `.gitignore`).
4. O site oficial da Live2D (precisa de internet).

Sem internet e sem a ponte, baixe o [Cubism SDK for Web](https://www.live2d.com/en/sdk/download/web/) e escolha
o `live2dcubismcore.min.js` no aviso da tela. Usar o núcleo significa aceitar a licença da Live2D.

## Os modelos são dos autores deles

Os modelos que você importa ficam **só no seu aparelho**, e nada é enviado. Muitos modelos (como os vendidos no
BOOTH) proíbem redistribuir. Quando o `.vtube.json` diz "não compartilhar", o WEBC avisa ao importar e ao
exportar. O ZIP exportado (com um `companhia.json` com perfil, emoções, áreas e voz) é para levar a personagem
para outro aparelho seu.

## Arquivos

```
index.html, companhia.css
js/ik.js           a IK das pernas: os pés se adaptam ao chão do cenário (degraus, rampas), nossa personagem e as dos outros
js/vrm.js          palco 3D para personagens VRoid (.vrm): a pose em camadas (descanso, movimento, captura, gestos,
                   ajuste do esqueleto), expressões, toques, peças e texturas
js/captura.js      captura de movimento: câmera → MediaPipe (num Worker) → ossos, dedos, olhos e expressões do VRM
js/movimentos.js   pacotes de movimento: .vrma, .fbx, .bvh, .glb, .anim e .unitypackage viram movimentos que servem em qualquer personagem
js/animacao-unity.js  o conversor das animações Humanoid do Unity/VRChat (músculos → ossos do VRM) e a leitura do menu do VRChat
js/menu-radial.js  o menu radial de ações (tecla B): as animações convertidas para usar no jogo
js/particulas.js   as partículas do Unity: o leitor dos ParticleSystem (prefab e cena) e o motor (instâncias do three.js)
js/efeitos-particulas.js  os efeitos de partículas: importar, guardar, onde fica no corpo, punho, ligar e mandar para a sala
js/vr.js           o óculos de VR (WebXR, Meta Quest): cabeça 360°, tamanho pela altura, andar e se abaixar de verdade,
                   mãos e dedos (controles ou mãos de verdade, braços pela IK), os botões e o painel de dentro
js/gltf.js         o carregador de glTF dos mapas (Draco, Meshopt e o material specular/glossiness das exportações antigas)
js/mundo.js        cenário (mapas), colisão, andar (W A S D, Espaço), voar (V), onde nascer, câmera em terceira pessoa e controles de toque
js/luzes.js        as luzes do mapa (do arquivo, as que brilham, pelo nome, as suas), as mais perto acesas e a luz calculada por raios
js/conversor.js    conversor de mapas: .blend, .fbx, .obj, .dae, .stl, .ply, .3ds, .3mf, .usdz e glTF → .glb (um modelo ou todos juntos)
js/ceu.js          o céu (skybox) do Unity: o material de céu do pacote ou da cena, o shader traduzido numa esfera em volta da câmera ou os céus prontos (6 Sided, Cubemap, Panoramic, Procedural)
js/unity-cena.js   cenas do Unity (.unity, .prefab): cada peça no lugar, as formas do Unity, os materiais .mat e a física (colisores, Rigidbody, VRC Pickup)
js/unity-malha.js  as malhas guardadas pelo Unity (Mesh .asset, cruas ou comprimidas)
js/unity-textura.js as texturas guardadas pelo Unity (Texture2D .asset: RGBA, RGB, DXT1, DXT5; as outras pela miniatura)
js/ktx2.js         texturas KTX2 (Basis Universal): abrir cenários com elas e regravar um .glb com elas
js/conversao.js    a página Conversão do site: a prévia 3D, converter avatar e mapa (as opções), baixar e usar
js/editor-personagem.js  o Editor de personagem: trocar de avatar e escolher as peças (roupa, cabelo, olhos...), com o tamanho e o lugar de cada uma
js/sete-z.js       ler .7z (7-Zip) no navegador: LZMA2, LZMA, Copy, Deflate, BCJ, Delta, cabeçalho comprimido
js/rar.js          ler .rar (RAR5 e RAR4) sem compressão, no navegador
js/efeitos.js      os efeitos de shader no Editor (desenho, contorno, látex, cristal, fantasma, olhos, neon)
js/conversor-roupa.js  o conversor de roupas: vestir uma roupa ou um acessório num .vrm (ossos ligados, balanço)
js/quest.js        o conversor PC → Meta Quest: a classificação do Quest, juntar malhas, atlas, reduzir triângulos (QEM)
js/pagina-ia.js    a página IA: a IA ligada e conectar uma (o Gemini primeiro: a chave, conectar e testar)
js/ajuda-ia.js     a ajuda da IA no conversor (Gemini ou a IA configurada): ossos e texturas quando o arquivo não diz
js/colisao.js      o que segura a pessoa no cenário, e as plantas que dobram com o vento e com quem passa
js/fisica.js       os objetos com física do mapa: cair, rolar, ser empurrado, pegar (E), jogar, e o mesmo para todos na sala
js/companheiro.js  o companheiro: o bot que anda com você (seguir, ficar, ir, passear, pegar, trazer, jogar, animação, imitar)
js/texturas.js     a textura certa de cada material: pelo .mat do Unity ou pelo nome da imagem
js/shaders.js      os shaders do Unity nos avatares: a família (desenho, realista, sem luz), a biblioteca e a tradução para MToon/PBR
js/avatar.js       conversor de avatares: .unitypackage, .fbx e .glb com esqueleto → personagem .vrm (ossos, pose em T,
                   materiais .mat do Unity, texturas TGA/PSD, expressões, balanço)
js/sala.js         salas para jogar com outras pessoas: entrar, as personagens dos outros, posições, bate-papo
js/video.js        vídeo numa tela do cenário (YouTube, Vimeo, Twitch, arquivo): segue a personagem ou fica parada, igual para todos da sala
js/webc.js         o site do WEBC: cabeçalho, início (cartões, quadrados), novidades, perfil, transições e tela de carregamento
js/inicio.js       a tela de entrar (conta ou só o nome) e o nome de quem joga sem conta
js/jogo.js         a tela do jogo: a barra do alto com o ☰, as expressões de 1 a 9, o bate-papo e o vídeo no canto, a janela Opções
js/widgets.js      os widgets do início (relógio, salas, loja, amigos, salvos, notas)
js/temas.js        os temas (o do WEBC e os do VLC-Web, em temas/vlc-web-temas.css) e a paleta
js/idiomas.js      português, inglês e japonês: C.t() e a tradução sozinha do que aparece na tela
js/textos.js       o dicionário (português → inglês e japonês)
js/salas.js        a lista de salas (como a de servidores) e o formulário de criar uma sala com as opções
js/contas.js       contas: criar com o código por e-mail, entrar, esqueci a senha, perfil (foto, capa, bio...) e os
                   ajustes do dono (o e-mail que manda os códigos, idade mínima, exigir conta)
js/loja.js         loja de personagens, mundos e animações do servidor, com a prévia em 3D (a vitrine), publicar e
                   trazer mapas do Sketchfab
js/blend.js        leitor de arquivos .blend (Blender 2.6 ao 5.x), sem depender do Blender nem do navegador
js/estudio.js      os painéis do menu Movimento (captura, movimentos, cenário, esqueleto)
js/live2d.js       palco: núcleo, carregar o modelo (texturas no tamanho que a placa aguenta), sinais → parâmetros,
                   emoções, gestos, piscar, olhar, boca, toques
js/personagens.js  importar (ZIP, pasta, ponte), ler o vtube.json, guardar, trocar, exportar
js/ia.js           provedores, chaves, transporte (ponte/direto), streaming, roteador, marcas [emoção], motor local
js/voz.js          geradores de voz, fila frase a frase, boca pelo som, cache, reconhecimento de fala
js/memoria.js      IndexedDB, análise local e pela IA, BM25, visitas, exportar/importar, cópia no aparelho
js/reacoes.js      reações aos toques (área × gesto)
js/app.js          a tela: conversa, menus, janelas de ajustes
padrao/ybot.vrm    o Y Bot (Mixamo, convertido para VRM pelo js/avatar.js): a personagem de quem não escolhe nenhuma e o boneco do estúdio de itens
vendor/basis/      o transcodificador Basis Universal (abrir texturas KTX2), do three.js
vendor/ktx2-codificador.min.js e vendor/ktx2/  o codificador KTX2 (ktx2-encoder + Basis Universal), baixado só ao gravar em KTX2
vendor/            pixi.js 6 e pixi-live2d-display (MIT); three.js + three-vrm + three-vrm-animation + three-mesh-bvh
                   (MIT, three-vrm-pacote.min.js); MediaPipe Tasks Vision (Apache-2.0, mediapipe-visao.min.js) e o
                   decodificador Draco (Apache-2.0, draco/) — o Cubism Core e os ~30 MB do MediaPipe não vêm junto
```

Teste no Chromium (precisa de um modelo e do núcleo, que não estão no repositório):

```bash
LNUX_TESTE_MODELO=/caminho/modelo.zip LNUX_TESTE_NUCLEO=/caminho/live2dcubismcore.min.js python3 tests/testar_navegador.py companhia
```

As personagens VRoid têm testes próprios, que baixam o modelo de exemplo da pixiv (ou usam `LNUX_TESTE_VRM`):

```bash
python3 tests/testar_navegador.py companhia_vrm     # importar, roupas, emoções, toques
python3 tests/testar_navegador.py companhia_corpo   # menu Movimento
python3 tests/testar_navegador.py companhia_mapas   # conversor de mapas (.blend e outros → .glb)
python3 tests/testar_navegador.py companhia_sala    # salas: duas pessoas (dois navegadores) na mesma sala
python3 tests/testar_navegador.py companhia_avatar  # avatares do Unity (.unitypackage, .fbx) → .vrm
python3 tests/testar_navegador.py companhia_shaders    # os shaders: o .rar, a biblioteca (pacote no pacote), o material que diz o shader, os efeitos no Editor
python3 tests/testar_navegador.py companhia_7z         # o .7z: o leitor e a personagem, o mapa e a roupa em .7z
python3 tests/testar_navegador.py companhia_roupa      # o conversor de roupas: um rabo (acessório, com balanço) e uma camisa (ossos do corpo)
python3 tests/testar_navegador.py companhia_reorganizacao  # o chat bot sem o jogo, a página IA e o cenário da sala ao trocar de personagem
python3 tests/testar_navegador.py companhia_editor     # o Editor de personagem: peças por parte, as desligadas pelo autor, salvar e restaurar
python3 tests/testar_navegador.py companhia_roupa_encaixe  # roupas de outro arquivo vestidas no corpo (outra unidade, de costas, entrando no corpo) e o Tamanho e lugar
python3 tests/testar_navegador.py companhia_conversao  # a página Conversão: mapa e avatar, opções de textura, baixar e usar
python3 tests/testar_navegador.py companhia_avatar_extras  # avatares: ossos à mão, materiais pela cena, shaders (pacote e biblioteca), peles como variações; opacidade do menu
python3 tests/testar_navegador.py companhia_texturas  # texturas do cenário: tamanho máximo, JPEG/PNG automático e KTX2 (gravar e abrir)
python3 tests/testar_navegador.py companhia_fisica  # mundo do Unity sem .fbx: malhas/texturas .asset, colisores, plantas, bola, pegar e jogar
python3 tests/testar_navegador.py companhia_companheiro  # o companheiro: chamar, seguir, ficar, vir, ir, a parede, passear, pegar, trazer, jogar, animação, imitar
python3 tests/testar_navegador.py companhia_pacote  # pacotes com vários modelos (personagem, roupa, item, cena do Unity) e texturas pelo nome
python3 tests/testar_navegador.py companhia_loja    # loja (publicar, prévia 3D, usar) e o site publicado sozinho
python3 tests/testar_navegador.py companhia_contas  # contas: código por e-mail (servidor de e-mail de mentira), perfil
python3 tests/testar_navegador.py companhia_sketchfab  # Sketchfab de mentira: buscar, licenças, trazer para a loja, mapa com movimento numa sala
python3 tests/testar_navegador.py companhia_ik  # IK das pernas: um pé no degrau e o outro no piso, a rampa e a opção de desligar
python3 tests/testar_navegador.py companhia_vr  # o VR com um óculos de mentira: cabeça, tamanho, mãos e dedos, andar, abaixar, painel, bate-papo, mãos de verdade
python3 tests/testar_navegador.py companhia_quest  # PC → Meta Quest: medir, juntar malhas, atlas, reduzir triângulos, expressões, VRM 0.x e 1.0
python3 tests/testar_navegador.py companhia_particulas  # partículas: o leitor, os materiais, importar, o menu, o punho (Z), as pegadas, rastros, fita, luzes, ruído, orbital, o vidro, a sala e o mapa
```

O `companhia_sala` abre dois navegadores: um cria a sala com um cenário, o outro entra pelo link, e os dois se
veem andar, acenar, mudar de expressão e conversar; confere também que o modo de jogar não tem nada de IA. O
`companhia_avatar` monta um avatar no jeito dos do VRChat (`.fbx` em centímetros, de costas, braços em A, ossos
com nomes do Blender, formas do rosto, materiais `.mat` e texturas PNG, TGA e PSD) e confere a personagem
convertida: de frente, braços para baixo, pés no chão, textura do lado certo, expressões, balanço e licença.

O `companhia_corpo` monta os próprios arquivos de teste (um boneco VRM 0.x só de ossos, um `.bvh`, um cenário
`.glb` e um `.unitypackage`), então a maior parte roda sem internet: braços para baixo no VRM 0.x, captura com
resultados de mentira (braço, dedos, espelho, pernas), movimentos, andar/correr/pular/parede, esqueleto. Com
internet ele ainda usa o modelo e o `.vrma` de exemplo da pixiv (rosto) e faz a captura de verdade: uma foto de
exemplo do MediaPipe vira a câmera do Chromium e a personagem copia a pose (`LNUX_TESTE_SEM_CAMERA=1` pula).

O `companhia_mapas` usa dois `.blend` de verdade guardados em `tests/dados/` (salvos pelo Blender 4.2 e pelo 5.3,
que gravam as malhas de jeitos diferentes; `gerar_blend.py` mostra como foram feitos) e monta os outros formatos
na hora. Se o aparelho tiver o Blender (ou o módulo `bpy`), ele confere também a conversão feita por ele.

## O que ainda não faz

- **Modelos Cubism 2** (`.moc` / `model.json`) não abrem; só Cubism 3 e 4.
- **Itens de roupa do VRoid Studio** (`.vroidcustomitem`) só abrem no VRoid Studio. Aqui entram a personagem
  exportada (`.vrm`) e as texturas do pacote.
- **Mundos publicados do VRChat** (`.vrcw`) e cenas montadas do Unity não abrem; só os arquivos do projeto
  (`.blend`, `.fbx`, `.obj`, glTF...; veja "Mapas do VRChat"). Texturas KTX2/Basis nos `.glb` ainda não abrem.
- **`.blend` sem o Blender instalado**: o leitor próprio não aplica modificadores nem lê curvas, textos, instâncias
  de coleção e materiais além do Principled simples (veja "Converter mapas"). `.max`, `.c4d` e `.ma/.mb` não abrem:
  exporte desses programas em `.fbx` ou glTF.
- **No VR**: o corpo segue a cabeça e as mãos (sem rastrear a cintura e os pés: as pernas andam pelo movimento de
  andar); o painel faz o que o jogo faz, mas as janelas da página (lojas, editores, conversão) abrem fora do VR. Os
  personagens Live2D (2D) não entram no VR.
- **PC → Meta Quest**: sai um `.vrm` leve, não o pacote do VRChat para Android (esse só o Unity gera); as malhas
  sem pele (presas num osso pelo nó) não são juntadas às outras, e a classificação é uma estimativa parecida com a do
  VRChat (a memória das texturas conta ~1 byte por pixel, como as comprimidas do Quest).
- **Companheiro**: numa sala, só você vê o seu (ele não vai para os outros); sem mapa de caminhos, num labirinto
  ou numa casa com várias portas ele pode desistir (aí, chame com *Vir até mim*: preso, ele aparece do seu lado).
  Não entra no VR como ajudante de mãos (no VR, ele anda e segue igual, mas as ordens ficam na janela do jogo).
- **Partículas**: ainda não fazem as colisões com as paredes (só com o chão); o vidro (GrabPass) não aparece no VR
  (lá não dá para copiar a tela); os rastros morrem junto com a partícula, mesmo quando o módulo pede para ficarem
  (`dieWithParticles` desligado). Os shaders próprios do pacote não rodam nas partículas: fica a mistura deles (somar, transparente,
  multiplicar) com a cor e a textura (e os que processam a tela inteira, como a água "fluida" que desenha dados
para um GrabPass seguinte, ficam invisíveis). A forma de malha (Mesh/Skinned Mesh) vira esfera, e o "punho" vale para o
  pacote todo (não para cada prefab).
- **Movimentos `.vmd`** (MikuMikuDance) não abrem; converta para `.vrma`, `.fbx` ou `.bvh`. Dos `.anim` do Unity,
  só os Humanoid em texto (os de objetos, rosto ou parâmetros, os comprimidos e os binários ficam de fora).
- **Captura de movimento**: é de uma câmera só, então a profundidade (um braço para a frente, as pernas) é
  estimada; mãos muito rápidas ou escondidas somem por instantes; uma pessoa por vez. Não há ainda gravação da
  captura em arquivo nem entrada de rastreadores externos (VMC/OSC).
- As físicas de roupa além das do próprio VRM (spring bones) ainda não estão incluídas. Nos avatares do Unity, as
  físicas do VRChat (PhysBones) e os efeitos dos shaders (lilToon, Poiyomi) não vêm; o balanço é dado pelos nomes
  dos ossos.
- **Salas**: só bate-papo por texto (ainda não há voz entre as pessoas) e a sala vive no servidor de quem criou:
  para pessoas de fora, o servidor precisa estar num endereço que elas alcancem (o túnel do LNUX ou a rede de casa).
- **Loja**: não há preço nem comentários nos itens.
- **Personagens do VRoid Hub e do BOOTH** não vêm direto para a loja. O VRoid Hub tem uma API oficial, mas ela pede
  um app registrado na pixiv (com a aprovação deles) e proíbe guardar os modelos, então eles não poderiam ficar na
  loja. O BOOTH não tem API (só a página da loja) e quase tudo nele é vendido com licença que não deixa redistribuir:
  baixe pelo site e importe o `.vrm` ou o `.unitypackage` como já faz.
- **IA rodando dentro do navegador** (WebLLM/WebGPU) não está incluída: modelos assim pesam vários GB e não
  rodam na maioria dos celulares. A IA local é pelo Ollama, LM Studio ou llama.cpp, que rodam no aparelho ou num
  computador da rede.
- **Ouvir** depende do navegador (o Firefox não tem reconhecimento de fala). A transcrição por API (Whisper)
  ainda não está ligada.
- Nas personagens **Live2D**, o rastreamento pela câmera e os **movimentos `.motion3.json`** além do movimento
  parado ainda não estão incluídos (a captura de movimento é das personagens VRoid).
- Os modelos de exemplo e o núcleo do Live2D não vêm junto (licenças).
