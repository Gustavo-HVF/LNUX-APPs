/*
 * WEBC — o dicionário: cada texto em português → [English, 日本語]. js/idiomas.js usa este dicionário para C.t() e
 * para traduzir sozinho o que aparece na página. C.PADROES: os textos com partes que mudam ($1, $2...).
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const T = (C.TEXTOS = C.TEXTOS || {});
  C.PADROES = C.PADROES || [];

  // ── o site: cabeçalho, início, entrar, perfil, carregamento ──────────
  Object.assign(T, {
    "LOJA": ["STORE", "ストア"], "SALA": ["ROOMS", "ルーム"], "PERFIL": ["PROFILE", "プロフィール"],
    "Loja": ["Store", "ストア"], "Sala": ["Rooms", "ルーム"], "Perfil": ["Profile", "プロフィール"], "Salas": ["Rooms", "ルーム"],
    "Início": ["Home", "ホーム"], "WEBC — início": ["WEBC — home", "WEBC — ホーム"], "Páginas": ["Pages", "ページ"],
    "Tema": ["Theme", "テーマ"], "Temas": ["Themes", "テーマ"], "os mesmos do VLC-Web": ["the same as VLC-Web", "VLC-Web と同じ"],
    "Idioma": ["Language", "言語"], "Visitante": ["Guest", "ゲスト"], "Você: {nome}": ["You: {nome}", "あなた: {nome}"],
    "Personagens, mapas e animações": ["Characters, maps and animations", "キャラクター、マップ、アニメーション"],
    "Entre numa sala ou crie a sua": ["Join a room or create your own", "ルームに入るか、自分で作ろう"],
    "Sua foto, bio, salvos e amigos": ["Your photo, bio, saved items and friends", "写真、自己紹介、保存したもの、フレンド"],
    "Meu perfil": ["My profile", "マイプロフィール"], "Entrar na conta": ["Log in", "ログイン"], "Criar conta": ["Create account", "アカウント作成"],
    "Contas e e-mail do servidor...": ["Server accounts and e-mail...", "サーバーのアカウントとメール..."],
    "Conversar com a personagem (chat bot)": ["Talk to the character (chat bot)", "キャラクターと話す（チャットボット）"],
    "Sair da conta": ["Log out", "ログアウト"], "Sair da sala": ["Leave the room", "ルームを出る"], "Voltar à sala": ["Back to the room", "ルームに戻る"],
    "Você está na sala": ["You are in the room", "入室中のルーム:"], "Entrar": ["Log in", "ログイン"], "Jogar sem conta": ["Play without an account", "アカウントなしで遊ぶ"],
    "Entre numa sala, escolha uma personagem e ande pelos mapas com outras pessoas.": ["Join a room, pick a character and walk around the maps with other people.", "ルームに入り、キャラクターを選んで、ほかの人とマップを歩き回ろう。"],
    "Este servidor pede uma conta para jogar: entre ou crie a sua.": ["This server requires an account to play: log in or create one.", "このサーバーで遊ぶにはアカウントが必要です。ログインするか作成してください。"],
    "O servidor não respondeu.": ["The server did not respond.", "サーバーが応答しませんでした。"],
    "Entre na sua conta para ter um perfil: foto, bio, os itens que você salvar na loja e amigos.": ["Log in to have a profile: photo, bio, the items you save in the store and friends.", "ログインするとプロフィールが使えます：写真、自己紹介、ストアで保存したもの、フレンド。"],
    "Este servidor não tem contas.": ["This server has no accounts.", "このサーバーにはアカウント機能がありません。"],
    "Carregando...": ["Loading...", "読み込み中..."], "Essa conta não existe.": ["This account does not exist.", "このアカウントは存在しません。"],
    "Editar perfil": ["Edit profile", "プロフィールを編集"], "✓ Amigos (desfazer)": ["✓ Friends (remove)", "✓ フレンド（解除）"],
    "Pedido enviado (cancelar)": ["Request sent (cancel)", "申請済み（取り消す）"], "Aceitar o pedido de amizade": ["Accept friend request", "フレンド申請を承認"],
    "Adicionar amigo": ["Add friend", "フレンドに追加"], "Bio": ["Bio", "自己紹介"], "Sem bio.": ["No bio.", "自己紹介はまだありません。"],
    "conta desde {data}": ["member since {data}", "{data} から利用"], "Salvos": ["Saved", "保存済み"], "Amigos": ["Friends", "フレンド"],
    "Pedidos de amizade": ["Friend requests", "フレンド申請"], "Personagens": ["Characters", "キャラクター"], "Mapas": ["Maps", "マップ"], "Animações": ["Animations", "アニメーション"],
    "Nada salvo ainda.": ["Nothing saved yet.", "まだ何も保存していません。"], "A loja não respondeu.": ["The store did not respond.", "ストアが応答しませんでした。"],
    "Nenhum amigo ainda.": ["No friends yet.", "フレンドはまだいません。"], "Aceitar": ["Accept", "承認"], "Recusar": ["Decline", "拒否"],
    "pedido enviado": ["request sent", "申請済み"], "Cancelar": ["Cancel", "キャンセル"], "Nenhum pedido.": ["No requests.", "申請はありません。"],
    "Procurando a sala...": ["Looking for the room...", "ルームを探しています..."], "Entrando na sala": ["Entering the room", "入室中"],
    "Entrando...": ["Entering...", "入室しています..."], "Abrindo o cenário...": ["Opening the map...", "マップを開いています..."],
    "Preparando a sua personagem...": ["Getting your character ready...", "キャラクターを準備しています..."], "Criando a sala...": ["Creating the room...", "ルームを作成しています..."],
    "web chat": ["web chat", "web chat"], "pesquisa": ["search", "検索"], "filtro": ["filter", "絞り込み"], "ou": ["or", "または"],
  });

  // ── a loja ───────────────────────────────────────────────────────────
  Object.assign(T, {
    "Personagem": ["Character", "キャラクター"], "Mapa": ["Map", "マップ"], "Animação": ["Animation", "アニメーション"], "Novo": ["New", "新着"],
    "Usar esta personagem": ["Use this character", "このキャラクターを使う"], "Usar este mapa": ["Use this map", "このマップを使う"], "Usar esta animação": ["Use this animation", "このアニメーションを使う"],
    "por {autor}": ["by {autor}", "{autor} さん"], "sem autor": ["no author", "作者なし"], "Curtir": ["Like", "いいね"], "Descurtir": ["Unlike", "いいねを取り消す"],
    "Curtido": ["Liked", "いいね済み"], "baixaram": ["downloads", "ダウンロード"], "Quantas pessoas baixaram": ["How many people downloaded", "ダウンロードした人数"],
    "Procurar na loja": ["Search the store", "ストアを検索"], "Fechar a loja": ["Close the store", "ストアを閉じる"], "Fechar": ["Close", "閉じる"],
    "＋ Publicar": ["＋ Publish", "＋ 公開"], "Publicar": ["Publish", "公開"], "Publicar na loja": ["Publish to the store", "ストアに公開"], "Publicando na loja": ["Publishing to the store", "ストアに公開中"],
    "Ordenar:": ["Sort:", "並び替え:"], "Mais curtidos": ["Most liked", "いいねが多い順"], "Mais baixados": ["Most downloaded", "ダウンロードが多い順"], "Mais novos": ["Newest", "新しい順"], "Nome": ["Name", "名前"],
    "Só os que eu salvei no perfil": ["Only what I saved to my profile", "プロフィールに保存したものだけ"], "Só os que eu salvei": ["Only what I saved", "保存したものだけ"],
    "Entre na sua conta para curtir.": ["Log in to like.", "いいねするにはログインしてください。"],
    "Nada com esse nome.": ["Nothing with that name.", "その名前のものはありません。"], "Nada com o {tag}.": ["Nothing with {tag}.", "{tag} のものはありません。"],
    "Ainda não há {tipo} na loja.": ["There are no {tipo} in the store yet.", "ストアにはまだ{tipo}がありません。"],
    "Seja a primeira pessoa a publicar: ＋ Publicar.": ["Be the first to publish: ＋ Publish.", "最初に公開しよう: ＋ 公開"],
    "Deixar quem tem conta publicar": ["Let people with an account publish", "アカウントを持っている人も公開できるようにする"],
    "Quem tem conta pode publicar na loja.": ["People with an account can publish to the store.", "アカウントを持っている人はストアに公開できます。"], "Só você publica na loja agora.": ["Only you can publish to the store now.", "今はあなただけがストアに公開できます。"],
    "Carregando a prévia...": ["Loading the preview...", "プレビューを読み込み中..."], "Baixar o arquivo": ["Download the file", "ファイルをダウンロード"],
    "Apagar da loja": ["Remove from the store", "ストアから削除"], "Apagar": ["Delete", "削除"], "Voltar à loja": ["Back to the store", "ストアに戻る"],
    "Salvar no perfil": ["Save to profile", "プロフィールに保存"], "Salvo no perfil": ["Saved to profile", "プロフィールに保存済み"],
    "Salvo no seu perfil.": ["Saved to your profile.", "プロフィールに保存しました。"], "Saiu do seu perfil.": ["Removed from your profile.", "プロフィールから外しました。"],
    "Os # deste item": ["The # of this item", "このアイテムの #"], "Separe por espaço ou vírgula (até 12)": ["Separate with spaces or commas (up to 12)", "スペースかカンマで区切る（12個まで）"],
    "Salvar": ["Save", "保存"], "Baixando \"{nome}\"": ["Downloading \"{nome}\"", "「{nome}」をダウンロード中"],
    "Apagar \"{nome}\" da loja? Quem já usou continua com a cópia dele.": ["Remove \"{nome}\" from the store? People who already use it keep their copy.", "「{nome}」をストアから削除しますか？すでに使っている人の分は残ります。"],
    "\"{nome}\" saiu da loja.": ["\"{nome}\" was removed from the store.", "「{nome}」をストアから削除しました。"], "A prévia não abriu: {erro}": ["The preview did not open: {erro}", "プレビューを開けませんでした: {erro}"],
    "Arraste para girar; a rodinha aproxima. Usar guarda a personagem entre as suas.": ["Drag to rotate; scroll to zoom. Use adds the character to yours.", "ドラッグで回転、ホイールでズーム。「使う」で自分のキャラクターに追加します。"],
    "Arraste para girar; a rodinha aproxima. Usar guarda o mapa em Movimento › Cenário.": ["Drag to rotate; scroll to zoom. Use saves the map in Motion › Map.", "ドラッグで回転、ホイールでズーム。「使う」でマップを「モーション › マップ」に保存します。"],
    "A animação, num boneco. Usar guarda em Movimento › Pacotes de movimento.": ["The animation, on a dummy. Use saves it in Motion › Motion packs.", "人形でアニメーションを再生。「使う」で「モーション › モーションパック」に保存します。"],
    "O que publicar": ["What to publish", "公開するもの"], "Qual": ["Which", "どれ"], "Nome na loja": ["Name in the store", "ストアでの名前"], "Seu nome (autor)": ["Your name (author)", "あなたの名前（作者）"],
    "Descrição": ["Description", "説明"], "Conte o que é (opcional)": ["Say what it is (optional)", "どんなものか書く（任意）"], "Escolha...": ["Choose...", "選択..."], "(nenhuma ainda)": ["(none yet)", "（まだありません）"],
    "Um arquivo do seu aparelho...": ["A file from your device...", "端末のファイル..."], "Escolha o que publicar.": ["Choose what to publish.", "公開するものを選んでください。"],
    "Escolha o que publicar (e espere a prévia).": ["Choose what to publish (and wait for the preview).", "公開するものを選んでください（プレビューを待ってください）。"],
    "# (categorias)": ["# (categories)", "#（カテゴリー）"], "# para achar (separe por espaço)": ["# to be found (separate with spaces)", "検索用の #（スペースで区切る）"],
    "Ex.: quem pesquisar fnaf acha o que tem #fnaf, mesmo sem fnaf no nome.": ["E.g.: searching fnaf finds what has #fnaf, even without fnaf in the name.", "例：fnaf で検索すると、名前に fnaf がなくても #fnaf が付いたものが見つかります。"],
    "Quem entrar no WEBC pode ver, curtir e baixar. A miniatura é tirada da prévia (gire antes, se quiser). Publique só o que você pode compartilhar.": ["Anyone on WEBC can see, like and download it. The thumbnail is taken from the preview (rotate it first if you like). Only publish what you are allowed to share.", "WEBC の誰でも見たり、いいねしたり、ダウンロードしたりできます。サムネイルはプレビューから作られます（先に回してもOK）。共有してよいものだけ公開してください。"],
    "A loja não respondeu (o servidor está ligado?).": ["The store did not respond (is the server on?).", "ストアが応答しませんでした（サーバーは起動していますか？）。"],
    "Esse arquivo não é uma personagem VRM.": ["This file is not a VRM character.", "このファイルは VRM キャラクターではありません。"], "Personagem para publicar (.vrm, ZIP, .unitypackage ou .fbx)": ["Character to publish (.vrm, ZIP, .unitypackage or .fbx)", "公開するキャラクター（.vrm、ZIP、.unitypackage、.fbx）"],
  });

  // ── as salas ─────────────────────────────────────────────────────────
  Object.assign(T, {
    "Procurar sala": ["Search rooms", "ルームを検索"], "Atualizar a lista": ["Refresh the list", "一覧を更新"], "＋ Criar sala": ["＋ Create room", "＋ ルームを作成"],
    "Fechar a lista de salas": ["Close the room list", "ルーム一覧を閉じる"], "Seu nome": ["Your name", "あなたの名前"], "Como os outros vão te ver": ["How others will see you", "ほかの人に見える名前"],
    "Sua personagem": ["Your character", "あなたのキャラクター"], "🛍️ Personagens da loja": ["🛍️ Store characters", "🛍️ ストアのキャラクター"],
    "Ver as personagens da loja, em 3D, e escolher uma": ["See the store characters in 3D and pick one", "ストアのキャラクターを 3D で見て選ぶ"],
    "Boneco simples (padrão)": ["Simple dummy (default)", "シンプルな人形（標準）"], "Importar uma personagem (.vrm, ZIP ou avatar do Unity)...": ["Import a character (.vrm, ZIP or Unity avatar)...", "キャラクターを読み込む（.vrm、ZIP、Unity アバター）..."],
    "Tem o link de uma sala privada? Cole aqui": ["Have a private room link? Paste it here", "非公開ルームのリンクがある？ここに貼り付け"], "Link ou código da sala": ["Room link or code", "ルームのリンクかコード"],
    "Entrar pelo link": ["Join by link", "リンクで入室"], "Cole o link (ou o código) da sala.": ["Paste the room link (or code).", "ルームのリンク（またはコード）を貼り付けてください。"],
    "sala|Entrar": ["Join", "入室"], "Entrar na sala": ["Join the room", "ルームに入る"], "Cheia": ["Full", "満員"], "Sua": ["Yours", "あなたの"], "Tem senha": ["Has a password", "パスワードあり"],
    "chão simples": ["plain floor", "シンプルな床"], "sem bate-papo": ["no chat", "チャットなし"], "privada": ["private", "非公開"], "sala aberta": ["open room", "公開ルーム"], "Pessoas": ["People", "人数"],
    "Nenhuma sala pública aberta agora.": ["No public rooms open right now.", "今は公開ルームがありません。"], "Nenhuma sala com esse filtro.": ["No rooms match this filter.", "この条件のルームはありません。"],
    "Crie a sua no ＋ do alto (Criar sala).": ["Create yours with the ＋ at the top (Create room).", "上の ＋（ルームを作成）で自分のルームを作ろう。"], "Peça o link de uma sala a quem criou.": ["Ask the creator for a room link.", "作った人にルームのリンクをもらってください。"],
    "Só com vagas": ["Only with free spots", "空きがあるルームだけ"], "Sem senha": ["No password", "パスワードなし"], "Mais pessoas": ["Most people", "人数が多い順"], "Mais novas": ["Newest", "新しい順"],
    "{n} de {max} salas abertas": ["{n} of {max} rooms open", "{max} 室中 {n} 室が開いています"], "Deixar quem entra pelo link criar salas": ["Let people who come through the link create rooms", "リンクから来た人もルームを作れるようにする"],
    "Quem entra pelo link pode criar salas.": ["People who come through the link can create rooms.", "リンクから来た人もルームを作れます。"], "Só você cria salas agora.": ["Only you can create rooms now.", "今はあなただけがルームを作れます。"],
    "Contas e e-mail...": ["Accounts and e-mail...", "アカウントとメール..."], "Este servidor pede uma conta para jogar: entre na sua ou crie uma.": ["This server requires an account to play: log in or create one.", "このサーバーで遊ぶにはアカウントが必要です。ログインするか作成してください。"],
    "O nome da sua conta (mude em Meu perfil).": ["Your account name (change it in My profile).", "アカウント名（マイプロフィールで変更できます）。"],
    "Diga o seu nome (como os outros vão te ver).": ["Enter your name (how others will see you).", "名前を入力してください（ほかの人に表示されます）。"],
    "A sala do seu link": ["The room from your link", "リンクのルーム"], "A sala do seu link não está mais aberta (quem criou fechou, ou o servidor foi reiniciado). Veja as outras abaixo.": ["The room from your link is no longer open (its creator closed it or the server restarted). See the others below.", "リンクのルームはもう開いていません（作成者が閉じたか、サーバーが再起動しました）。下のほかのルームを見てください。"],
    "Essa sala não existe mais (ou o código está errado).": ["This room no longer exists (or the code is wrong).", "このルームはもうありません（またはコードが間違っています）。"],
    "Esta sala tem senha": ["This room has a password", "このルームにはパスワードがあります"], "Senha": ["Password", "パスワード"], "Senha errada. Tente de novo.": ["Wrong password. Try again.", "パスワードが違います。もう一度どうぞ。"],
    "Nome da sala": ["Room name", "ルーム名"], "Ex.: Praça da Ana": ["E.g.: Ana's square", "例：アナの広場"], "Descrição da sala": ["Room description", "ルームの説明"], "O que vai rolar (opcional)": ["What's happening (optional)", "何をするか（任意）"],
    "Quem vê a sala": ["Who sees the room", "公開範囲"], "🌐 Pública": ["🌐 Public", "🌐 公開"], "🔒 Privada": ["🔒 Private", "🔒 非公開"], "aparece na lista de salas": ["shows up in the room list", "ルーム一覧に表示されます"],
    "só entra quem tiver o link": ["only people with the link can join", "リンクを知っている人だけ入れます"], "Senha (opcional)": ["Password (optional)", "パスワード（任意）"], "Senha da sala": ["Room password", "ルームのパスワード"],
    "Tem senha: escreva outra para trocar": ["Has a password: type another to change it", "パスワードあり：変更するには新しく入力"], "Tirar a senha": ["Remove the password", "パスワードを外す"],
    "Pessoas na sala (no máximo)": ["People in the room (maximum)", "ルームの最大人数"], "Quantas pessoas cabem": ["How many people fit", "入れる人数"], "Bate-papo por texto": ["Text chat", "テキストチャット"],
    "Quem entra pode pôr vídeos na tela": ["Anyone who joins can put videos on a screen", "参加者は誰でもスクリーンに動画を流せる"],
    "Desligado, só você (quem criou) põe um vídeo (YouTube, Vimeo...) numa tela da sala.": ["When off, only you (the creator) can put a video (YouTube, Vimeo...) on a screen in the room.", "オフのときは、作成者のあなただけがルームのスクリーンに動画（YouTube、Vimeo など）を流せます。"],
    "Cenário": ["Map", "マップ"], "Cenário da sala": ["Room map", "ルームのマップ"], "Chão simples (sem cenário)": ["Plain floor (no map)", "シンプルな床（マップなし）"], "Meus cenários": ["My maps", "マイマップ"], "Mundos da loja": ["Store maps", "ストアのマップ"],
    "🌱 O chão simples: um piso liso, sem paredes.": ["🌱 The plain floor: a flat floor, no walls.", "🌱 シンプルな床：壁のない平らな床。"],
    "Arraste a prévia para girar. Os seus cenários vêm de Movimento › Cenário; os mundos, da loja deste servidor.": ["Drag the preview to rotate. Your maps come from Motion › Map; the others, from this server's store.", "プレビューはドラッグで回転。自分のマップは「モーション › マップ」から、ほかはこのサーバーのストアから。"],
    "Criar uma sala": ["Create a room", "ルームを作成"], "Opções da sala": ["Room options", "ルームの設定"], "Criar e entrar": ["Create and join", "作成して入室"], "Dê um nome para a sala.": ["Give the room a name.", "ルームに名前を付けてください。"],
    "Trocar o cenário da sala": ["Change the room map", "ルームのマップを変更"], "Trocar": ["Change", "変更"],
  });

  // ── padrões (textos com partes que mudam) ────────────────────────────
  C.PADROES.push(
    [/^Sala de (.+)$/, "$1's room", "$1 のルーム"],
    [/^Senha de "(.+)"$/, "Password for \"$1\"", "「$1」のパスワード"],
    [/^(\d+) de (\d+) salas abertas neste servidor$/, "$1 of $2 rooms open on this server", "このサーバーで $2 室中 $1 室が開いています"],
  );
})();

// ── contas, perfil e as mensagens do servidor ──────────────────────────
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    "Entrar na sua conta": ["Log in to your account", "アカウントにログイン"], "E-mail": ["E-mail", "メールアドレス"], "Senha": ["Password", "パスワード"],
    "Esqueci a senha": ["Forgot password", "パスワードを忘れた"], "Criar uma conta": ["Create an account", "アカウントを作成"], "Já tem conta?": ["Already have an account?", "アカウントをお持ちの方"],
    "Nome": ["Name", "名前"], "Idade": ["Age", "年齢"], "Repita a senha": ["Repeat the password", "パスワード（確認）"], "Pelo menos 8 caracteres": ["At least 8 characters", "8文字以上"],
    "Para o código de confirmação e para recuperar a senha": ["For the confirmation code and to recover your password", "確認コードとパスワードの再設定に使います"],
    "Concordo em guardar os dados": ["I agree to my data being stored", "データの保存に同意します"],
    "Concordo que o meu nome, e-mail, idade e perfil fiquem guardados no WEBC.": ["I agree that my name, e-mail, age and profile are stored on WEBC.", "名前、メールアドレス、年齢、プロフィールが WEBC に保存されることに同意します。"],
    "As duas senhas não são iguais.": ["The two passwords don't match.", "2つのパスワードが一致しません。"],
    "Marque que concorda em guardar os seus dados neste servidor.": ["Check the box to agree to your data being stored on this server.", "このサーバーにデータを保存することに同意してください。"],
    "O dono deste servidor ainda não configurou o envio de e-mails, então ainda não dá para criar contas aqui.": ["The owner of this server hasn't set up e-mail sending yet, so accounts can't be created here yet.", "このサーバーの管理者がまだメール送信を設定していないため、ここではまだアカウントを作成できません。"],
    "Confirme o seu e-mail": ["Confirm your e-mail", "メールアドレスの確認"], "Confirmar": ["Confirm", "確認"], "Código": ["Code", "コード"],
    "Digite o código de 6 dígitos que chegou por e-mail. Ele vale por 15 minutos.": ["Enter the 6-digit code you received by e-mail. It is valid for 15 minutes.", "メールで届いた6桁のコードを入力してください。有効期限は15分です。"],
    "Mandar outro código": ["Send another code", "コードを再送信"], "Mandar o código": ["Send the code", "コードを送信"], "Voltar": ["Back", "戻る"],
    "Se houver uma conta com esse e-mail, chegou um código para ele.": ["If there is an account with that e-mail, a code has been sent to it.", "そのメールアドレスのアカウントがあれば、コードを送信しました。"],
    "Criar uma senha nova": ["Create a new password", "新しいパスワードを作成"], "Código que chegou por e-mail": ["Code you received by e-mail", "メールで届いたコード"],
    "Senha nova": ["New password", "新しいパスワード"], "Trocar a senha e entrar": ["Change password and log in", "パスワードを変更してログイン"], "falta o código": ["missing code", "コードがありません"],
    "Um momento...": ["One moment...", "少々お待ちください..."], "O servidor não respondeu (ele está ligado?).": ["The server did not respond (is it on?).", "サーバーが応答しませんでした（起動していますか？）。"],
    "Você saiu da conta.": ["You logged out.", "ログアウトしました。"], "Conta": ["Account", "アカウント"], "Contas": ["Accounts", "アカウント"], "Contas e e-mail": ["Accounts and e-mail", "アカウントとメール"],
    "Foto do perfil": ["Profile photo", "プロフィール写真"], "Capa do perfil": ["Profile banner", "プロフィールのバナー"], "Trocar a foto": ["Change the photo", "写真を変更"], "Tirar a foto": ["Remove the photo", "写真を外す"],
    "Trocar a capa": ["Change the banner", "バナーを変更"], "Tirar": ["Remove", "外す"], "Trocar": ["Change", "変更"], "Cor do perfil": ["Profile color", "プロフィールの色"],
    "Pronomes": ["Pronouns", "代名詞"], "ela/dela, ele/dele, elu/delu...": ["she/her, he/him, they/them...", "she/her、he/him など..."], "Cidade": ["City", "地域"],
    "Opcional": ["Optional", "任意"], "Conte um pouco sobre você": ["Tell us a little about yourself", "あなたのことを少し書いてください"], "Até 300 caracteres": ["Up to 300 characters", "300文字まで"],
    "Links (até 3)": ["Links (up to 3)", "リンク（3つまで）"], "Perfil salvo.": ["Profile saved.", "プロフィールを保存しました。"], "Segurança": ["Security", "セキュリティ"],
    "Senha atual": ["Current password", "現在のパスワード"], "Trocar a senha": ["Change password", "パスワードを変更"], "Senha trocada. As outras sessões da conta saíram.": ["Password changed. The account's other sessions were logged out.", "パスワードを変更しました。ほかのセッションはログアウトされました。"],
    "Apagar a conta": ["Delete account", "アカウントを削除"], "Apagar conta": ["Delete account", "アカウントを削除"], "Conta apagada.": ["Account deleted.", "アカウントを削除しました。"],
    "A conta, o perfil e as fotos são apagados do servidor. Não dá para desfazer.": ["The account, profile and photos are deleted from the server. This cannot be undone.", "アカウント、プロフィール、写真はサーバーから削除されます。元に戻せません。"],
    "Sua senha": ["Your password", "パスワード"], "Regras": ["Rules", "ルール"], "Só joga quem tem conta": ["Only people with an account can play", "アカウントがある人だけ遊べる"],
    "Só entra nas salas quem tem conta": ["Only people with an account can join rooms", "アカウントがある人だけルームに入れる"], "Idade mínima": ["Minimum age", "最低年齢"],
    "Idade mínima para criar conta": ["Minimum age to create an account", "アカウント作成の最低年齢"], "Provedor de e-mail": ["E-mail provider", "メールプロバイダー"], "Provedor": ["Provider", "プロバイダー"],
    "Escolha para preencher...": ["Choose to fill in...", "選ぶと自動入力..."], "Outro": ["Other", "その他"], "Servidor SMTP": ["SMTP server", "SMTP サーバー"], "Porta": ["Port", "ポート"],
    "SSL/TLS (porta 465)": ["SSL/TLS (port 465)", "SSL/TLS（ポート 465）"], "STARTTLS (porta 587)": ["STARTTLS (port 587)", "STARTTLS（ポート 587）"], "Nenhuma (só para testes)": ["None (testing only)", "なし（テスト用）"],
    "Usuário": ["Username", "ユーザー名"], "Usuário do e-mail": ["E-mail username", "メールのユーザー名"], "Senha do e-mail": ["E-mail password", "メールのパスワード"], "Senha de app": ["App password", "アプリパスワード"],
    "(guardada; escreva para trocar)": ["(saved; type to change)", "（保存済み・変更するときは入力）"], "Remetente": ["Sender", "送信者"], "Remetente (e-mail)": ["Sender (e-mail)", "送信者（メールアドレス）"],
    "Nome do remetente": ["Sender name", "送信者名"], "E-mail que manda os códigos": ["E-mail that sends the codes", "コードを送るメールアドレス"],
    "Use uma conta de e-mail sua. No Gmail, crie uma \"senha de app\" (Conta Google › Segurança › Senhas de app) e use aqui, não a senha normal. A senha fica guardada só no servidor e não volta para a tela.": ["Use an e-mail account of your own. With Gmail, create an \"app password\" (Google Account › Security › App passwords) and use it here, not your normal password. The password is stored only on the server and is never shown again.", "自分のメールアカウントを使ってください。Gmail の場合は「アプリパスワード」（Google アカウント › セキュリティ › アプリパスワード）を作り、通常のパスワードではなくそれを入力します。パスワードはサーバーにだけ保存され、画面には表示されません。"],
    "Mandar um e-mail de teste": ["Send a test e-mail", "テストメールを送信"], "Mandar um e-mail de teste para": ["Send a test e-mail to", "テストメールの送信先"], "Mandar o teste para": ["Send the test to", "テストの送信先"],
    "E-mail de teste": ["Test e-mail", "テストメール"], "Mandar": ["Send", "送信"], "E-mail de teste mandado. Confira a caixa de entrada.": ["Test e-mail sent. Check the inbox.", "テストメールを送信しました。受信トレイを確認してください。"],
    "Ajustes das contas salvos.": ["Account settings saved.", "アカウントの設定を保存しました。"], "Nenhuma conta ainda.": ["No accounts yet.", "アカウントはまだありません。"], "E-mail da conta": ["Account e-mail", "アカウントのメールアドレス"],
    "E-mail: {email} · idade: {idade} anos. Só você vê; os outros veem o perfil.": ["E-mail: {email} · age: {idade}. Only you see this; others see the profile.", "メール: {email} ・ 年齢: {idade}歳。これはあなただけに表示され、ほかの人にはプロフィールが表示されます。"],
    "{n} contas confirmadas.": ["{n} confirmed accounts.", "確認済みアカウント: {n}件"], "Ver o perfil": ["View profile", "プロフィールを見る"],
    // o que o servidor responde (salas, loja e contas)
    "Tentativas demais. Espere alguns minutos e tente de novo.": ["Too many attempts. Wait a few minutes and try again.", "試行回数が多すぎます。数分待ってからもう一度お試しください。"],
    "O dono deste servidor ainda não configurou o envio de e-mails (Conta › Contas e e-mail do servidor).": ["The owner of this server hasn't set up e-mail sending yet (Account › Server accounts and e-mail).", "このサーバーの管理者がまだメール送信を設定していません（アカウント › サーバーのアカウントとメール）。"],
    "Tempo do vídeo inválido.": ["Invalid video time.", "動画の時間が正しくありません。"], "Lugar da tela inválido.": ["Invalid screen position.", "スクリーンの位置が正しくありません。"],
    "Pedido grande demais.": ["Request too large.", "リクエストが大きすぎます。"], "O corpo do pedido não é um JSON válido.": ["The request body is not valid JSON.", "リクエストの本文が正しい JSON ではありません。"],
    "Esperava um objeto JSON.": ["Expected a JSON object.", "JSON オブジェクトが必要です。"], "O envio foi interrompido.": ["The upload was interrupted.", "アップロードが中断されました。"], "Não encontrado.": ["Not found.", "見つかりません。"],
    "Use POST para criar uma sala (e GET /api/salas para ver as abertas).": ["Use POST to create a room (and GET /api/salas to see the open ones).", "ルームの作成は POST で（開いているルームは GET /api/salas）。"],
    "O dono deste servidor não está deixando criar salas por aqui. Entre numa das salas abertas.": ["The owner of this server isn't allowing new rooms here. Join one of the open rooms.", "このサーバーの管理者はここでのルーム作成を許可していません。開いているルームに入ってください。"],
    "Este servidor pede uma conta: entre ou crie a sua para criar uma sala.": ["This server requires an account: log in or create one to create a room.", "このサーバーではアカウントが必要です。ルームを作るにはログインするかアカウントを作成してください。"],
    "Essa sala não existe mais (quem criou fechou, ou o servidor foi reiniciado).": ["This room no longer exists (its creator closed it or the server restarted).", "このルームはもうありません（作成者が閉じたか、サーバーが再起動しました）。"],
    "Só quem criou a sala pode fazer isso.": ["Only the room's creator can do this.", "ルームの作成者だけができます。"],
    "Você não está mais nesta sala (ficou tempo demais sem resposta). Entre de novo.": ["You are no longer in this room (no response for too long). Join again.", "応答がない時間が長すぎたため、ルームから外れました。もう一度入ってください。"],
    "Esta sala não tem cenário (é o chão simples).": ["This room has no map (it's the plain floor).", "このルームにはマップがありません（シンプルな床です）。"], "Esse mundo não está mais na loja.": ["This map is no longer in the store.", "このマップはもうストアにありません。"],
    "A miniatura precisa ser PNG, JPEG ou WebP.": ["The thumbnail must be PNG, JPEG or WebP.", "サムネイルは PNG、JPEG、WebP にしてください。"], "Esta sala não tem miniatura.": ["This room has no thumbnail.", "このルームにはサムネイルがありません。"],
    "Este servidor pede uma conta: entre ou crie a sua para jogar.": ["This server requires an account: log in or create one to play.", "このサーバーで遊ぶにはアカウントが必要です。ログインするか作成してください。"],
    "Senha errada.": ["Wrong password.", "パスワードが違います。"], "Esta sala tem senha.": ["This room has a password.", "このルームにはパスワードがあります。"],
    "A aparência não é um JSON válido.": ["The appearance is not valid JSON.", "外見データが正しい JSON ではありません。"], "Essa pessoa não mandou a aparência.": ["This person hasn't sent their appearance.", "この人はまだ外見データを送っていません。"],
    "Nesta sala, só quem criou põe vídeos na tela.": ["In this room, only the creator can put videos on a screen.", "このルームでは、作成者だけがスクリーンに動画を流せます。"],
    "Esse link não serve: cole o endereço do vídeo (começa com https://).": ["That link won't work: paste the video address (it starts with https://).", "そのリンクは使えません。動画のアドレス（https:// で始まるもの）を貼り付けてください。"],
    "Você não tem um vídeo na tela.": ["You don't have a video on a screen.", "スクリーンに流している動画はありません。"], "Ação de vídeo desconhecida.": ["Unknown video action.", "不明な動画操作です。"],
    "Essa pessoa não tem um vídeo na tela.": ["This person doesn't have a video on a screen.", "この人はスクリーンに動画を流していません。"], "Número de textura inválido.": ["Invalid texture number.", "テクスチャ番号が正しくありません。"],
    "A textura precisa ser PNG, JPEG ou WebP.": ["The texture must be PNG, JPEG or WebP.", "テクスチャは PNG、JPEG、WebP にしてください。"], "Essa textura não existe.": ["This texture doesn't exist.", "このテクスチャはありません。"],
    "Essa pessoa não mandou o avatar.": ["This person hasn't sent their avatar.", "この人はまだアバターを送っていません。"], "Pedido grande demais para a sala.": ["Request too large for the room.", "ルームへのリクエストが大きすぎます。"],
    "O bate-papo desta sala está desligado.": ["Chat is off in this room.", "このルームのチャットはオフです。"], "Faltou o texto.": ["The text is missing.", "テキストがありません。"],
    "Só o dono do servidor muda isso.": ["Only the server owner can change this.", "サーバーの管理者だけが変更できます。"], "Esse item não está mais na loja.": ["This item is no longer in the store.", "このアイテムはもうストアにありません。"],
    "Só quem publicou (ou o dono da loja) muda o item.": ["Only the publisher (or the store owner) can change the item.", "公開した人（またはストアの管理者）だけがアイテムを変更できます。"],
    "Esse item não tem miniatura.": ["This item has no thumbnail.", "このアイテムにはサムネイルがありません。"],
    "Só quem publicou (ou o dono da loja) troca a miniatura.": ["Only the publisher (or the store owner) can change the thumbnail.", "公開した人（またはストアの管理者）だけがサムネイルを変更できます。"],
    "Só o dono da loja apaga um arquivo posto à mão.": ["Only the store owner can delete a file added by hand.", "手動で追加したファイルはストアの管理者だけが削除できます。"],
    "Só quem publicou (ou o dono da loja) apaga.": ["Only the publisher (or the store owner) can delete it.", "公開した人（またはストアの管理者）だけが削除できます。"],
    "O dono desta loja não está aceitando publicações agora.": ["The owner of this store isn't accepting submissions right now.", "このストアの管理者は今、公開を受け付けていません。"], "Faltou o arquivo.": ["The file is missing.", "ファイルがありません。"],
    "Códigos demais para este e-mail na última hora. Tente mais tarde.": ["Too many codes for this e-mail in the last hour. Try again later.", "このメールアドレスへのコード送信が直近1時間で多すぎます。あとでもう一度お試しください。"],
    "Esse código venceu. Peça outro.": ["This code has expired. Request another.", "このコードは期限切れです。新しいコードを送信してください。"],
    "Tentativas demais com esse código. Peça outro.": ["Too many attempts with this code. Request another.", "このコードでの試行が多すぎます。新しいコードを送信してください。"],
    "Esse e-mail não parece certo.": ["That e-mail doesn't look right.", "メールアドレスが正しくないようです。"], "A senha precisa ter pelo menos 8 caracteres.": ["The password needs at least 8 characters.", "パスワードは8文字以上にしてください。"],
    "Senha comprida demais.": ["Password too long.", "パスワードが長すぎます。"], "Entre na sua conta primeiro (ou a sessão venceu).": ["Log in first (or your session expired).", "先にログインしてください（またはセッションの期限が切れました）。"],
    "Diga o seu nome (pelo menos 2 letras).": ["Enter your name (at least 2 letters).", "名前を入力してください（2文字以上）。"], "Diga a sua idade.": ["Enter your age.", "年齢を入力してください。"],
    "Essa idade não parece certa.": ["That age doesn't look right.", "年齢が正しくないようです。"],
    "O dono deste servidor ainda não configurou o envio de e-mails, então ainda não dá para criar contas.": ["The owner of this server hasn't set up e-mail sending yet, so accounts can't be created.", "このサーバーの管理者がまだメール送信を設定していないため、アカウントを作成できません。"],
    "Já existe uma conta com esse e-mail. Entre nela (ou use \"Esqueci a senha\").": ["An account with this e-mail already exists. Log in (or use \"Forgot password\").", "このメールアドレスのアカウントはすでにあります。ログインしてください（または「パスワードを忘れた」）。"],
    "Não achei um cadastro com esse e-mail.": ["No account found with this e-mail.", "このメールアドレスの登録が見つかりません。"], "E-mail ou senha errados.": ["Wrong e-mail or password.", "メールアドレスかパスワードが違います。"],
    "O nome precisa ter pelo menos 2 letras.": ["The name needs at least 2 letters.", "名前は2文字以上にしてください。"], "Os links precisam começar com http:// ou https://.": ["Links must start with http:// or https://.", "リンクは http:// か https:// で始めてください。"],
    "Item da loja inválido.": ["Invalid store item.", "ストアのアイテムが正しくありません。"], "Você não pode ser amigo de si mesmo.": ["You can't be friends with yourself.", "自分自身とはフレンドになれません。"],
    "Você já tem amigos demais.": ["You already have too many friends.", "フレンドが多すぎます。"], "Essa pessoa não pediu para ser sua amiga.": ["This person didn't send you a friend request.", "この人からのフレンド申請はありません。"],
    "Ação desconhecida (pedir, aceitar, recusar ou desfazer).": ["Unknown action (request, accept, decline or remove).", "不明な操作です（申請・承認・拒否・解除）。"],
    "Tipo de imagem desconhecido (foto ou capa).": ["Unknown image type (photo or banner).", "不明な画像の種類です（写真かバナー）。"], "A imagem precisa ser PNG, JPEG ou WebP.": ["The image must be PNG, JPEG or WebP.", "画像は PNG、JPEG、WebP にしてください。"],
    "Essa imagem não existe.": ["This image doesn't exist.", "この画像はありません。"], "A senha atual está errada.": ["The current password is wrong.", "現在のパスワードが違います。"], "A senha está errada.": ["The password is wrong.", "パスワードが違います。"],
    "Porta inválida.": ["Invalid port.", "ポートが正しくありません。"], "Segurança: ssl, starttls ou nenhuma.": ["Security: ssl, starttls or none.", "セキュリティ: ssl、starttls、なし のいずれか。"],
    "O remetente precisa ser um e-mail.": ["The sender must be an e-mail address.", "送信者はメールアドレスにしてください。"], "Idade mínima inválida.": ["Invalid minimum age.", "最低年齢が正しくありません。"],
    "Falta confirmar o e-mail: mandamos um código para ele.": ["Your e-mail still needs confirming: we sent a code to it.", "メールアドレスの確認がまだです。コードを送信しました。"],
    "Método não permitido aqui.": ["Method not allowed here.", "この操作はここでは使えません。"], "O programa demorou demais para responder.": ["The program took too long to respond.", "プログラムの応答に時間がかかりすぎました。"],
    "Essa conversão não existe (o servidor foi reiniciado?).": ["This conversion doesn't exist (did the server restart?).", "この変換はありません（サーバーが再起動しましたか？）。"],
    "O arquivo baixado é maior do que o esperado.": ["The downloaded file is bigger than expected.", "ダウンロードしたファイルが想定より大きいです。"],
  });
  C.PADROES.push(
    [/^O servidor respondeu (\d+)$/, "The server responded $1", "サーバーの応答: $1"],
    [/^A sala respondeu (\d+)$/, "The room responded $1", "ルームの応答: $1"],
    [/^A partir de (\d+) anos$/, "$1 or older", "$1歳以上"],
    [/^Mandamos um código de 6 dígitos para (.+)\. Veja a caixa de entrada \(e o spam\)\.$/, "We sent a 6-digit code to $1. Check your inbox (and spam).", "$1 に6桁のコードを送信しました。受信トレイ（と迷惑メール）を確認してください。"],
    [/^Mandamos outro código para (.+)\.$/, "We sent another code to $1.", "$1 にコードを再送信しました。"],
    [/^Mandar outro código \((\d+)s\)$/, "Send another code ($1s)", "コードを再送信（$1秒）"],
    [/^Apagar a conta de (.+) \((.+)\) deste servidor\?$/, "Delete the account of $1 ($2) from this server?", "$1（$2）のアカウントをこのサーバーから削除しますか？"],
    [/^Link (\d)$/, "Link $1", "リンク $1"],
    [/^Perfil de (.+)$/, "$1's profile", "$1 のプロフィール"],
    [/^Espere (\d+) segundos para pedir outro código\.$/, "Wait $1 seconds to request another code.", "次のコードを送信するには $1 秒お待ちください。"],
    [/^Código errado\. Faltam (\d+) tentativas\.$/, "Wrong code. $1 attempts left.", "コードが違います。残り $1 回です。"],
    [/^Para criar uma conta aqui, é preciso ter pelo menos (\d+) anos\.$/, "To create an account here, you must be at least $1 years old.", "ここでアカウントを作成するには $1 歳以上である必要があります。"],
    [/^Este servidor já tem (\d+) salas abertas\. Entre numa delas ou espere uma fechar\.$/, "This server already has $1 open rooms. Join one or wait for one to close.", "このサーバーにはすでに $1 室のルームがあります。どれかに入るか、閉じるのを待ってください。"],
    [/^Você já tem (\d+) salas abertas neste servidor\. Feche uma antes de criar outra\.$/, "You already have $1 open rooms on this server. Close one before creating another.", "このサーバーですでに $1 室のルームを開いています。新しく作る前にどれかを閉じてください。"],
    [/^A sala está cheia \((\d+) pessoas\)\.$/, "The room is full ($1 people).", "ルームは満員です（$1 人）。"],
    [/^Na loja, (.+) são arquivos (.+)\.$/, "In the store, $1 are $2 files.", "ストアでは、$1 は $2 ファイルです。"],
    [/^Esse arquivo não é um (\S+) de verdade\.$/, "This file isn't a real $1.", "このファイルは本物の $1 ではありません。"],
    [/^Não cabe: o servidor tem só (\d+) MB livres para envios\.$/, "It doesn't fit: the server has only $1 MB free for uploads.", "容量が足りません。サーバーの空きはアップロード用に $1 MB しかありません。"],
    [/^Não consegui mandar o e-mail \((.+)\)\. Confira o e-mail do servidor \(Conta › Contas e e-mail do servidor\)\.$/, "Couldn't send the e-mail ($1). Check the server e-mail (Account › Server accounts and e-mail).", "メールを送信できませんでした（$1）。サーバーのメール設定を確認してください（アカウント › サーバーのアカウントとメール）。"],
    [/^"(.+)" está na loja\.$/, "\"$1\" is in the store.", "「$1」をストアに公開しました。"],
    [/^há (\d+) dias$/, "$1 days ago", "$1日前"],
  );
  Object.assign(T, { "hoje": ["today", "今日"], "ontem": ["yesterday", "昨日"] });
})();

// ── a sala (jogar) e o vídeo ─────────────────────────────────────────
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    "A ligação com a sala caiu.": ["The connection to the room dropped.", "ルームとの接続が切れました。"], "A sala foi fechada.": ["The room was closed.", "ルームが閉じられました。"],
    "O avatar recebido não é um VRM.": ["The avatar received is not a VRM.", "受け取ったアバターは VRM ではありません。"],
    "O servidor da sala não respondeu. O link ainda vale? (quem criou a sala precisa estar com ela aberta)": ["The room server did not respond. Is the link still valid? (the room's creator needs to keep it open)", "ルームのサーバーが応答しませんでした。リンクはまだ有効ですか？（作成者がルームを開いている必要があります）"],
    "Você foi tirado da sala (ficou tempo demais sem resposta).": ["You were removed from the room (no response for too long).", "応答がない時間が長すぎたため、ルームから外れました。"],
    "Você não está numa sala.": ["You are not in a room.", "ルームに入っていません。"], "Boneco": ["Dummy", "人形"],
    "Você fechou a sala.": ["You closed the room.", "ルームを閉じました。"], "Você saiu da sala.": ["You left the room.", "ルームを出ました。"],
    "Esta sala não tem bate-papo.": ["This room has no chat.", "このルームにはチャットがありません。"], "Escreva para as pessoas da sala...": ["Write to the people in the room...", "ルームの人にメッセージ..."],
    "Entre numa sala para conversar com as pessoas...": ["Join a room to talk with people...", "ルームに入ると、ほかの人と話せます..."], "Entre numa sala primeiro (menu Sala).": ["Join a room first (Rooms menu).", "先にルームに入ってください（ルームメニュー）。"],
    "Pessoas na sala": ["People in the room", "ルームの参加者"], "(você)": ["(you)", "（あなた）"], "(sem conta)": ["(no account)", "（アカウントなし）"],
    "Link da sala": ["Room link", "ルームのリンク"], "Copie o link": ["Copy the link", "リンクをコピー"], "Copiar": ["Copy", "コピー"], "Link copiado.": ["Link copied.", "リンクをコピーしました。"],
    "Mande este link para quem vai jogar. A pessoa abre no navegador, escolhe um nome e entra:": ["Send this link to whoever is going to play. They open it in the browser, pick a name and join:", "一緒に遊ぶ人にこのリンクを送ってください。ブラウザで開き、名前を決めて入れます:"],
    "O link só dá acesso a esta sala: o cenário, as personagens e o bate-papo.": ["The link only gives access to this room: the map, the characters and the chat.", "このリンクで入れるのはこのルーム（マップ、キャラクター、チャット）だけです。"],
    "Opções da sala salvas.": ["Room options saved.", "ルームの設定を保存しました。"],
    // o vídeo
    "Vídeo na tela": ["Video on a screen", "スクリーンに動画"], "Link do vídeo": ["Video link", "動画のリンク"],
    "YouTube, Vimeo, Twitch ou um arquivo de vídeo (.mp4, .webm). O vídeo vem direto do site dele.": ["YouTube, Vimeo, Twitch or a video file (.mp4, .webm). The video comes straight from its site.", "YouTube、Vimeo、Twitch、または動画ファイル（.mp4、.webm）。動画は配信元サイトから直接再生されます。"],
    "A tela": ["The screen", "スクリーン"], "🚶 Segue a personagem": ["🚶 Follows the character", "🚶 キャラクターについていく"], "📌 Fica parada aqui": ["📌 Stays here", "📌 ここに固定"],
    "A tela fica sempre na frente dela, aonde ela for": ["The screen always stays in front of the character, wherever it goes", "スクリーンはキャラクターの前について回ります"],
    "A tela fica neste lugar do cenário": ["The screen stays at this spot on the map", "スクリーンはマップのこの場所に固定されます"], "Tamanho da tela": ["Screen size", "スクリーンのサイズ"],
    "Pequena": ["Small", "小"], "Média": ["Medium", "中"], "Grande": ["Large", "大"], "Telão": ["Huge", "特大"], "Cinema": ["Cinema", "シアター"],
    "Na sala, todos veem a sua tela e o mesmo pedaço do vídeo; pausar e pular vale para todos.": ["In a room, everyone sees your screen and the same part of the video; pausing and skipping apply to everyone.", "ルームでは全員があなたのスクリーンと同じ場面を見ます。一時停止やスキップも全員に反映されます。"],
    "Nesta sala, só quem criou põe vídeos na tela.": ["In this room, only the creator can put videos on a screen.", "このルームでは、作成者だけがスクリーンに動画を流せます。"],
    "Mostrar": ["Show", "表示"], "Esse link não abre aqui: use um link do YouTube, Vimeo, Twitch ou de um arquivo de vídeo (.mp4, .webm).": ["That link doesn't open here: use a YouTube, Vimeo or Twitch link, or a video file (.mp4, .webm).", "そのリンクはここでは開けません。YouTube、Vimeo、Twitch のリンクか、動画ファイル（.mp4、.webm）を使ってください。"],
    "Este link não abre aqui.": ["This link doesn't open here.", "このリンクはここでは開けません。"],
    "Abra uma personagem (ou entre numa sala) para ver o vídeo no cenário.": ["Open a character (or join a room) to see the video on the map.", "マップで動画を見るには、キャラクターを開くか、ルームに入ってください。"],
    "Clique no cenário para voltar a andar depois de mexer no player.": ["Click the map to walk again after using the player.", "プレーヤーを操作したあとは、マップをクリックすると再び歩けます。"],
    "Pausar (para todos)": ["Pause (for everyone)", "一時停止（全員）"], "Continuar (para todos)": ["Play (for everyone)", "再生（全員）"], "Voltar 10 segundos": ["Back 10 seconds", "10秒戻る"],
    "Pular 10 segundos": ["Skip 10 seconds", "10秒進む"], "Sincronizar (voltar ao ponto de todos)": ["Sync (go back to where everyone is)", "同期（みんなと同じ場面に戻る）"], "Ligar o som": ["Unmute", "ミュート解除"],
    "Tirar o som": ["Mute", "ミュート"], "A tela segue a personagem: clique para deixá-la parada aqui": ["The screen follows the character: click to keep it here", "スクリーンはキャラクターについていきます。クリックするとここに固定"],
    "A tela está parada: clique para ela seguir a personagem": ["The screen is fixed: click to make it follow the character", "スクリーンは固定中。クリックするとキャラクターについていきます"],
    "Trazer a tela para a frente dela": ["Bring the screen in front of the character", "スクリーンをキャラクターの前に移動"], "Trocar o vídeo": ["Change the video", "動画を変更"], "Fechar o vídeo": ["Close the video", "動画を閉じる"],
    "Mais controles": ["More controls", "その他の操作"], "O seu vídeo": ["Your video", "あなたの動画"], "Você": ["You", "あなた"], "vídeo": ["video", "動画"],
    "O seu vídeo saiu da tela: nesta sala, agora só quem criou põe vídeos.": ["Your video was taken off the screen: in this room, only the creator can now put videos.", "あなたの動画はスクリーンから外れました。このルームでは今、作成者だけが動画を流せます。"],
    "A minha tela segue a personagem": ["My screen follows the character", "自分のスクリーンをキャラクターについていかせる"], "Fechar o meu vídeo": ["Close my video", "自分の動画を閉じる"],
    "Ver as telas dos outros": ["See other people's screens", "ほかの人のスクリーンを表示"], "Som das telas dos outros": ["Sound from other people's screens", "ほかの人のスクリーンの音"],
    "{nome} entrou.": ["{nome} joined.", "{nome} さんが入室しました。"], "{nome} saiu.": ["{nome} left.", "{nome} さんが退室しました。"],
    "O cenário da sala agora é \"{nome}\".": ["The room map is now \"{nome}\".", "ルームのマップが「{nome}」になりました。"],
    "Baixando o cenário da sala ({tamanho})...": ["Downloading the room map ({tamanho})...", "ルームのマップをダウンロード中（{tamanho}）..."],
    "Você entrou em \"{sala}\", no cenário \"{mapa}\".": ["You joined \"{sala}\", on the map \"{mapa}\".", "「{sala}」に入室しました（マップ「{mapa}」）。"],
    "Você entrou em \"{sala}\".": ["You joined \"{sala}\".", "「{sala}」に入室しました。"],
    "W A S D andam, Shift corre, Espaço pula.": ["W A S D to walk, Shift to run, Space to jump.", "W A S D で歩く、Shift で走る、Space でジャンプ。"],
    "Escreva aqui para falar com as pessoas.": ["Type here to talk with people.", "ここに入力するとみんなと話せます。"],
    "Vídeo na tela (YouTube, Vimeo, Twitch)": ["Video on a screen (YouTube, Vimeo, Twitch)", "スクリーンに動画（YouTube、Vimeo、Twitch）"], "Vídeo na tela (YouTube, Vimeo, Twitch)...": ["Video on a screen (YouTube, Vimeo, Twitch)...", "スクリーンに動画（YouTube、Vimeo、Twitch）..."],
  });
  C.PADROES.push(
    [/^Vídeo: (.+)$/, "Video: $1", "動画: $1"],
  );
})();

// ── luzes, cenário e andar ───────────────────────────────────────────
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    "Luz e sombras": ["Light and shadows", "ライトと影"], "Luz e sombras realistas (no cenário)": ["Realistic light and shadows (on the map)", "リアルなライトと影（マップ上）"],
    "Um sol com sombra, céu e tons naturais. Desligado, a luz de frente de sempre (mais leve).": ["A sun with shadows, sky and natural tones. When off, the usual front light (lighter).", "影のある太陽、空、自然な色合い。オフのときはいつもの正面ライト（軽い）。"],
    "Sombras": ["Shadows", "影"], "As sombras pesam: no celular, desligue se ficar lento.": ["Shadows are heavy: on a phone, turn them off if it gets slow.", "影は重い処理です。スマホで重いときはオフにしてください。"],
    "Hora do dia": ["Time of day", "時間帯"], "☀️ Dia": ["☀️ Day", "☀️ 昼"], "🌇 Fim de tarde": ["🌇 Late afternoon", "🌇 夕方"], "🌙 Noite": ["🌙 Night", "🌙 夜"], "Noite": ["Night", "夜"],
    "Brilho": ["Brightness", "明るさ"], "Avançado: sol, céu, exposição e sombra": ["Advanced: sun, sky, exposure and shadow", "詳細: 太陽、空、露出、影"], "Altura do sol": ["Sun height", "太陽の高さ"],
    "Direção do sol": ["Sun direction", "太陽の方向"], "Força do sol": ["Sun strength", "太陽の強さ"], "Cor do sol": ["Sun color", "太陽の色"], "Força do céu": ["Sky strength", "空の強さ"], "Cor do céu": ["Sky color", "空の色"],
    "Cor do chão": ["Ground color", "地面の色"], "Exposição (claro ou escuro)": ["Exposure (bright or dark)", "露出（明るさ）"], "Tom das cores": ["Color tone", "色調"], "Neutro (natural)": ["Neutral (natural)", "ニュートラル（自然）"],
    "Cinema (ACES)": ["Cinema (ACES)", "シネマ（ACES）"], "AgX (suave)": ["AgX (soft)", "AgX（やわらか）"], "Sem ajuste": ["No adjustment", "補正なし"], "Qualidade da sombra do sol": ["Sun shadow quality", "太陽の影の品質"],
    "Baixa (leve)": ["Low (light)", "低（軽い）"], "Alta (nítida, pesa)": ["High (sharp, heavy)", "高（くっきり・重い）"], "Voltar ao padrão": ["Reset to default", "初期設定に戻す"],
    "Luzes do mapa": ["Map lights", "マップのライト"], "Abra um cenário para achar as luzes dele.": ["Open a map to find its lights.", "マップを開くとライトを探せます。"],
    "{n} do arquivo": ["{n} from the file", "ファイルから {n}"], "{n} que brilham": ["{n} glowing", "発光 {n}"], "{n} pelo nome": ["{n} by name", "名前から {n}"], "{n} suas": ["{n} of yours", "自分の {n}"],
    ", ": [", ", "、"], "Achei 1 luz: {partes}.": ["Found 1 light: {partes}.", "ライトを1個見つけました: {partes}。"], "Achei {n} luzes: {partes}.": ["Found {n} lights: {partes}.", "ライトを{n}個見つけました: {partes}。"],
    "Não achei nenhuma luz neste mapa: ponha uma com \"Pôr uma luz aqui\".": ["No lights found on this map: add one with \"Put a light here\".", "このマップにはライトがありません。「ここにライトを置く」で追加してください。"],
    "Cor da luz nova": ["New light color", "新しいライトの色"], "Cor": ["Color", "色"],
    "Este mapa já vem com a luz pintada (quase tudo nele brilha): o que brilha não virou luz.": ["This map already has baked lighting (almost everything glows): glowing parts were not turned into lights.", "このマップにはすでにライティングが焼き込まれています（ほぼ全体が発光）。発光部分はライトにしていません。"],
    "Acender as luzes do mapa": ["Turn on the map lights", "マップのライトをつける"], "Força das luzes do mapa": ["Map light strength", "マップのライトの強さ"], "Alcance": ["Range", "範囲"],
    "Acesas ao mesmo tempo (as mais perto)": ["On at the same time (the nearest)", "同時に点灯（近い順）"], "Sombras das luzes do mapa": ["Map light shadows", "マップのライトの影"], "Nenhuma": ["None", "なし"],
    "A mais perto": ["The nearest", "一番近いもの"], "As 2 mais perto": ["The 2 nearest", "近い2つ"],
    "As sombras das luzes do mapa precisam de \"Luz e sombras realistas\" e \"Sombras\" ligadas, e pesam: cada uma desenha a cena mais seis vezes.": ["Map light shadows need \"Realistic light and shadows\" and \"Shadows\" turned on, and they are heavy: each one draws the scene six more times.", "マップのライトの影には「リアルなライトと影」と「影」をオンにする必要があります。1つごとにシーンを6回多く描くので重くなります。"],
    "Achar também pelos nomes das peças (lâmpada, vela, lanterna...)": ["Also find them by part names (lamp, candle, lantern...)", "パーツの名前からも探す（ランプ、ろうそく、ランタンなど）"],
    "📍 Pôr uma luz aqui": ["📍 Put a light here", "📍 ここにライトを置く"], "No máximo 32 luzes suas por cenário.": ["At most 32 of your own lights per map.", "自分のライトは1マップにつき32個までです。"],
    "Luz posta acima e na frente da personagem.": ["Light placed above and in front of the character.", "キャラクターの上・前にライトを置きました。"],
    "Na sala, só quem criou acende, apaga e põe luzes no mapa.": ["In a room, only the creator can turn lights on and off or add them to the map.", "ルームでは、作成者だけがマップのライトをつけたり消したり置いたりできます。"],
    "Lista das luzes ({n})": ["Light list ({n})", "ライト一覧（{n}）"], "Minha luz {n}": ["My light {n}", "マイライト {n}"], "Lâmpada": ["Lamp", "ランプ"], "Spot": ["Spot", "スポット"],
    "Luz calculada por raios": ["Ray-traced lighting", "レイトレーシング照明"], "Luz calculada por raios (ray tracing)": ["Ray-traced lighting", "レイトレーシング照明"],
    "Cada pedacinho do mapa lança raios para cada luz, para o sol e para o céu: as sombras de todas as luzes, a luz do céu só entrando por janelas e portas, e o rebote da luz nas paredes. Calcula uma vez (pode levar um tempo) e fica guardado; depois o mapa fica até mais leve. As personagens continuam com a luz em tempo real.": ["Every bit of the map casts rays toward each light, the sun and the sky: shadows from every light, skylight only coming in through windows and doors, and light bouncing off walls. It's calculated once (it may take a while) and saved; after that the map is even lighter to render. Characters keep the real-time lighting.", "マップの各部分から、それぞれのライト・太陽・空に向けてレイを飛ばします。すべてのライトの影、窓やドアからだけ入る空の光、壁での光の反射を計算します。計算は一度だけ（時間がかかることがあります）で保存され、その後はマップがむしろ軽くなります。キャラクターはリアルタイムのライトのままです。"],
    "Qualidade": ["Quality", "品質"], "Rápida": ["Fast", "高速"], "Boa": ["Good", "標準"], "Alta": ["High", "高"], "Sombras suaves": ["Soft shadows", "ソフトシャドウ"],
    "Duras (1 raio)": ["Hard (1 ray)", "くっきり（1レイ）"], "Suaves (2 raios)": ["Soft (2 rays)", "やわらか（2レイ）"], "Bem suaves (4 raios)": ["Very soft (4 rays)", "とてもやわらか（4レイ）"],
    "O céu só entra por onde dá para vê-lo (janelas, portas)": ["The sky only comes in where it can be seen (windows, doors)", "空の光は見える所（窓、ドア）からだけ入る"], "Rebote da luz": ["Light bounce", "光の反射"],
    "Calcular sozinho ao abrir um cenário": ["Calculate automatically when opening a map", "マップを開いたら自動で計算"], "Com a luz já guardada, é na hora; sem, calcula em segundo plano.": ["With saved lighting it's instant; otherwise it calculates in the background.", "保存済みならすぐ、なければバックグラウンドで計算します。"],
    "Abra um cenário primeiro.": ["Open a map first.", "先にマップを開いてください。"], "Calculando...": ["Calculating...", "計算中..."],
    "A luz calculada está desatualizada (o mapa ou as luzes mudaram): calcule de novo.": ["The calculated lighting is out of date (the map or lights changed): calculate again.", "計算済みのライトが古くなっています（マップかライトが変わりました）。もう一度計算してください。"],
    "Luz calculada.": ["Lighting calculated.", "ライトを計算しました。"], "Luz calculada (a guardada).": ["Lighting calculated (the saved one).", "ライトを計算しました（保存済みのもの）。"],
    "Luz calculada com {raios} milhão de raios em {s} s.": ["Lighting calculated with {raios} million rays in {s} s.", "{raios}百万本のレイで {s} 秒かけて計算しました。"],
    "Luz calculada: {raios} milhão de raios em {s} s.": ["Lighting calculated: {raios} million rays in {s} s.", "ライトを計算しました: {raios}百万本のレイ、{s} 秒。"],
    "Ainda não calculada: o mapa usa a luz em tempo real.": ["Not calculated yet: the map uses real-time lighting.", "まだ計算していません。マップはリアルタイムのライトを使っています。"],
    "Calcular a luz": ["Calculate lighting", "ライトを計算"], "Calcular de novo": ["Calculate again", "もう一度計算"], "Tirar a luz calculada": ["Remove calculated lighting", "計算したライトを外す"],
    "A luz já está sendo calculada.": ["The lighting is already being calculated.", "すでにライトを計算中です。"], "Preparando o mapa...": ["Preparing the map...", "マップを準備中..."],
    "Lançando os raios: {p}% ({raios} milhão de raios)": ["Casting rays: {p}% ({raios} million rays)", "レイを飛ばしています: {p}%（{raios}百万本）"], "Tirando o chuvisco...": ["Removing noise...", "ノイズを除去中..."],
    "Pintando o mapa...": ["Painting the map...", "マップに描き込み中..."],
    // andar e voar
    "Andar (ou W A S D)": ["Walk (or W A S D)", "歩く（または W A S D）"], "Correr": ["Run", "走る"], "Correr (ou Shift)": ["Run (or Shift)", "走る（または Shift）"],
    "Pular": ["Jump", "ジャンプ"], "Pular (ou Espaço)": ["Jump (or Space)", "ジャンプ（または Space）"], "Subir": ["Up", "上昇"], "Subir (ou segure Espaço)": ["Up (or hold Space)", "上昇（Space 長押し）"],
    "Descer": ["Down", "下降"], "Descer (ou segure C)": ["Down (or hold C)", "下降（C 長押し）"], "Voar": ["Fly", "飛ぶ"], "Voar, atravessando as paredes (ou V)": ["Fly through walls (or V)", "壁を通り抜けて飛ぶ（または V）"],
    "Voar, atravessando as paredes (V)": ["Fly through walls (V)", "壁を通り抜けて飛ぶ（V）"], "Voar (atravessar as paredes)": ["Fly (through walls)", "飛ぶ（壁を通り抜ける）"], "Parar de voar": ["Stop flying", "飛ぶのをやめる"],
    "Na sala, só quem criou pode voar (atravessar as paredes).": ["In a room, only the creator can fly (through walls).", "ルームでは、作成者だけが飛べます（壁を通り抜け）。"], "Na sala, só quem criou pode voar.": ["In a room, only the creator can fly.", "ルームでは、作成者だけが飛べます。"],
    // abrir cenários
    "Esse .unitypackage veio vazio (ou não é um pacote do Unity).": ["This .unitypackage is empty (or isn't a Unity package).", "この .unitypackage は空です（または Unity パッケージではありません）。"],
    "Esse arquivo não parece um .unitypackage (não deu para descompactar).": ["This file doesn't look like a .unitypackage (it couldn't be unpacked).", "このファイルは .unitypackage ではないようです（展開できませんでした）。"],
    "Esse arquivo não tem nenhuma malha para servir de cenário.": ["This file has no mesh to use as a map.", "このファイルにはマップに使えるメッシュがありません。"],
    "Esse cenário usa texturas KTX2/Basis, que ainda não abrem aqui. Exporte com texturas PNG/JPEG.": ["This map uses KTX2/Basis textures, which don't open here yet. Export it with PNG/JPEG textures.", "このマップは KTX2/Basis テクスチャを使っていて、まだここでは開けません。PNG/JPEG テクスチャで書き出してください。"],
    "Este navegador não abre .unitypackage (falta a descompressão). Extraia o pacote e escolha os modelos .fbx/.glb.": ["This browser can't open .unitypackage (decompression is missing). Extract the package and choose the .fbx/.glb models.", "このブラウザでは .unitypackage を開けません（展開機能がありません）。パッケージを展開して .fbx/.glb モデルを選んでください。"],
    "Não achei um modelo 3D de cenário (.glb, .gltf, .fbx ou .obj) nesses arquivos.": ["No 3D map model (.glb, .gltf, .fbx or .obj) found in these files.", "これらのファイルにマップ用の 3D モデル（.glb、.gltf、.fbx、.obj）が見つかりません。"],
    "Uma cena do Unity (.unity) só diz onde cada peça fica; os modelos estão em outros arquivos. Exporte a cena em glTF/GLB (UnityGLTF) e abra o .glb aqui.": ["A Unity scene (.unity) only says where each piece goes; the models are in other files. Export the scene as glTF/GLB (UnityGLTF) and open the .glb here.", "Unity のシーン（.unity）には各パーツの位置しか入っておらず、モデルは別ファイルです。シーンを glTF/GLB（UnityGLTF）で書き出し、.glb をここで開いてください。"],
    "Esse cenário não está mais guardado.": ["This map is no longer saved.", "このマップはもう保存されていません。"], "Não achei um modelo de cenário nesses arquivos.": ["No map model found in these files.", "これらのファイルにマップのモデルが見つかりません。"],
  });
  C.PADROES.push(
    [/^Acesa: (.+)$/, "On: $1", "点灯: $1"],
    [/^Não consegui abrir o cenário: (.+)$/s, "Couldn't open the map: $1", "マップを開けませんでした: $1"],
  );
})();

// ── o menu Movimento: captura, pacotes de movimento, cenário e esqueleto ──
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    "Movimento": ["Motion", "モーション"], "🎬 Movimento": ["🎬 Motion", "🎬 モーション"], "Captura de movimento": ["Motion capture", "モーションキャプチャ"],
    "Captura de movimento (câmera)...": ["Motion capture (camera)...", "モーションキャプチャ（カメラ）..."], "Captura de movimento ligada": ["Motion capture on", "モーションキャプチャ中"],
    "Pacotes de movimento": ["Motion packs", "モーションパック"], "Pacotes de movimento...": ["Motion packs...", "モーションパック..."], "Cenário (mapa)...": ["Map...", "マップ..."],
    "Ajustar esqueleto": ["Adjust skeleton", "スケルトンを調整"], "Ajustar esqueleto...": ["Adjust skeleton...", "スケルトンを調整..."], "Converter mapa para .glb...": ["Convert a map to .glb...", "マップを .glb に変換..."],
    "Só converter um mapa para .glb...": ["Just convert a map to .glb...", "マップを .glb に変換するだけ..."], "Parar o movimento": ["Stop the motion", "モーションを止める"],
    "Isso é para personagens VRoid (.vrm), que têm esqueleto em 3D. Importe uma em Personagem › Importar ZIP ou .vrm.": ["This is for VRoid characters (.vrm), which have a 3D skeleton. Import one in Character › Import ZIP or .vrm.", "これは 3D スケルトンのある VRoid キャラクター（.vrm）用です。「キャラクター › ZIP か .vrm を読み込む」で読み込んでください。"],
    "Movimentos e cenários são para personagens VRoid (.vrm): abra uma primeiro.": ["Motions and maps are for VRoid characters (.vrm): open one first.", "モーションとマップは VRoid キャラクター（.vrm）用です。先に開いてください。"],
    // captura
    "Câmera": ["Camera", "カメラ"], "Ligar a câmera": ["Turn on the camera", "カメラをオン"], "Desligar a câmera": ["Turn off the camera", "カメラをオフ"], "Ligando...": ["Turning on...", "起動中..."],
    "Câmera ligada": ["Camera on", "カメラ オン"], "Desligada. A câmera comanda a personagem: o que você faz, ela faz.": ["Off. The camera drives the character: whatever you do, it does.", "オフ。カメラでキャラクターを動かします。あなたの動きをそのまままねします。"],
    "{fps} quadros por segundo ({ms} ms cada, {como}) · achou: {achou}": ["{fps} frames per second ({ms} ms each, {como}) · found: {achou}", "{fps} fps（1回 {ms} ms、{como}）・検出: {achou}"],
    "placa de vídeo": ["GPU", "GPU"], "processador": ["CPU", "CPU"], "rosto": ["face", "顔"], "corpo": ["body", "体"], "{n} mão": ["{n} hand", "手 {n}"], "{n} mãos": ["{n} hands", "手 {n}"],
    "{n} qps": ["{n} fps", "{n} fps"], "ninguém ainda (fique de frente para a câmera, com luz)": ["no one yet (face the camera, with light)", "まだ誰もいません（明るい所でカメラの方を向いてください）"],
    "O que rastrear": ["What to track", "トラッキングする部位"], "Rosto e expressões (boca, piscar, sobrancelhas, cabeça)": ["Face and expressions (mouth, blinking, eyebrows, head)", "顔と表情（口、まばたき、眉、頭）"],
    "Olhos (para onde você olha)": ["Eyes (where you look)", "目（視線）"], "Corpo: tronco, ombros e braços": ["Body: torso, shoulders and arms", "体: 胴体、肩、腕"], "Mãos e dedos": ["Hands and fingers", "手と指"],
    "Pernas e postura inteira (o corpo todo precisa aparecer)": ["Legs and whole posture (the whole body must be visible)", "脚と全身の姿勢（全身が映る必要があります）"], "Espelhar (como num espelho)": ["Mirror (like a mirror)", "左右反転（鏡のように）"],
    "Ligado: sua mão direita mexe a mão do lado direito da tela. Desligado: a mão direita da personagem.": ["On: your right hand moves the hand on the right side of the screen. Off: the character's right hand.", "オン: 右手を動かすと画面右側の手が動きます。オフ: キャラクターの右手が動きます。"],
    "Mostrar a câmera no canto": ["Show the camera in the corner", "カメラ映像を隅に表示"], "Mostrar o esqueleto": ["Show the skeleton", "スケルトンを表示"], "Suavizar o movimento": ["Smooth the motion", "動きをなめらかに"],
    "Precisão do corpo": ["Body precision", "体の精度"], "Leve (mais rápido)": ["Light (faster)", "軽量（高速）"], "Completa (mais firme, mais pesada)": ["Full (steadier, heavier)", "フル（安定・重い）"],
    "Processar com": ["Process with", "処理"], "Automático (placa de vídeo, se der)": ["Automatic (GPU if possible)", "自動（可能なら GPU）"], "Processador (se o rastreamento sair torto)": ["CPU (if tracking comes out wrong)", "CPU（トラッキングがずれる場合）"],
    "Automática (a da frente)": ["Automatic (the front one)", "自動（前面カメラ）"], "Quadros por segundo": ["Frames per second", "フレームレート"], "12 (poupa bateria)": ["12 (saves battery)", "12（省電力）"], "30 (mais solto)": ["30 (smoother)", "30（なめらか）"],
    "Calibrar (olhe para a tela)": ["Calibrate (look at the screen)", "キャリブレーション（画面を見てください）"], "Pronto: essa posição da cabeça agora é a de olhar para a frente.": ["Done: this head position now counts as looking forward.", "完了: この頭の位置を正面として設定しました。"],
    "Ligue a câmera e apareça nela primeiro.": ["Turn on the camera and get in view first.", "先にカメラをオンにして映ってください。"], "Voltar ao retrato": ["Back to portrait", "ポートレートに戻す"],
    "Na primeira vez são baixados os arquivos do rastreamento (uns 25 MB com tudo ligado); depois funciona sem internet.": ["The first time, the tracking files are downloaded (about 25 MB with everything on); after that it works offline.", "初回はトラッキング用ファイルをダウンロードします（すべてオンで約25MB）。その後はオフラインでも動きます。"],
    "No celular, desligue o que não usar (as mãos são o mais pesado). A imagem da câmera é processada no aparelho e não é enviada nem guardada.": ["On a phone, turn off what you don't use (hands are the heaviest). The camera image is processed on your device and is never sent or saved.", "スマホでは使わないものをオフにしてください（手が一番重いです）。カメラ映像は端末内で処理され、送信も保存もされません。"],
    "Sua câmera (a imagem não sai do aparelho)": ["Your camera (the image never leaves your device)", "あなたのカメラ（映像は端末の外に出ません）"],
    "Abrindo a câmera...": ["Opening the camera...", "カメラを起動中..."], "Ligando o rastreamento...": ["Starting tracking...", "トラッキングを開始中..."], "Preparando o rastreamento...": ["Preparing tracking...", "トラッキングを準備中..."],
    "O rastreamento não ligou": ["Tracking didn't start", "トラッキングを開始できませんでした"], "O rastreamento demorou demais para ligar neste aparelho.": ["Tracking took too long to start on this device.", "この端末ではトラッキングの開始に時間がかかりすぎました。"],
    "Marque pelo menos uma coisa para rastrear: o rosto, o corpo ou as mãos.": ["Check at least one thing to track: face, body or hands.", "トラッキングする部位を1つ以上選んでください（顔、体、手）。"],
    "Este navegador não dá acesso à câmera.": ["This browser doesn't give access to the camera.", "このブラウザではカメラを使えません。"], "Não achei nenhuma câmera neste aparelho.": ["No camera found on this device.", "この端末にカメラが見つかりません。"],
    "A câmera não foi liberada. Permita o uso da câmera para este endereço (o cadeado ao lado do endereço, no navegador) e tente de novo.": ["Camera access wasn't allowed. Allow the camera for this address (the lock next to the address in the browser) and try again.", "カメラが許可されていません。このアドレスでカメラを許可して（ブラウザのアドレス横の鍵アイコン）、もう一度お試しください。"],
    "A câmera está sendo usada por outro programa (ou o aparelho não deixou abrir). Feche o outro programa e tente de novo.": ["The camera is being used by another program (or the device didn't allow it). Close the other program and try again.", "カメラがほかのプログラムで使用中です（または端末が許可しませんでした）。ほかのプログラムを閉じて、もう一度お試しください。"],
    "A câmera só funciona em endereço seguro: abra o WEBC por um endereço https.": ["The camera only works on a secure address: open WEBC via an https address.", "カメラは安全なアドレスでのみ使えます。https のアドレスで WEBC を開いてください。"],
    "Baixando {nome} ({mb} MB), só desta vez...": ["Downloading {nome} ({mb} MB), just this once...", "{nome}（{mb} MB）をダウンロード中（初回のみ）..."],
    "Não consegui baixar {nome} ({mb} MB), que a captura de movimento precisa. Precisa de internet na primeira vez.": ["Couldn't download {nome} ({mb} MB), which motion capture needs. An internet connection is needed the first time.", "モーションキャプチャに必要な {nome}（{mb} MB）をダウンロードできませんでした。初回はインターネット接続が必要です。"],
    // pacotes de movimento
    "Os movimentos servem para qualquer personagem VRoid e ficam guardados neste aparelho. Se os braços ou as pernas ficarem fora do lugar, corrija em Movimento › Ajustar esqueleto (vale para todos os movimentos) ou em ⋯ › Ossos (a ligação de um movimento).": ["Motions work with any VRoid character and are saved on this device. If arms or legs end up out of place, fix it in Motion › Adjust skeleton (applies to all motions) or in ⋯ › Bones (one motion's mapping).", "モーションはどの VRoid キャラクターにも使え、この端末に保存されます。腕や脚の位置がずれたら、「モーション › スケルトンを調整」（全モーション共通）か「⋯ › ボーン」（モーションごとの対応）で直してください。"],
    "Nenhum movimento ainda. Importe um pacote: .vrma (VRM Animation), .fbx (Mixamo), .bvh, .glb com animação, ou um ZIP com vários.": ["No motions yet. Import a pack: .vrma (VRM Animation), .fbx (Mixamo), .bvh, a .glb with animation, or a ZIP with several.", "モーションはまだありません。パックを読み込んでください: .vrma（VRM Animation）、.fbx（Mixamo）、.bvh、アニメーション付き .glb、または複数入りの ZIP。"],
    "Importar movimentos (.vrma, .fbx, .bvh, .glb ou um ZIP com vários)": ["Import motions (.vrma, .fbx, .bvh, .glb or a ZIP with several)", "モーションを読み込む（.vrma、.fbx、.bvh、.glb、または複数入りの ZIP）"],
    "Importar...": ["Import...", "読み込む..."], "Avulsos": ["Loose", "単体"], "Apagar pacote": ["Delete pack", "パックを削除"], "Tocar": ["Play", "再生"], "Parar": ["Stop", "停止"], "Repetir": ["Loop", "ループ"],
    "Velocidade": ["Speed", "速度"], "Mais": ["More", "その他"], "Renomear...": ["Rename...", "名前を変更..."], "Renomear movimento": ["Rename motion", "モーションの名前を変更"], "Ossos...": ["Bones...", "ボーン..."],
    "Apagar": ["Delete", "削除"], "Lendo os movimentos": ["Reading motions", "モーションを読み込み中"], "Convertendo para o esqueleto do VRM...": ["Converting to the VRM skeleton...", "VRM スケルトンに変換中..."],
    "1 movimento importado.": ["1 motion imported.", "モーションを1つ読み込みました。"], "{n} movimentos importados.": ["{n} motions imported.", "モーションを{n}個読み込みました。"],
    "No cenário: {lista}.": ["On the map: {lista}.", "マップで: {lista}。"], "\"{nome}\" ao {estado}": ["\"{nome}\" when {estado}", "{estado}とき「{nome}」"],
    "ficar parada": ["standing", "立っている"], "andar": ["walking", "歩く"], "correr": ["running", "走る"], "pular": ["jumping", "ジャンプする"],
    "Movimentos que não abriram": ["Motions that didn't open", "開けなかったモーション"], "Entendi": ["Got it", "OK"],
    "Ossos do movimento": ["Motion bones", "モーションのボーン"], "Osso": ["Bone", "ボーン"], "— (não ligar)": ["— (don't map)", "—（対応させない）"], "Ligação dos ossos guardada.": ["Bone mapping saved.", "ボーンの対応を保存しました。"],
    "Os .vrma já vêm no esqueleto do VRM: não há o que ligar.": [".vrma files already use the VRM skeleton: there is nothing to map.", ".vrma はすでに VRM スケルトンなので、対応付けは不要です。"],
    "\"{nome}\" tem {n} ossos. O WEBC liga pelos nomes; se um membro mexe errado (ou não mexe), escolha aqui o osso certo do arquivo para cada osso da personagem.": ["\"{nome}\" has {n} bones. WEBC maps them by name; if a limb moves wrong (or doesn't move), choose the right bone from the file for each of the character's bones here.", "「{nome}」には {n} 個のボーンがあります。WEBC は名前で対応付けます。手足の動きがおかしい（または動かない）ときは、キャラクターの各ボーンに合うファイルのボーンをここで選んでください。"],
    "Apagar o pacote \"{nome}\"": ["Delete the pack \"{nome}\"", "パック「{nome}」を削除"], "Apagar os {n} movimentos de \"{nome}\"?": ["Delete the {n} motions of \"{nome}\"?", "「{nome}」のモーション {n} 個を削除しますか？"],
    "Esse .fbx não tem animação (é só um modelo).": ["This .fbx has no animation (it's only a model).", "この .fbx にはアニメーションがありません（モデルのみ）。"], "Esse .glb não tem animação (é só um modelo).": ["This .glb has no animation (it's only a model).", "この .glb にはアニメーションがありません（モデルのみ）。"],
    "Esse .vrma não mexe em nenhum osso.": ["This .vrma doesn't move any bone.", "この .vrma はどのボーンも動かしません。"], "Esse .vrma não tem nenhuma animação do VRM dentro.": ["This .vrma has no VRM animation inside.", "この .vrma には VRM アニメーションが入っていません。"],
    "Esse arquivo não é um movimento (.vrma, .fbx, .bvh ou .glb).": ["This file isn't a motion (.vrma, .fbx, .bvh or .glb).", "このファイルはモーション（.vrma、.fbx、.bvh、.glb）ではありません。"], "Esse movimento não está mais guardado.": ["This motion is no longer saved.", "このモーションはもう保存されていません。"],
    "Tipo de movimento desconhecido.": ["Unknown motion type.", "不明なモーションの種類です。"],
    // cenário
    "Cenário": ["Map", "マップ"], "cenário": ["map", "マップ"], "Abrir cenário...": ["Open map...", "マップを開く..."], "Sem cenário (chão simples)": ["No map (plain floor)", "マップなし（シンプルな床）"], "{nome} (o da sala)": ["{nome} (the room's)", "{nome}（ルームのもの）"],
    "Abrir cenário: .blend, .glb, .gltf, .fbx, .obj, .dae, .stl, .ply, .3ds, .3mf, .usdz, ZIP ou .unitypackage": ["Open map: .blend, .glb, .gltf, .fbx, .obj, .dae, .stl, .ply, .3ds, .3mf, .usdz, ZIP or .unitypackage", "マップを開く: .blend、.glb、.gltf、.fbx、.obj、.dae、.stl、.ply、.3ds、.3mf、.usdz、ZIP、.unitypackage"],
    "Converter um mapa para .glb (Blender .blend, .fbx, .obj, .dae, .stl, .ply, .3ds, .3mf, .usdz, glTF, ZIP, .unitypackage)": ["Convert a map to .glb (Blender .blend, .fbx, .obj, .dae, .stl, .ply, .3ds, .3mf, .usdz, glTF, ZIP, .unitypackage)", "マップを .glb に変換（Blender .blend、.fbx、.obj、.dae、.stl、.ply、.3ds、.3mf、.usdz、glTF、ZIP、.unitypackage）"],
    "Abrindo o cenário...": ["Opening the map...", "マップを開いています..."], "Apagar este": ["Delete this one", "これを削除"], "Apagar cenário": ["Delete map", "マップを削除"], "Apagar \"{nome}\" deste navegador?": ["Delete \"{nome}\" from this browser?", "「{nome}」をこのブラウザから削除しますか？"],
    "Andar pelo cenário": ["Walk around the map", "マップを歩く"], "Andar pelo cenário (W A S D)": ["Walk around the map (W A S D)", "マップを歩く（W A S D）"],
    "Andar: W A S D ou as setas · Shift corre · Espaço pula · arraste para girar a câmera · a rodinha aproxima. No celular, use o direcional da tela.": ["Walk: W A S D or the arrows · Shift runs · Space jumps · drag to turn the camera · scroll to zoom. On a phone, use the on-screen pad.", "移動: W A S D か矢印キー・Shift で走る・Space でジャンプ・ドラッグでカメラ回転・ホイールでズーム。スマホでは画面のパッドを使います。"],
    "W A S D ou as setas andam · Shift corre · Espaço pula · V voa (Espaço sobe, C desce) · arrastar gira a câmera · a rodinha aproxima. No celular aparece um direcional.": ["W A S D or the arrows walk · Shift runs · Space jumps · V flies (Space up, C down) · drag turns the camera · scroll zooms. On a phone, a pad appears.", "W A S D か矢印キーで歩く・Shift で走る・Space でジャンプ・V で飛ぶ（Space で上昇、C で下降）・ドラッグでカメラ回転・ホイールでズーム。スマホでは方向パッドが出ます。"],
    "V liga e desliga · Espaço sobe · C desce · Shift vai mais rápido": ["V toggles · Space goes up · C goes down · Shift goes faster", "V でオン/オフ・Space で上昇・C で下降・Shift で速く"],
    "Voando: anda para onde a câmera olha, Espaço sobe, C desce, Shift vai mais rápido, V para de voar. Achou o lugar? Cenário › \"Começar aqui\".": ["Flying: you move where the camera looks, Space goes up, C goes down, Shift goes faster, V stops flying. Found the spot? Map › \"Start here\".", "飛行中: カメラの向きに進みます。Space で上昇、C で下降、Shift で速く、V で着地。場所が決まったら「マップ › ここからスタート」。"],
    "Tamanho do cenário": ["Map size", "マップのサイズ"], "Tamanho (1 = como veio)": ["Size (1 = as imported)", "サイズ（1 = 元のまま）"], "× 10": ["× 10", "× 10"], "÷ 10": ["÷ 10", "÷ 10"], "Girar o cenário": ["Rotate the map", "マップを回転"],
    "O mapa veio deitado (Z para cima)": ["The map came in lying down (Z up)", "マップが寝ている（Z が上）"], "Arquivos de programas em que o Z aponta para cima (.stl, .ply, alguns .obj) aparecem deitados: marque para levantar.": ["Files from programs where Z points up (.stl, .ply, some .obj) appear lying down: check this to stand them up.", "Z が上向きのソフトのファイル（.stl、.ply、一部の .obj）は寝た状態で表示されます。チェックすると起こします。"],
    "Posição do mapa": ["Map position", "マップの位置"], "Para os lados (X)": ["Sideways (X)", "左右（X）"], "Para cima e para baixo (Y)": ["Up and down (Y)", "上下（Y）"], "Para a frente e para trás (Z)": ["Forward and back (Z)", "前後（Z）"],
    "Move o mapa inteiro; a personagem fica onde está. Útil para encaixar o mapa em volta dela (depois, \"Começar aqui\").": ["Moves the whole map; the character stays where it is. Useful to fit the map around it (then \"Start here\").", "マップ全体を動かします。キャラクターはそのままです。キャラクターの周りにマップを合わせるのに便利です（その後「ここからスタート」）。"],
    "Zerar a posição": ["Reset position", "位置をリセット"], "Começar aqui": ["Start here", "ここからスタート"], "Voltar ao começo": ["Back to the start", "スタート地点に戻る"], "Esquecer o começo": ["Forget the start point", "スタート地点を消す"],
    "Ponto de partida guardado: é aqui que ela aparece neste cenário": ["Start point saved: the character appears here on this map", "スタート地点を保存しました。このマップではここに現れます"],
    "Velocidade ao andar": ["Walking speed", "歩く速さ"], " médio": [" medium", " 普通"], " rápido": [" fast", " 速い"], "No cenário, usar ao": ["On the map, use when", "マップで使うモーション"], "Como": ["How", "方法"],
    "Na sala, o cenário é o de quem criou: só essa pessoa muda o tamanho, a posição e o começo, e só ela pode voar.": ["In a room, the map belongs to its creator: only they can change its size, position and start point, and only they can fly.", "ルームのマップは作成者のものです。サイズ・位置・スタート地点の変更と飛行は作成者だけができます。"],
    "Você está na sua sala: o tamanho, o giro, a posição e o começo do cenário vão para todos. Para trocar o cenário, use Sala › Trocar o cenário da sala.": ["You're in your room: the map's size, rotation, position and start point apply to everyone. To change the map, use Rooms › Change the room map.", "自分のルームにいます。マップのサイズ・回転・位置・スタート地点は全員に反映されます。マップを変えるには「ルーム › ルームのマップを変更」を使ってください。"],
    "Cenário \"{nome}\": {n} triângulos, {x} × {z} m.": ["Map \"{nome}\": {n} triangles, {x} × {z} m.", "マップ「{nome}」: {n} ポリゴン、{x} × {z} m。"],
    "Qual modelo é o cenário?": ["Which model is the map?", "どのモデルがマップですか？"], "O pacote tem {n} modelos. Escolha o que é o mapa (em geral, o maior). Os outros (objetos soltos) não são colocados.": ["The package has {n} models. Choose the one that is the map (usually the biggest). The others (loose objects) aren't placed.", "パッケージには {n} 個のモデルがあります。マップになるもの（たいてい一番大きいもの）を選んでください。ほか（単体のオブジェクト）は配置されません。"],
    "Esse arquivo não abre aqui": ["This file doesn't open here", "このファイルはここでは開けません"], "Mapas do VRChat e do Unity": ["VRChat and Unity maps", "VRChat と Unity のシーン"],
    "Converter": ["Convert", "変換"], "Convertendo para .glb": ["Converting to .glb", ".glb に変換中"], "Salvar em .glb": ["Save as .glb", ".glb で保存"], "Salvar o cenário (.glb)": ["Save the map (.glb)", "マップを保存（.glb）"],
    "Salvar o mapa convertido (.glb)": ["Save the converted map (.glb)", "変換したマップを保存（.glb）"], "\"{nome}\" convertido {como}: {tamanho}.": ["\"{nome}\" converted {como}: {tamanho}.", "「{nome}」を{como}変換しました: {tamanho}。"],
    "\"{nome}\" convertido {como}: {tamanho}, {n} triângulos.": ["\"{nome}\" converted {como}: {tamanho}, {n} triangles.", "「{nome}」を{como}変換しました: {tamanho}、{n} ポリゴン。"],
    "já estava em .glb": ["(it was already .glb)", "（すでに .glb）"], "pelo Blender do aparelho": ["with Blender", "Blender で"], "pelo leitor próprio de .blend": ["with the built-in .blend reader", "内蔵の .blend リーダーで"],
    // esqueleto
    "Corrige o esqueleto desta personagem. Vale para tudo: a pose parada, os pacotes de movimento e a captura pela câmera. Fica guardado com ela.": ["Fixes this character's skeleton. Applies to everything: the idle pose, motion packs and camera capture. It's saved with the character.", "このキャラクターのスケルトンを補正します。待機ポーズ、モーションパック、カメラキャプチャのすべてに適用され、キャラクターと一緒に保存されます。"],
    "Braços": ["Arms", "腕"], "Braços em descanso (0° = abertos em T, 90° = colados no corpo)": ["Arms at rest (0° = T-pose, 90° = against the body)", "腕の休めの角度（0° = Tポーズ、90° = 体に沿う）"], "Proporções": ["Proportions", "プロポーション"],
    "Altura (a personagem inteira)": ["Height (the whole character)", "身長（キャラクター全体）"], "Correção por osso": ["Per-bone correction", "ボーンごとの補正"], "Inclinar para a frente / trás (X)": ["Tilt forward / back (X)", "前後に傾ける（X）"],
    "Girar (Y)": ["Turn (Y)", "回す（Y）"], "Inclinar para os lados (Z)": ["Tilt sideways (Z)", "左右に傾ける（Z）"], "Torcer (X)": ["Twist (X)", "ねじる（X）"], "Virar para dentro / fora (Y)": ["Turn in / out (Y)", "内側/外側に向ける（Y）"],
    "Tombar de lado (Z)": ["Tip sideways (Z)", "横に倒す（Z）"], "Ponta para cima / baixo (X)": ["Tip up / down (X)", "先を上下に（X）"], "Para os lados": ["Sideways", "左右"], "Para cima/baixo": ["Up/down", "上下"],
    "Para a frente / trás (Y)": ["Forward / back (Y)", "前後（Y）"], "Para cima / baixo (Z)": ["Up / down (Z)", "上下（Z）"], "Espelhar no outro lado": ["Mirror to the other side", "反対側にも反映"],
    "Zerar este osso": ["Reset this bone", "このボーンをリセット"], "Zerar": ["Reset", "リセット"], "Zerar o ajuste": ["Reset the adjustment", "調整をリセット"], "Zerar tudo": ["Reset everything", "すべてリセット"], "Voltar ao automático": ["Back to automatic", "自動に戻す"],
    "Voltar o esqueleto ao que veio no modelo (braços, proporções e todos os ossos)?": ["Reset the skeleton to how it came in the model (arms, proportions and all bones)?", "スケルトンをモデルの元の状態（腕、プロポーション、すべてのボーン）に戻しますか？"],
    "Quadril": ["Hips", "腰"], "Coluna": ["Spine", "背骨"], "Peito": ["Chest", "胸"], "Peito (alto)": ["Upper chest", "胸（上部）"], "Pescoço": ["Neck", "首"], "Cabeça": ["Head", "頭"], "Ombro": ["Shoulder", "肩"],
    "Braço": ["Upper arm", "上腕"], "Antebraço": ["Forearm", "前腕"], "Mão": ["Hand", "手"], "Mãos": ["Hands", "手"], "Coxa": ["Thigh", "太もも"], "Canela": ["Shin", "すね"], "Pé": ["Foot", "足"], "Dedos do pé": ["Toes", "つま先"], "Pernas": ["Legs", "脚"],
    "Dedos": ["Fingers", "指"], "Polegar": ["Thumb", "親指"], "Indicador": ["Index", "人差し指"], "Médio": ["Middle", "中指"], "Anelar": ["Ring", "薬指"], "Mínimo": ["Little", "小指"], "base": ["base", "付け根"], "ponta": ["tip", "先端"],
    "esq.": ["L", "左"], "dir.": ["R", "右"],
    // câmera e desempenho
    "Câmera e desempenho": ["Camera and performance", "カメラとパフォーマンス"],
  });
  C.PADROES.push(
    [/^de (\.\w+)$/, "from $1", "$1 から"],
    [/^Mais opções de (.+)$/, "More options for $1", "$1 のその他の操作"],
    [/^Parar (.+)$/, "Stop $1", "$1 を停止"],
    [/^Tocar (.+)$/, "Play $1", "$1 を再生"],
  );
})();

// ── menus, janelas e avisos do app (jogar e conversar) ──────────────
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    // menus
    "Personagem": ["Character", "キャラクター"], "Conversa": ["Chat", "会話"], "IA": ["AI", "AI"], "Voz": ["Voice", "ボイス"], "Exibir": ["View", "表示"], "Ajuda": ["Help", "ヘルプ"],
    "Importar ZIP ou .vrm...": ["Import ZIP or .vrm...", "ZIP か .vrm を読み込む..."], "Importar avatar do Unity ou do Blender (.unitypackage, .fbx, .blend)...": ["Import a Unity or Blender avatar (.unitypackage, .fbx, .blend)...", "Unity・Blender のアバターを読み込む（.unitypackage、.fbx、.blend）..."],
    "Importar pasta...": ["Import folder...", "フォルダを読み込む..."], "Loja: personagens, mapas e animações...": ["Store: characters, maps and animations...", "ストア: キャラクター、マップ、アニメーション..."],
    "Trocar de personagem...": ["Switch character...", "キャラクターを切り替える..."], "Trocar de personagem": ["Switch character", "キャラクターを切り替える"], "Perfil e personalidade...": ["Profile and personality...", "プロフィールと性格..."],
    "Emoções e expressões...": ["Emotions and expressions...", "感情と表情..."], "Emoções e expressões": ["Emotions and expressions", "感情と表情"], "Áreas de toque...": ["Touch areas...", "タッチエリア..."],
    "Voz desta personagem...": ["This character's voice...", "このキャラクターのボイス..."], "Roupas...": ["Outfits...", "衣装..."], "Exportar personagem (ZIP)...": ["Export character (ZIP)...", "キャラクターを書き出す（ZIP）..."],
    "Apagar esta personagem...": ["Delete this character...", "このキャラクターを削除..."], "Nova conversa": ["New chat", "新しい会話"], "O que ela lembra (memória)...": ["What she remembers (memory)...", "覚えていること（メモリー）..."],
    "Histórico...": ["History...", "履歴..."], "Exportar memória (JSON)...": ["Export memory (JSON)...", "メモリーを書き出す（JSON）..."], "Importar memória...": ["Import memory...", "メモリーを読み込む..."],
    "Parar de falar": ["Stop talking", "話すのをやめる"], "Provedores e chaves...": ["Providers and keys...", "プロバイダーとキー..."], "Rotas e economia de tokens...": ["Routes and token saving...", "ルートとトークン節約..."],
    "Responder o simples sem IA": ["Answer simple things without AI", "簡単な返答は AI なしで"], "Só o motor local (sem IA)": ["Local engine only (no AI)", "ローカルエンジンのみ（AI なし）"], "Tudo pela IA": ["Everything through AI", "すべて AI で"],
    "Toques e saudações pela IA": ["Touches and greetings through AI", "タッチと挨拶を AI で"], "Configurar voz...": ["Set up voice...", "ボイスを設定..."], "Falar as respostas": ["Speak the replies", "返答を読み上げる"],
    "Mãos livres (conversa por voz)": ["Hands-free (voice chat)", "ハンズフリー（音声会話）"], "Ouvir (microfone)": ["Listen (microphone)", "聞く（マイク）"], "Testar a voz": ["Test the voice", "ボイスをテスト"],
    "Rosto": ["Face", "顔"], "Busto": ["Bust", "バストアップ"], "Corpo inteiro": ["Full body", "全身"], "Posição e tamanho...": ["Position and size...", "位置とサイズ..."], "Posição e tamanho": ["Position and size", "位置とサイズ"],
    "Qualidade das texturas...": ["Texture quality...", "テクスチャ品質..."], "Mostrar áreas de toque": ["Show touch areas", "タッチエリアを表示"], "Mostrar atalhos de expressão": ["Show expression shortcuts", "表情ショートカットを表示"],
    "Fundo...": ["Background...", "背景..."], "Salvar foto (PNG)...": ["Save photo (PNG)...", "写真を保存（PNG）..."], "Tela cheia": ["Full screen", "全画面"], "Primeiros passos": ["Getting started", "はじめに"],
    "Diagnóstico (personagem preta ou lenta)...": ["Diagnostics (black or slow character)...", "診断（キャラクターが黒い・重い）..."], "Núcleo do Live2D...": ["Live2D core...", "Live2D コア..."], "Créditos e licenças": ["Credits and licenses", "クレジットとライセンス"],
    "Atalhos de teclado": ["Keyboard shortcuts", "キーボードショートカット"], "Trocar de modo (conversar com a personagem)...": ["Switch mode (talk to the character)...", "モード切替（キャラクターと話す）..."],
    "Trocar de modo (jogar com outras pessoas)...": ["Switch mode (play with other people)...", "モード切替（ほかの人と遊ぶ）..."], "Entrar na conta...": ["Log in...", "ログイン..."], "Criar conta...": ["Create account...", "アカウント作成..."],
    "Meu perfil...": ["My profile...", "マイプロフィール..."], "Salas: entrar ou criar...": ["Rooms: join or create...", "ルーム: 入る・作る..."], "Link da sala...": ["Room link...", "ルームのリンク..."],
    "Opções da sala (pública, senha, pessoas, bate-papo)...": ["Room options (public, password, people, chat)...", "ルームの設定（公開、パスワード、人数、チャット）..."], "Trocar o cenário da sala...": ["Change the room map...", "ルームのマップを変更..."],
    "Ajustar o cenário da sala (tamanho, posição, começo)...": ["Adjust the room map (size, position, start)...", "ルームのマップを調整（サイズ、位置、スタート）..."], "Fechar a sala para todos": ["Close the room for everyone", "全員のルームを閉じる"],
    "Como jogar": ["How to play", "遊び方"], "Jogar com outras pessoas": ["Play with other people", "ほかの人と遊ぶ"], "Entrar: ": ["Join: ", "入室: "], "Criar uma sala: ": ["Create a room: ", "ルームを作る: "], "Andar: ": ["Walk: ", "移動: "],
    "Interagir: ": ["Interact: ", "交流: "], "Vídeo: ": ["Video: ", "動画: "], "Entrar:": ["Join:", "入室:"], "Criar uma sala:": ["Create a room:", "ルームを作る:"], "Andar:": ["Walk:", "移動:"], "Interagir:": ["Interact:", "交流:"], "Vídeo:": ["Video:", "動画:"],
    "na página Sala, escolha uma sala da lista (ou cole o link que a pessoa mandou), um nome e uma personagem. Sem uma personagem .vrm, você entra com um boneco simples.": ["on the Rooms page, choose a room from the list (or paste the link someone sent you), a name and a character. Without a .vrm character, you join as a simple dummy.", "ルームページで、一覧からルームを選び（または送られてきたリンクを貼り付け）、名前とキャラクターを決めます。.vrm キャラクターがなければシンプルな人形で入ります。"],
    "na página Sala, ＋ Criar sala: escolha as opções e o cenário (um dos seus, de Movimento › Cenário, ou um mapa da loja) e mande o link.": ["on the Rooms page, ＋ Create room: choose the options and the map (one of yours, from Motion › Map, or a map from the store) and send the link.", "ルームページの「＋ ルームを作成」で、設定とマップ（「モーション › マップ」の自分のもの、またはストアのマップ）を選び、リンクを送ります。"],
    "W A S D ou as setas, Shift corre, Espaço pula, arrastar gira a câmera. No celular, o direcional da tela. Quem criou a sala pode voar atravessando as paredes (V; Espaço sobe, C desce) para achar um lugar e marcar onde todos começam (Sala › Ajustar o cenário da sala › Começar aqui).": ["W A S D or the arrows, Shift runs, Space jumps, drag turns the camera. On a phone, the on-screen pad. The room's creator can fly through walls (V; Space up, C down) to find a spot and mark where everyone starts (Rooms › Adjust the room map › Start here).", "W A S D か矢印キー、Shift で走る、Space でジャンプ、ドラッグでカメラ回転。スマホでは画面のパッド。ルームの作成者は壁を通り抜けて飛び（V、Space で上昇、C で下降）、全員のスタート地点を決められます（ルーム › ルームのマップを調整 › ここからスタート）。"],
    "escreva na caixa de texto (aparece um balão em cima da sua personagem), use os gestos e as expressões embaixo do palco e, com Movimento › Captura de movimento, mexa os braços, as mãos e o rosto da personagem pela câmera: os outros veem.": ["type in the text box (a bubble appears above your character), use the gestures and expressions below the stage and, with Motion › Motion capture, move your character's arms, hands and face with the camera: the others see it.", "テキスト欄に入力すると、キャラクターの上に吹き出しが出ます。ステージ下のジェスチャーや表情を使い、「モーション › モーションキャプチャ」でカメラから腕・手・顔を動かせます。ほかの人にも見えます。"],
    "o botão 📺 (ou Sala › Vídeo na tela) põe um vídeo do YouTube, Vimeo, Twitch ou um arquivo (.mp4, .webm) numa tela no cenário, que segue a sua personagem ou fica parada. Na sala, todos veem a sua tela e o mesmo pedaço do vídeo; pausar e pular vale para todos.": ["the 📺 button (or Rooms › Video on a screen) puts a YouTube, Vimeo, Twitch video or a file (.mp4, .webm) on a screen in the map, which follows your character or stays put. In a room, everyone sees your screen and the same part of the video; pausing and skipping apply to everyone.", "📺 ボタン（または「ルーム › スクリーンに動画」）で、YouTube・Vimeo・Twitch の動画やファイル（.mp4、.webm）をマップ上のスクリーンに流せます。スクリーンはキャラクターについていくか、その場に固定できます。ルームでは全員が同じ場面を見て、一時停止やスキップも全員に反映されます。"],
    "Neste modo não há chat bot nem funções de IA. O link só dá acesso à sala.": ["This mode has no chat bot or AI features. The link only gives access to the room.", "このモードにはチャットボットや AI 機能はありません。リンクで入れるのはルームだけです。"],
    // jogar
    "Sala: {nome}": ["Room: {nome}", "ルーム: {nome}"], "1 pessoa": ["1 person", "1人"], "{n} pessoas": ["{n} people", "{n}人"], "🎮 Entrar numa sala": ["🎮 Join a room", "🎮 ルームに入る"], "Jogar": ["Play", "遊ぶ"],
    "Modo de jogar: crie uma sala ou entre numa pelo link (menu Sala). As mensagens das pessoas da sala aparecem aqui.": ["Play mode: create a room or join one by link (Rooms menu). Messages from people in the room appear here.", "プレイモード: ルームを作るか、リンクで入ってください（ルームメニュー）。ルームの人のメッセージはここに表示されます。"],
    "Personagem e sala": ["Character and room", "キャラクターとルーム"], "Personagem e conversa": ["Character and chat", "キャラクターと会話"], "A personagem e a conversa lado a lado": ["The character and the chat side by side", "キャラクターと会話を横に並べる"],
    "Foco na personagem": ["Focus on the character", "キャラクター中心"], "A personagem grande, a conversa flutuando": ["The character large, the chat floating", "キャラクターを大きく、会話はフロート"], "Celular": ["Phone", "スマホ"],
    "Personagem em cima, conversa embaixo": ["Character on top, chat below", "上にキャラクター、下に会話"], "{nome} está entre as suas personagens (Personagem › Trocar).": ["{nome} is now among your characters (Character › Switch).", "{nome} をキャラクターに追加しました（キャラクター › 切り替え）。"],
    "\"{nome}\" foi para Movimento › Cenário: abra uma personagem VRoid para andar nele.": ["\"{nome}\" went to Motion › Map: open a VRoid character to walk in it.", "「{nome}」を「モーション › マップ」に追加しました。VRoid キャラクターを開くと歩けます。"],
    "\"{nome}\" foi para Movimento › Pacotes de movimento.": ["\"{nome}\" went to Motion › Motion packs.", "「{nome}」を「モーション › モーションパック」に追加しました。"],
    "Esse mundo saiu da loja.": ["This map was removed from the store.", "このマップはストアから削除されました。"], "Essa animação não abriu.": ["This animation didn't open.", "このアニメーションを開けませんでした。"],
    "Na loja, as personagens são VRM (.vrm): modelos Live2D não entram.": ["In the store, characters are VRM (.vrm): Live2D models aren't accepted.", "ストアのキャラクターは VRM（.vrm）です。Live2D モデルは公開できません。"],
    "Animação para publicar (.vrma, .bvh, .fbx ou .glb)": ["Animation to publish (.vrma, .bvh, .fbx or .glb)", "公開するアニメーション（.vrma、.bvh、.fbx、.glb）"], "Mundo para publicar (qualquer formato de cenário; vira .glb)": ["Map to publish (any map format; becomes .glb)", "公開するマップ（どのマップ形式でも可。.glb に変換）"],
    "Preparando a sua personagem...": ["Getting your character ready...", "キャラクターを準備しています..."], "Convertendo o avatar para VRM": ["Converting the avatar to VRM", "アバターを VRM に変換中"], "Convertendo o mundo para .glb": ["Converting the map to .glb", "マップを .glb に変換中"],
    "Tema": ["Theme", "テーマ"], "Idioma": ["Language", "言語"], "Conta": ["Account", "アカウント"], "Início": ["Home", "ホーム"], "Loja": ["Store", "ストア"],
    // personagens
    "Nenhuma personagem ainda.": ["No characters yet.", "キャラクターはまだいません。"], "Importe uma personagem para conversar.": ["Import a character to chat.", "会話するにはキャラクターを読み込んでください。"], "Sem personagem": ["No character", "キャラクターなし"],
    "Importar personagem (ZIP, .vrm, .blend, .unitypackage ou .model3.json)": ["Import character (ZIP, .vrm, .blend, .unitypackage or .model3.json)", "キャラクターを読み込む（ZIP、.vrm、.blend、.unitypackage、.model3.json）"],
    "Importar avatar do Unity ou do Blender (.unitypackage, .fbx, .glb, .blend ou um ZIP com eles)": ["Import a Unity or Blender avatar (.unitypackage, .fbx, .glb, .blend or a ZIP with them)", "Unity・Blender のアバターを読み込む（.unitypackage、.fbx、.glb、.blend、それらの ZIP）"],
    "Solte o ZIP do modelo, o arquivo .vrm ou o avatar (.unitypackage, .fbx) — ou use Personagem › Importar pasta.": ["Drop the model ZIP, the .vrm file or the avatar (.unitypackage, .fbx) — or use Character › Import folder.", "モデルの ZIP、.vrm ファイル、アバター（.unitypackage、.fbx）をドロップするか、「キャラクター › フォルダを読み込む」を使ってください。"],
    "Pelo navegador, escolha o ZIP ou use Importar pasta.": ["In the browser, choose the ZIP or use Import folder.", "ブラウザでは ZIP を選ぶか、「フォルダを読み込む」を使ってください。"], "Escolher o arquivo...": ["Choose the file...", "ファイルを選ぶ..."],
    "Não consegui abrir essa personagem.": ["Couldn't open this character.", "このキャラクターを開けませんでした。"], "Essa personagem não está mais guardada.": ["This character is no longer saved.", "このキャラクターはもう保存されていません。"],
    "Qual é o avatar?": ["Which one is the avatar?", "どれがアバターですか？"], "O pacote tem mais de um modelo. O primeiro costuma ser o avatar; os outros podem ser acessórios ou animações.": ["The package has more than one model. The first is usually the avatar; the others may be accessories or animations.", "パッケージに複数のモデルがあります。たいてい最初のものがアバターで、ほかはアクセサリーやアニメーションです。"],
    "Esse pacote não tem um modelo de avatar (.fbx, .glb ou .vrm)": ["This package has no avatar model (.fbx, .glb or .vrm)", "このパッケージにはアバターモデル（.fbx、.glb、.vrm）がありません"],
    "O pacote não diz a licença: avatares comprados quase nunca deixam redistribuir. A personagem fica só neste aparelho, marcada como \"não redistribuir\"; confira os termos de quem fez antes de mostrar para outras pessoas.": ["The package doesn't state a license: purchased avatars almost never allow redistribution. The character stays only on this device, marked \"do not redistribute\"; check the creator's terms before showing it to other people.", "パッケージにライセンスの記載がありません。購入したアバターはほとんど再配布できません。キャラクターはこの端末だけに「再配布不可」として保存されます。ほかの人に見せる前に作者の規約を確認してください。"],
    "Não vêm: os efeitos dos shaders do Unity (lilToon, Poiyomi...), as físicas do VRChat e as peças ligadas e desligadas pelo prefab (esconda as que sobrarem em Personagem › Editor de personagem).": ["Not included: Unity shader effects (lilToon, Poiyomi...), VRChat physics and parts toggled by the prefab (hide leftover ones in Character › Character editor).", "含まれないもの: Unity のシェーダー効果（lilToon、Poiyomi など）、VRChat の物理、プレハブで切り替えるパーツ（余ったものは「キャラクター › キャラクターエディター」で隠してください）。"],
    "O que é esse arquivo?": ["What is this file?", "このファイルは何ですか？"], "Modelo com licença": ["Licensed model", "ライセンス付きモデル"], "Importar": ["Import", "読み込む"],
    "O autor de \"{nome}\" não deixa redistribuir o modelo. Ele fica só neste navegador; não compartilhe o ZIP exportado. Importar?": ["The author of \"{nome}\" doesn't allow redistributing the model. It stays only in this browser; don't share the exported ZIP. Import?", "「{nome}」の作者はモデルの再配布を許可していません。このブラウザだけに保存されます。書き出した ZIP は共有しないでください。読み込みますか？"],
    "{nome} importada (VRoid): {roupas} roupa(s){variacoes}. Troque em Personagem › Editor de personagem.": ["{nome} imported (VRoid): {roupas} outfit(s){variacoes}. Change them in Character › Character editor.", "{nome} を読み込みました（VRoid）: 衣装 {roupas} 着{variacoes}。「キャラクター › キャラクターエディター」で変更できます。"],
    ", {n} variações de textura": [", {n} texture variants", "、テクスチャのバリエーション {n}"],
    "Apagar personagem": ["Delete character", "キャラクターを削除"], "Apagar {nome} deste navegador? As conversas e a memória dela também serão apagadas.": ["Delete {nome} from this browser? Her chats and memory will also be deleted.", "{nome} をこのブラウザから削除しますか？会話とメモリーも削除されます。"],
    "Exportar personagem": ["Export character", "キャラクターを書き出す"], "Exportar": ["Export", "書き出す"],
    "O autor marcou este modelo como \"não compartilhar\". O ZIP é para você levar para outro aparelho seu — não publique.": ["The author marked this model as \"do not share\". The ZIP is for moving it to another device of yours — don't publish it.", "作者はこのモデルを「共有禁止」にしています。ZIP は自分の別の端末に移すためのものです。公開しないでください。"],
    "Os modelos que você importa são dos autores deles e ficam só no seu aparelho. Respeite a licença de cada modelo.": ["The models you import belong to their authors and stay only on your device. Respect each model's license.", "読み込んだモデルの権利は作者にあり、あなたの端末だけに保存されます。各モデルのライセンスを守ってください。"],
    "Licença do modelo": ["Model license", "モデルのライセンス"], "Esqueleto: ": ["Skeleton: ", "スケルトン: "], "Rosto: ": ["Face: ", "顔: "], "Materiais: ": ["Materials: ", "マテリアル: "], "Arquivo: ": ["File: ", "ファイル: "],
    "Esqueleto:": ["Skeleton:", "スケルトン:"], "Rosto:": ["Face:", "顔:"], "Materiais:": ["Materials:", "マテリアル:"], "Arquivo:": ["File:", "ファイル:"], "Expressões:": ["Expressions:", "表情:"],
    // roupas e texturas
    "Roupa": ["Outfit", "衣装"], "Roupas (cada uma é um .vrm da mesma personagem)": ["Outfits (each one is a .vrm of the same character)", "衣装（同じキャラクターの .vrm ごと）"], "Adicionar roupa (.vrm)...": ["Add outfit (.vrm)...", "衣装を追加（.vrm）..."],
    "Adicionar roupa (outro .vrm da mesma personagem)": ["Add outfit (another .vrm of the same character)", "衣装を追加（同じキャラクターの別の .vrm）"], "Nome da roupa": ["Outfit name", "衣装の名前"], "Vestir": ["Wear", "着る"], "Vestindo": ["Wearing", "着用中"],
    "Tirar roupa da lista": ["Remove outfit from the list", "衣装を一覧から外す"], "Trocando de roupa...": ["Changing outfit...", "着替え中..."], "Peças, cores e mais roupas...": ["Parts, colors and more outfits...", "パーツ、色、衣装..."],
    "No VRoid Studio, vista outra roupa na mesma personagem e exporte de novo como VRM; depois adicione aqui. Pela conversa também dá: \"troca de roupa\".": ["In VRoid Studio, dress the same character in another outfit and export it again as VRM; then add it here. You can also ask in the chat: \"change outfit\".", "VRoid Studio で同じキャラクターに別の衣装を着せて VRM で書き出し、ここで追加してください。会話で「着替えて」と言っても変わります。"],
    "Este modelo não tem peças de roupa separadas.": ["This model has no separate outfit parts.", "このモデルには分かれた衣装パーツがありません。"], "Textura": ["Texture", "テクスチャ"], "Textura original": ["Original texture", "元のテクスチャ"],
    "Textura trocada": ["Texture changed", "テクスチャを変更しました"], "Texturas (um ZIP de roupa do VRoid ou imagens)": ["Textures (a VRoid outfit ZIP or images)", "テクスチャ（VRoid の衣装 ZIP か画像）"], "Guardar as texturas": ["Save the textures", "テクスチャを保存"],
    "Guardar texturas para trocar (ZIP ou imagens)...": ["Save textures to swap (ZIP or images)...", "差し替え用テクスチャを保存（ZIP か画像）..."], "Item de roupa do VRoid Studio": ["VRoid Studio outfit item", "VRoid Studio の衣装アイテム"],
    "Esconder uma peça pode mostrar o corpo sem acabamento (o VRoid apaga a pele que a roupa cobre). A textura nova precisa ser do mesmo molde da peça, como as cores que vêm nos pacotes de roupa do VRoid; se o modelo foi exportado com as texturas juntas num atlas, ela não encaixa.": ["Hiding a part may show an unfinished body (VRoid removes the skin the clothes cover). The new texture must use the same template as the part, like the colors that come in VRoid outfit packs; if the model was exported with its textures merged into an atlas, it won't fit.", "パーツを隠すと、未処理の体が見えることがあります（VRoid は服で隠れる肌を削除します）。新しいテクスチャは VRoid の衣装パックの色違いのように、パーツと同じテンプレートである必要があります。テクスチャがアトラスにまとめて書き出されたモデルでは合いません。"],
    // exibir, qualidade e fundo
    "Qualidade das texturas": ["Texture quality", "テクスチャ品質"], "Maior textura aceita": ["Largest texture allowed", "最大テクスチャサイズ"], "Abra uma personagem para escolher a qualidade.": ["Open a character to choose the quality.", "品質を選ぶにはキャラクターを開いてください。"],
    "Modelos com texturas muito grandes podem aparecer pretos ou deixar o app lento em celulares: a placa de vídeo não aguenta. Com texturas menores a personagem quase não muda na tela e gasta bem menos memória.": ["Models with very large textures may appear black or make the app slow on phones: the GPU can't handle them. With smaller textures the character barely changes on screen and uses much less memory.", "テクスチャがとても大きいモデルは、スマホでは黒く表示されたり動作が重くなったりします（GPU が対応できません）。小さいテクスチャでも見た目はほとんど変わらず、メモリを大幅に節約できます。"],
    "A placa de vídeo do aparelho reiniciou (pouca memória). Vou recarregar a personagem com texturas menores.": ["The device's GPU restarted (low memory). Reloading the character with smaller textures.", "端末の GPU が再起動しました（メモリ不足）。小さいテクスチャでキャラクターを読み込み直します。"],
    "Conferência na placa de vídeo": ["GPU check", "GPU チェック"], "Placa de vídeo": ["GPU", "GPU"], "Tipo de aparelho": ["Device type", "端末の種類"], "Limite usado agora": ["Limit in use now", "現在の上限"],
    "(o navegador não informa)": ["(the browser doesn't say)", "（ブラウザが提供していません）"], "(não carregado)": ["(not loaded)", "（未読み込み）"], "✔ texturas ok": ["✔ textures ok", "✔ テクスチャ OK"], "✖ textura preta (não subiu)": ["✖ black texture (didn't upload)", "✖ テクスチャが黒い（読み込み失敗）"],
    "Fundo do palco": ["Stage background", "ステージの背景"], "Fundo": ["Background", "背景"], "Padrão do tema": ["Theme default", "テーマの標準"], "Céu": ["Sky", "空"], "Quarto (tons quentes)": ["Room (warm tones)", "部屋（暖色）"], "Tela verde (para gravar)": ["Green screen (for recording)", "グリーンバック（録画用）"],
    "Uma imagem minha...": ["An image of mine...", "自分の画像..."], "Imagem de fundo": ["Background image", "背景画像"], "Escolher imagem...": ["Choose image...", "画像を選ぶ..."], "Para os lados": ["Sideways", "左右"], "Zoom": ["Zoom", "ズーム"],
    "Arraste as áreas; a alça muda o tamanho.": ["Drag the areas; the handle changes the size.", "エリアをドラッグ。ハンドルでサイズを変更します。"], "+ Retângulo": ["+ Rectangle", "+ 四角形"], "− Retângulo": ["− Rectangle", "− 四角形"], "Áreas de toque salvas.": ["Touch areas saved.", "タッチエリアを保存しました。"],
    "Dica: a rodinha do mouse sobre a personagem também dá zoom.": ["Tip: the mouse wheel over the character also zooms.", "ヒント: キャラクターの上でマウスホイールを回してもズームできます。"], "Salvar foto": ["Save photo", "写真を保存"],
    "Este modelo não tem expressões de roupa. Todas as expressões ficam nos botões embaixo da personagem.": ["This model has no outfit expressions. All expressions are in the buttons below the character.", "このモデルには衣装用の表情がありません。表情はすべてキャラクター下のボタンにあります。"],
    "Nos modelos Live2D, as roupas e acessórios que o autor separou ficam nas expressões (como os atalhos do VTube Studio).": ["In Live2D models, the outfits and accessories the author separated are in the expressions (like VTube Studio hotkeys).", "Live2D モデルでは、作者が分けた衣装やアクセサリーは表情に入っています（VTube Studio のホットキーのように）。"],
    "Ligar/desligar (como um atalho do VTube Studio)": ["Toggle (like a VTube Studio hotkey)", "オン/オフ（VTube Studio のホットキーのように）"], "Ligada pela emoção (clique para fixar)": ["On because of the emotion (click to pin)", "感情でオン（クリックで固定）"],
    "expressão": ["expression", "表情"], "expressões": ["expressions", "表情"], "(o modelo não tem expressões)": ["(the model has no expressions)", "（モデルに表情がありません）"], "(padrão)": ["(default)", "（標準）"], "padrão": ["default", "標準"],
    "Acenar": ["Wave", "手を振る"], "Feliz": ["Happy", "うれしい"], "Triste": ["Sad", "かなしい"], "Brava": ["Angry", "おこる"], "Surpresa": ["Surprised", "おどろき"], "Neutra": ["Neutral", "ふつう"], "Rindo": ["Laughing", "わらう"], "Afeto": ["Affection", "好感度"],
    "Emoções salvas.": ["Emotions saved.", "感情を保存しました。"],
    "Para cada emoção, marque as expressões do modelo que devem ligar junto (o rosto já muda sozinho; as expressões somam lágrimas, corações, bochecha vermelha...). Clique no nome para ver.": ["For each emotion, check the model expressions that should turn on with it (the face already changes by itself; expressions add tears, hearts, blushing...). Click a name to preview.", "感情ごとに、一緒にオンにするモデルの表情を選んでください（顔は自動で変わります。表情は涙、ハート、赤面などを追加します）。名前をクリックするとプレビューします。"],
    // conversa e memória
    "Conversa com ": ["Chat with ", "会話: "], "Diga oi.": ["Say hi.", "あいさつしてみよう。"], "Ela": ["She", "彼女"], "Ela ainda não sabe nada sobre você.": ["She doesn't know anything about you yet.", "まだあなたのことを何も知りません。"],
    "O que ela lembra": ["What she remembers", "覚えていること"], "Ensinar": ["Teach", "教える"], "Ensinar algo (ex.: Gosta de café sem açúcar.)": ["Teach something (e.g.: Likes coffee without sugar.)", "何かを教える（例: 砂糖なしのコーヒーが好き。）"], "Esquecer": ["Forget", "忘れる"],
    "Apagar memória": ["Delete memory", "メモリーを削除"], "Memória apagada.": ["Memory deleted.", "メモリーを削除しました。"], "Memória salva.": ["Memory saved.", "メモリーを保存しました。"], "Memória reanalisada.": ["Memory re-analyzed.", "メモリーを再分析しました。"], "Reanalisar agora": ["Re-analyze now", "今すぐ再分析"],
    "Exportar memória": ["Export memory", "メモリーを書き出す"], "Importar memória": ["Import memory", "メモリーを読み込む"], "Exportar (JSON)": ["Export (JSON)", "書き出す（JSON）"], "Memória do aparelho": ["Device memory", "端末のメモリー"],
    "Copiar para o aparelho": ["Copy to the device", "端末にコピー"], "Copiar para o aparelho sozinho, ao sair do app": ["Copy to the device automatically when leaving the app", "アプリを閉じるとき自動で端末にコピー"], "Restaurar do aparelho": ["Restore from the device", "端末から復元"],
    "Cópia automática no aparelho (precisa da ponte)": ["Automatic copy on the device (needs the bridge)", "端末への自動コピー（ブリッジが必要）"], "Resumo das conversas": ["Chat summary", "会話の要約"], "Procurar nas conversas...": ["Search the chats...", "会話を検索..."],
    "— nova conversa —": ["— new chat —", "— 新しい会話 —"], "memória": ["memory", "メモリー"],
    "As conversas ficam neste aparelho. Ao abrir, ela relê o que ficou e lembra de você (nome, gostos, planos). Conversa › O que ela lembra, para ver, corrigir, exportar ou copiar para uma pasta do aparelho.": ["Chats stay on this device. When opened, she rereads what was said and remembers you (name, likes, plans). Chat › What she remembers, to view, fix, export or copy to a device folder.", "会話はこの端末に保存されます。開くと内容を読み返し、あなたのこと（名前、好み、予定）を思い出します。確認・修正・書き出し・フォルダへのコピーは「会話 › 覚えていること」から。"],
    "Perfil e personalidade": ["Profile and personality", "プロフィールと性格"], "Quem ela é": ["Who she is", "どんな人か"], "Personalidade": ["Personality", "性格"], "Jeito de falar": ["Way of speaking", "話し方"], "Primeira fala": ["First line", "最初のセリフ"],
    "Como ela chama você (opcional)": ["What she calls you (optional)", "あなたの呼び方（任意）"], "Seu nome (como ela lembra)": ["Your name (as she remembers it)", "あなたの名前（覚えている名前）"], "ex.: pelo nome, 'chefe', 'meu bem'...": ["e.g.: by name, 'boss', 'sweetie'...", "例: 名前で、「ボス」、「ねえ」など..."],
    "História, aparência, de onde vem. Vai para a IA a cada mensagem: quanto mais curto, menos tokens.": ["Background, appearance, where she's from. Sent to the AI with every message: the shorter, the fewer tokens.", "経歴、見た目、出身など。毎回 AI に送られるので、短いほどトークンが少なくなります。"],
    "Vai para a IA a cada mensagem (curto = menos tokens).": ["Sent to the AI with every message (short = fewer tokens).", "毎回 AI に送られます（短い = トークンが少ない）。"], "Perfil salvo.": ["Profile saved.", "プロフィールを保存しました。"], "Idioma das respostas": ["Reply language", "返答の言語"],
    "Português (Brasil)": ["Portuguese (Brazil)", "ポルトガル語（ブラジル）"], "Português (Portugal)": ["Portuguese (Portugal)", "ポルトガル語（ポルトガル）"], "Inglês": ["English", "英語"], "Espanhol": ["Spanish", "スペイン語"], "Japonês": ["Japanese", "日本語"],
    "A emoção muda o jeito de falar": ["Emotion changes the way of speaking", "感情で話し方が変わる"], "Hehe...": ["Hehe...", "えへへ..."], "Hmmm...": ["Hmmm...", "うーん..."], "Que gostoso...": ["That feels nice...", "気持ちいい..."], "Oi": ["Hi", "こんにちは"], "Oi!": ["Hi!", "こんにちは！"],
    // IA
    "IA: provedores e chaves": ["AI: providers and keys", "AI: プロバイダーとキー"], "IA: rotas e economia de tokens": ["AI: routes and token saving", "AI: ルートとトークン節約"], "Jeito da API": ["API style", "API の形式"], "Endereço da API": ["API address", "API のアドレス"],
    "Chave da API": ["API key", "API キー"], "Salvar chave": ["Save key", "キーを保存"], "Apagar chave": ["Delete key", "キーを削除"], "Chave salva.": ["Key saved.", "キーを保存しました。"], "Chave apagada.": ["Key deleted.", "キーを削除しました。"], "Pegar uma chave": ["Get a key", "キーを取得"],
    "Listar modelos": ["List models", "モデル一覧"], "Modelo": ["Model", "モデル"], "modelo (vazio = o do provedor)": ["model (empty = the provider's)", "モデル（空欄 = プロバイダーの標準）"], "Testar": ["Test", "テスト"], "Usar na conversa": ["Use in chat", "会話で使う"], "Compatível com OpenAI": ["OpenAI compatible", "OpenAI 互換"],
    "cole a chave": ["paste the key", "キーを貼り付け"], "cole a chave aqui": ["paste the key here", "ここにキーを貼り付け"], "•••••• (guardada)": ["•••••• (saved)", "••••••（保存済み）"], "•••••• (guardada — deixe vazio para manter)": ["•••••• (saved — leave empty to keep)", "••••••（保存済み — 空欄なら変更なし）"],
    "Ponte ligada: as chaves ficam guardadas no servidor e ele faz os pedidos — a chave não passa pelo navegador.": ["Bridge on: keys are stored on the server, which makes the requests — the key never passes through the browser.", "ブリッジ接続中: キーはサーバーに保存され、リクエストもサーバーが行います。キーはブラウザを通りません。"],
    "Sem a ponte local: a chave fica guardada neste navegador e o pedido vai direto ao provedor.": ["Without the local bridge: the key is stored in this browser and the request goes straight to the provider.", "ローカルブリッジなし: キーはこのブラウザに保存され、リクエストはプロバイダーに直接送られます。"],
    "Endereços extras que a ponte pode chamar": ["Extra addresses the bridge may call", "ブリッジが呼び出せる追加アドレス"], "Salvar endereços": ["Save addresses", "アドレスを保存"], "Endereços salvos.": ["Addresses saved.", "アドレスを保存しました。"], "Outros computadores da rede": ["Other computers on the network", "ネットワーク上のほかのコンピューター"],
    "Para uma IA em outro computador da sua rede (ex.: 192.168.0.10:11434). Os programas do próprio aparelho (127.0.0.1) já valem.": ["For an AI on another computer on your network (e.g.: 192.168.0.10:11434). Programs on the same machine (127.0.0.1) already work.", "ネットワーク上の別のコンピューターの AI 用（例: 192.168.0.10:11434）。同じマシンのプログラム（127.0.0.1）はそのまま使えます。"],
    "Motor local (0 tokens)": ["Local engine (0 tokens)", "ローカルエンジン（0 トークン）"], "local (0 tokens)": ["local (0 tokens)", "ローカル（0 トークン）"], "— (sem IA: motor local)": ["— (no AI: local engine)", "—（AI なし: ローカルエンジン）"], "— (usa a padrão)": ["— (uses the default)", "—（標準を使う）"],
    "Roda no próprio aparelho/computador: nada sai para a internet e não gasta créditos.": ["Runs on your own device/computer: nothing goes to the internet and it costs no credits.", "自分の端末・コンピューターで動きます。インターネットに何も送らず、クレジットも使いません。"],
    "Sem IA: respostas do motor local (0 tokens). Ligue uma IA em IA › Provedores.": ["No AI: local engine replies (0 tokens). Turn on an AI in AI › Providers.", "AI なし: ローカルエンジンが返答します（0 トークン）。「AI › プロバイダー」で AI をオンにしてください。"],
    "Sem configurar nada, o motor local conversa o básico (0 tokens). Para conversar de verdade, ligue uma IA em IA › Provedores: ChatGPT, Claude, Gemini, OpenRouter, Groq, DeepSeek... ou uma IA local (Ollama, LM Studio, llama.cpp) — nada sai do aparelho.": ["Without any setup, the local engine handles basic chat (0 tokens). For real conversations, turn on an AI in AI › Providers: ChatGPT, Claude, Gemini, OpenRouter, Groq, DeepSeek... or a local AI (Ollama, LM Studio, llama.cpp) — nothing leaves your device.", "設定しなくても、ローカルエンジンが簡単な会話をします（0 トークン）。本格的に話すには「AI › プロバイダー」で AI をオンにしてください: ChatGPT、Claude、Gemini、OpenRouter、Groq、DeepSeek など、またはローカル AI（Ollama、LM Studio、llama.cpp）なら端末の外に何も出ません。"],
    "Criatividade (0 a 1.5)": ["Creativity (0 to 1.5)", "創造性（0〜1.5）"], "Tamanho máximo da resposta (tokens)": ["Maximum reply length (tokens)", "返答の最大長（トークン）"], "Contexto longo a partir de (tokens)": ["Long context from (tokens)", "長いコンテキストの基準（トークン）"],
    "Trocas recentes no contexto": ["Recent exchanges in context", "コンテキストに含める最近のやりとり"], "Menos = mais barato; os assuntos antigos ainda entram pela memória quando têm a ver.": ["Fewer = cheaper; older topics still come in through memory when relevant.", "少ないほど安くなります。古い話題も関係があればメモリーから入ります。"],
    "Responder o simples sem IA (recomendado)": ["Answer simple things without AI (recommended)", "簡単な返答は AI なしで（推奨）"], "Guardar frases curtas (não gasta créditos de novo)": ["Save short phrases (no credits spent again)", "短いフレーズを保存（クレジットを再消費しない）"],
    "Reações a toques e saudações pela IA (rota leve)": ["Touch reactions and greetings through AI (light route)", "タッチの反応と挨拶を AI で（軽量ルート）"], "Intervalo mínimo entre reações a toque pela IA (s)": ["Minimum interval between AI touch reactions (s)", "AI のタッチ反応の最小間隔（秒）"], "Rotas salvas.": ["Routes saved.", "ルートを保存しました。"],
    "No espírito do claude-code-router: cada tipo de tarefa vai para o modelo certo, e o simples nem chega à IA.": ["In the spirit of claude-code-router: each kind of task goes to the right model, and simple things never reach the AI.", "claude-code-router の考え方で、タスクの種類ごとに適したモデルへ送り、簡単なものは AI に送りません。"],
    "IA › Rotas: um modelo barato/local para as tarefas leves (toques, memória, saudações), um mais forte para perguntas difíceis. Também dá para usar o claude-code-router como provedor.": ["AI › Routes: a cheap/local model for light tasks (touches, memory, greetings), a stronger one for hard questions. You can also use claude-code-router as a provider.", "「AI › ルート」: 軽いタスク（タッチ、メモリー、挨拶）には安価・ローカルなモデル、難しい質問には強いモデルを使います。claude-code-router をプロバイダーとして使うこともできます。"],
    "Para gastar menos: em IA › Rotas, use um modelo barato ou local na rota Leve (toques, memória, saudações) e deixe o motor local responder o simples.": ["To spend less: in AI › Routes, use a cheap or local model on the Light route (touches, memory, greetings) and let the local engine answer simple things.", "節約するには、「AI › ルート」の軽量ルート（タッチ、メモリー、挨拶）に安価・ローカルなモデルを使い、簡単な返答はローカルエンジンに任せてください。"],
    "saudação pela IA falhou": ["AI greeting failed", "AI の挨拶に失敗しました"], "toque pela IA falhou; vai a fala pronta": ["AI touch failed; using a canned line", "AI のタッチ反応に失敗したため、定型文を使います"],
    // voz
    "Voz (padrão)": ["Voice (default)", "ボイス（標準）"], "Usar a voz padrão": ["Use the default voice", "標準のボイスを使う"], "Gerador de voz": ["Voice generator", "音声生成"], "Listar vozes": ["List voices", "ボイス一覧"], "Voz salva.": ["Voice saved.", "ボイスを保存しました。"],
    "Tom (voz do navegador)": ["Pitch (browser voice)", "ピッチ（ブラウザの音声）"], "Testar a voz": ["Test the voice", "ボイスをテスト"], "Falar de novo": ["Speak again", "もう一度話す"], "Oi! Essa é a minha voz. Gostou?": ["Hi! This is my voice. Do you like it?", "こんにちは！これが私の声です。どうかな？"],
    "Este navegador não reconhece fala (use Chrome, Edge ou Safari)": ["This browser doesn't recognize speech (use Chrome, Edge or Safari)", "このブラウザは音声認識に対応していません（Chrome、Edge、Safari を使ってください）"], "Este navegador não reconhece fala.": ["This browser doesn't recognize speech.", "このブラウザは音声認識に対応していません。"],
    "Para economizar créditos: eleven_flash_v2_5 custa metade. O eleven_v3 entende emoções ([laughs], [sighs]...).": ["To save credits: eleven_flash_v2_5 costs half. eleven_v3 understands emotions ([laughs], [sighs]...).", "クレジット節約: eleven_flash_v2_5 は半額です。eleven_v3 は感情（[laughs]、[sighs] など）を理解します。"],
    "Usa a mesma chave da OpenAI da IA. O gpt-4o-mini-tts muda o tom conforme a emoção.": ["Uses the same OpenAI key as the AI. gpt-4o-mini-tts changes its tone with the emotion.", "AI と同じ OpenAI キーを使います。gpt-4o-mini-tts は感情に合わせて声の調子を変えます。"],
    "Instale e abra o VoiceStudio no aparelho (ele fica em http://127.0.0.1:3900). O WEBC usa a API dele; a voz é gerada no aparelho. O VoiceStudio é AGPL-3.0, de debpalash.": ["Install and open VoiceStudio on the device (it runs at http://127.0.0.1:3900). WEBC uses its API; the voice is generated on the device. VoiceStudio is AGPL-3.0, by debpalash.", "端末に VoiceStudio をインストールして起動してください（http://127.0.0.1:3900）。WEBC はその API を使い、音声は端末で生成されます。VoiceStudio は debpalash による AGPL-3.0 です。"],
    "Voz › Configurar: voz do navegador (grátis), ElevenLabs, OpenAI, VoiceStudio (no aparelho) ou outro servidor compatível. O microfone ao lado da caixa de texto escuta você; \"Mãos livres\" deixa a conversa toda por voz.": ["Voice › Set up: browser voice (free), ElevenLabs, OpenAI, VoiceStudio (on the device) or another compatible server. The microphone next to the text box listens to you; \"Hands-free\" makes the whole chat voice-based.", "「ボイス › 設定」: ブラウザの音声（無料）、ElevenLabs、OpenAI、VoiceStudio（端末上）、またはほかの互換サーバー。テキスト欄の横のマイクで聞き取り、「ハンズフリー」で会話をすべて音声にできます。"],
    // ajuda e núcleo do Live2D
    "Núcleo do Live2D": ["Live2D core", "Live2D コア"], "Falta o núcleo do Live2D (Cubism Core).": ["The Live2D core (Cubism Core) is missing.", "Live2D コア（Cubism Core）がありません。"],
    "Falta o núcleo do Live2D (veja o aviso na tela). Personagens VRoid (.vrm) abrem sem ele.": ["The Live2D core is missing (see the notice on screen). VRoid characters (.vrm) open without it.", "Live2D コアがありません（画面の案内を見てください）。VRoid キャラクター（.vrm）はなくても開けます。"],
    "Ele só é preciso para personagens Live2D (VTube Studio). Personagens VRoid (.vrm) abrem sem ele.": ["It's only needed for Live2D characters (VTube Studio). VRoid characters (.vrm) open without it.", "Live2D キャラクター（VTube Studio）にだけ必要です。VRoid キャラクター（.vrm）はなくても開けます。"],
    "Núcleo do Live2D guardado neste aparelho.": ["Live2D core saved on this device.", "Live2D コアをこの端末に保存しました。"], "Esse arquivo não é o live2dcubismcore.min.js.": ["This file isn't live2dcubismcore.min.js.", "このファイルは live2dcubismcore.min.js ではありません。"],
    "Baixar pela ponte": ["Download through the bridge", "ブリッジでダウンロード"], "Tentar de novo": ["Try again", "もう一度"], "guardado no navegador": ["saved in the browser", "ブラウザに保存"], "guardado pela ponte": ["saved through the bridge", "ブリッジで保存"], "já carregado": ["already loaded", "読み込み済み"],
    "Personagem › Importar ZIP (ou pasta). Funciona com modelos Live2D Cubism 3/4 — os do VTube Studio trazem expressões, movimento parado e ícone. Troque quando quiser em Personagem › Trocar.": ["Character › Import ZIP (or folder). Works with Live2D Cubism 3/4 models — VTube Studio ones include expressions, idle motion and an icon. Switch any time in Character › Switch.", "「キャラクター › ZIP を読み込む」（またはフォルダ）。Live2D Cubism 3/4 モデルに対応しています。VTube Studio のモデルには表情、待機モーション、アイコンが入っています。「キャラクター › 切り替え」でいつでも変更できます。"],
    "Toque, toque duas vezes, segure, faça carinho (vai e volta) ou puxe: cabeça (cafuné), chapéu, orelhas, bochechas, ombros, mãos, barriga e pés (cócegas). Exibir › Mostrar áreas de toque; Personagem › Áreas de toque para ajustar.": ["Tap, double-tap, hold, stroke (back and forth) or pull: head (pat), hat, ears, cheeks, shoulders, hands, belly and feet (tickles). View › Show touch areas; Character › Touch areas to adjust.", "タップ、ダブルタップ、長押し、なでる（往復）、引っぱる: 頭（なでなで）、帽子、耳、ほっぺ、肩、手、おなか、足（くすぐり）。「表示 › タッチエリアを表示」、調整は「キャラクター › タッチエリア」。"],
    "Nas personagens VRoid as áreas de toque seguem o corpo sozinhas (cabeça, mãos, pés...). Agora elas estão aparecendo; desligue em Exibir › Mostrar áreas de toque.": ["On VRoid characters, touch areas follow the body by themselves (head, hands, feet...). They are showing now; turn them off in View › Show touch areas.", "VRoid キャラクターでは、タッチエリアが自動で体に合わせて動きます（頭、手、足など）。今は表示中です。「表示 › タッチエリアを表示」でオフにできます。"],
    "Atalhos de teclado": ["Keyboard shortcuts", "キーボードショートカット"],
    "O WEBC é uma reescrita própria (licença MIT). Usa e se inspira em:": ["WEBC is an original rewrite (MIT license). It uses and is inspired by:", "WEBC は独自に書き直したもの（MIT ライセンス）です。次のものを使用・参考にしています:"],
    "Agora não": ["Not now", "今はしない"], "Aplicar": ["Apply", "適用"], "Ver": ["View", "見る"], "Site": ["Site", "サイト"], "Endereço": ["Address", "アドレス"], "Salvar": ["Save", "保存"], "Cancelar": ["Cancel", "キャンセル"], "Fechar": ["Close", "閉じる"], "Carregando...": ["Loading...", "読み込み中..."],
    "Ctrl+H": ["Ctrl+H", "Ctrl+H"],
  });
  C.PADROES.push(
    [/^Escreva para (.+)\.\.\.$/, "Write to $1...", "$1 にメッセージ..."],
    [/^Voz de (.+)$/, "$1's voice", "$1 のボイス"],
    [/^Roupas de (.+)$/, "$1's outfits", "$1 の衣装"],
    [/^Qualidade das texturas de (.+)$/, "Texture quality of $1", "$1 のテクスチャ品質"],
    [/^Roupa "(.+)" adicionada\.$/, "Outfit \"$1\" added.", "衣装「$1」を追加しました。"],
    [/^Tirar "(.+)" desta personagem\?$/, "Remove \"$1\" from this character?", "「$1」をこのキャラクターから外しますか？"],
    [/^Peças de "(.+)"$/, "Parts of \"$1\"", "「$1」のパーツ"],
    [/^Avatar convertido: (.+)$/, "Avatar converted: $1", "アバターを変換しました: $1"],
    [/^Histórico \((\d+) mensagens\)$/, "History ($1 messages)", "履歴（$1 件）"],
    [/^(\d+) mensagens importadas\.$/, "$1 messages imported.", "$1 件のメッセージを読み込みました。"],
    [/^(\d+) modelos\. Clique no campo Modelo para escolher\.$/, "$1 models. Click the Model field to choose.", "モデル $1 件。「モデル」欄をクリックして選んでください。"],
    [/^A conversa agora usa (.+)\.$/, "The chat now uses $1.", "会話で $1 を使います。"],
    [/^O que ela lembra \((\d+)\)$/, "What she remembers ($1)", "覚えていること（$1）"],
    [/^Textura de (.+)$/, "Texture of $1", "$1 のテクスチャ"],
    [/^Textura para (.+)$/, "Texture for $1", "$1 用のテクスチャ"],
  );
})();

// ── a casca (comum/lnux.js): menus, janelas, arquivos e progresso ───
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    "☰ Menu": ["☰ Menu", "☰ メニュー"], "Menu": ["Menu", "メニュー"], "Paleta de comandos": ["Command palette", "コマンドパレット"], "Paleta de comandos (Ctrl+Shift+P)": ["Command palette (Ctrl+Shift+P)", "コマンドパレット（Ctrl+Shift+P）"],
    "Digite um comando...": ["Type a command...", "コマンドを入力..."], "Nenhum comando com esse nome.": ["No command with that name.", "その名前のコマンドはありません。"], "Comando": ["Command", "コマンド"], "Ir": ["Go", "移動"],
    "Abrir": ["Open", "開く"], "Continuar": ["Continue", "続ける"], "Salvar aqui": ["Save here", "ここに保存"], "Nome do arquivo": ["File name", "ファイル名"], "Nome da pasta": ["Folder name", "フォルダ名"], "Nova pasta": ["New folder", "新しいフォルダ"],
    "Pasta": ["Folder", "フォルダ"], "(pasta vazia)": ["(empty folder)", "（空のフォルダ）"], "Escolha um arquivo (ou dê dois cliques nele).": ["Choose a file (or double-click it).", "ファイルを選んでください（またはダブルクリック）。"],
    "Escolher pelo navegador...": ["Choose in the browser...", "ブラウザで選ぶ..."], "Baixar pelo navegador": ["Download in the browser", "ブラウザでダウンロード"], "Faltou o nome do arquivo.": ["The file name is missing.", "ファイル名がありません。"],
    "Substituir": ["Replace", "置き換える"], "Substituir?": ["Replace?", "置き換えますか？"], "Ocultos": ["Hidden", "隠しファイル"], "Na fila...": ["Queued...", "待機中..."], "Preparando...": ["Preparing...", "準備中..."],
    "A conversão falhou.": ["The conversion failed.", "変換に失敗しました。"], "Conversão cancelada.": ["Conversion canceled.", "変換をキャンセルしました。"], "O navegador recusou guardar (pouco espaço?).": ["The browser refused to save (low on space?).", "ブラウザが保存を拒否しました（空き容量不足？）。"],
    "Aparência": ["Appearance", "外観"], "Aparência: tema e layout": ["Appearance: theme and layout", "外観: テーマとレイアウト"], "Layout": ["Layout", "レイアウト"], "Layout deste app": ["This app's layout", "このアプリのレイアウト"],
    "Tamanho dos controles": ["Control size", "コントロールのサイズ"], "Compacta": ["Compact", "コンパクト"], "Normal": ["Normal", "標準"], "Confortável (toque)": ["Comfortable (touch)", "ゆったり（タッチ）"], "Do sistema": ["System", "システム"],
    "Claro": ["Light", "ライト"], "Escuro": ["Dark", "ダーク"], "Sépia": ["Sepia", "セピア"], "Oceano": ["Ocean", "オーシャン"], "Alto contraste": ["High contrast", "ハイコントラスト"], "Tema (vale para todos os apps)": ["Theme", "テーマ"],
    "Ponte ligada": ["Bridge on", "ブリッジ接続中"], "Sem ponte": ["No bridge", "ブリッジなし"], "Créditos": ["Credits", "クレジット"], "espaço": ["space", "スペース"], "Todos os apps": ["All apps", "すべてのアプリ"],
    "a ponte não está ligada": ["the bridge is not on", "ブリッジが接続されていません"], "sem a ponte local": ["without the local bridge", "ローカルブリッジなし"], "não precisa": ["not needed", "不要"],
    "Atalhos": ["Shortcuts", "ショートカット"], "Sim": ["Yes", "はい"], "Não": ["No", "いいえ"], "OK": ["OK", "OK"], "Erro": ["Error", "エラー"], "Aviso": ["Notice", "お知らせ"],
  });
  C.PADROES.push(
    [/^Salvo em (.+)$/, "Saved to $1", "$1 に保存しました"],
    [/^Sobre o (.+)$/, "About $1", "$1 について"],
  );
})();

// ── o que já vem escrito na página (index.html) e regras gerais ─────
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    "Menus": ["Menus", "メニュー"], "Personagem: toque para interagir": ["Character: tap to interact", "キャラクター: タップで反応"], "Emoção agora": ["Current emotion", "今の感情"],
    "Afeto (sobe com carinho e conversa, desce com provocação)": ["Affection (goes up with kindness and conversation, down with teasing)", "好感度（やさしさと会話で上がり、からかうと下がる）"], "Trocar de roupa": ["Change outfit", "着替える"],
    "Captura de movimento, pacotes de movimento, cenário e esqueleto": ["Motion capture, motion packs, map and skeleton", "モーションキャプチャ、モーションパック、マップ、スケルトン"],
    "A sala em que você está (jogar com outras pessoas)": ["The room you're in (play with other people)", "今いるルーム（ほかの人と遊ぶ）"], "Enquadramento": ["Framing", "フレーミング"], "Expressões": ["Expressions", "表情"],
    "Gestos e expressões que os outros veem": ["Gestures and expressions the others see", "ほかの人に見えるジェスチャーと表情"], "De onde vêm as respostas": ["Where the replies come from", "返答の出どころ"],
    "Falar (microfone)": ["Speak (microphone)", "話す（マイク）"], "Falar pelo microfone": ["Speak through the microphone", "マイクで話す"], "Escreva para ela...": ["Write to her...", "メッセージを入力..."], "Mensagem": ["Message", "メッセージ"],
    "Enviar (Enter)": ["Send (Enter)", "送信（Enter）"], "Enviar": ["Send", "送信"], "A personagem fala as respostas": ["The character speaks the replies", "キャラクターが返答を読み上げる"],
    "Depois que ela fala, o microfone abre sozinho": ["After she speaks, the microphone opens by itself", "話し終わると自動でマイクがオンになる"], "Tokens estimados nesta sessão": ["Estimated tokens this session", "このセッションの推定トークン"],
    "👗 Roupa": ["👗 Outfit", "👗 衣装"], "Corpo": ["Body", "全身"], "Sua companhia": ["Your companion", "あなたのパートナー"], "Falar": ["Speak", "読み上げ"], "Mãos livres": ["Hands-free", "ハンズフリー"],
    "Importe uma personagem: o ZIP (ou a pasta) de um modelo Live2D do VTube Studio (Cubism 3/4, .model3.json) ou uma personagem do VRoid (.vrm).": ["Import a character: the ZIP (or the folder) of a Live2D model from VTube Studio (Cubism 3/4, .model3.json) or a VRoid character (.vrm).", "キャラクターを読み込みましょう: VTube Studio の Live2D モデル（Cubism 3/4、.model3.json）の ZIP（またはフォルダ）、または VRoid のキャラクター（.vrm）。"],
    "Dá para arrastar o ZIP para cá. A personagem fica guardada só neste navegador.": ["You can drag the ZIP here. The character is saved only in this browser.", "ZIP をここにドラッグしても読み込めます。キャラクターはこのブラウザだけに保存されます。"],
  });
  // por último: um emoji na frente de um texto do dicionário ("💃 Animação", "🎮 Entrar numa sala"...)
  C.PADROES.push([/^(\p{Extended_Pictographic}️?) (.+)$/u, "$1 $2", "$1 $2"]);
})();

// ── a tela do jogo (js/jogo.js), o nome na tela de entrar, o início (novidades e widgets) ──
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    // as expressões e o canto
    "Apaixonada": ["In love", "ときめき"], "Piscadinha": ["Wink", "ウインク"], "Pensativa": ["Thinking", "考え中"],
    "Expressões da personagem (1 a 9)": ["Character expressions (1 to 9)", "キャラクターの表情（1〜9）"], "Bate-papo": ["Chat", "チャット"], "Bate-papo e vídeo": ["Chat and video", "チャットと動画"],
    "Fechar o bate-papo": ["Close the chat", "チャットを閉じる"],
    // a janela Opções
    "Opções": ["Options", "オプション"], "Acessibilidade": ["Accessibility", "アクセシビリティ"], "Gráfico": ["Graphics", "グラフィック"], "Controle": ["Controls", "操作"],
    "As expressões: clique nelas embaixo da tela ou aperte de 1 a 9 no teclado. Os outros na sala veem.": ["Expressions: click them at the bottom of the screen or press 1 to 9 on the keyboard. Others in the room see them.", "表情: 画面下のボタンをクリックするか、キーボードの 1〜9 を押します。ルームのみんなに見えます。"],
    "Leitura": ["Reading", "読みやすさ"], "Tamanho da interface": ["Interface size", "表示サイズ"], "Maior": ["Larger", "特大"],
    "Cores fortes: texto claro no preto": ["Strong colors: light text on black", "はっきりした色: 黒地に明るい文字"], "Movimento na tela": ["Motion on screen", "画面の動き"], "Reduzir animações": ["Reduce animations", "アニメーションを減らす"],
    "Sem as transições entre as páginas e sem os efeitos que se mexem": ["No page transitions and no moving effects", "ページの切り替え効果や動く効果をなくします"],
    "Mostrar os números das expressões": ["Show the expression numbers", "表情の番号を表示"],
    "Desempenho": ["Performance", "パフォーマンス"], "Resolução": ["Resolution", "解像度"], "Luz, sombras e luzes do mapa...": ["Light, shadows and map lights...", "ライト、影、マップのライト..."],
    "Teclado": ["Keyboard", "キーボード"], "Andar (ou as setas)": ["Walk (or the arrows)", "歩く（矢印キーでも可）"], "Voar (quem criou a sala)": ["Fly (the room's creator)", "飛ぶ（ルームの作成者）"],
    "Subir e descer, voando": ["Up and down while flying", "飛行中の上昇・下降"], "Abrir o bate-papo": ["Open the chat", "チャットを開く"], "Espaço": ["Space", "スペース"],
    "Câmera e andar": ["Camera and walking", "カメラと移動"], "Sensibilidade da câmera": ["Camera sensitivity", "カメラの感度"], "Inverter a câmera (para cima e para baixo)": ["Invert the camera (up and down)", "カメラの上下を反転"],
    "Abra uma personagem VRoid (.vrm) para mudar a câmera e o andar.": ["Open a VRoid character (.vrm) to change the camera and walking.", "カメラと移動を変更するには VRoid キャラクター（.vrm）を開いてください。"],
    "No celular: o direcional na tela anda; arrastar gira a câmera; a pinça aproxima.": ["On a phone: the on-screen pad walks; dragging turns the camera; pinching zooms.", "スマホ: 画面のパッドで移動、ドラッグでカメラ回転、ピンチでズーム。"],
    // o nome na tela de entrar
    "Todo mundo entra com um nome: é como os outros vão te ver nas salas.": ["Everyone joins with a name: it's how others will see you in the rooms.", "みんな名前を付けて入ります。ルームでほかの人に表示される名前です。"],
    "Trocar o meu nome": ["Change my name", "名前を変更"],
    // o início
    "Chat bot": ["Chat bot", "チャットボット"], "Converse com a personagem": ["Talk to the character", "キャラクターと話す"], "Novidades": ["What's new", "新着情報"], "O que há de novo": ["What's new", "最新のお知らせ"],
    "Widgets": ["Widgets", "ウィジェット"], "Adicione ao seu início": ["Add to your home", "ホームに追加"], "NOVIDADES": ["WHAT'S NEW", "新着情報"], "Chegou na loja": ["New in the store", "ストアの新着"],
    "Salas novas": ["New rooms", "新しいルーム"], "O que mudou no WEBC": ["What changed in WEBC", "WEBC の更新内容"], "Nada na loja ainda.": ["Nothing in the store yet.", "ストアにはまだ何もありません。"],
    "A tela do jogo: as expressões de 1 a 9, o bate-papo no canto e a janela Opções (personagem, sala, ajuda, acessibilidade, gráfico e controle).": ["The game screen: expressions 1 to 9, the chat in the corner and the Options window (character, room, help, accessibility, graphics and controls).", "ゲーム画面: 1〜9 の表情、隅のチャット、オプション画面（キャラクター、ルーム、ヘルプ、アクセシビリティ、グラフィック、操作）。"],
    "No início: o chat bot, as novidades e os widgets.": ["On the home page: the chat bot, what's new and widgets.", "ホームに: チャットボット、新着情報、ウィジェット。"],
    "O nome é pedido na tela de entrar, também para quem joga sem conta.": ["The name is asked on the login screen, also for people playing without an account.", "名前はログイン画面で入力します。アカウントなしで遊ぶ人も同じです。"],
    "A loja com # para achar, curtidas e quantas pessoas baixaram.": ["The store with # to find things, likes and download counts.", "ストアに検索用の #、いいね、ダウンロード数。"],
    "O perfil com capa, salvos e amigos.": ["The profile with a banner, saved items and friends.", "プロフィールにバナー、保存したもの、フレンド。"],
    "Português, English e 日本語, e os temas do VLC-Web.": ["Português, English and 日本語, and the VLC-Web themes.", "Português、English、日本語、そして VLC-Web のテーマ。"],
    "Vídeo numa tela da sala e luz calculada por raios.": ["Video on a screen in the room and ray-traced lighting.", "ルームのスクリーンで動画、レイトレーシング照明。"],
    // os widgets
    "Relógio": ["Clock", "時計"], "A hora e o dia": ["The time and date", "時刻と日付"], "Salas abertas": ["Open rooms", "開いているルーム"], "As salas com mais gente agora": ["The busiest rooms right now", "今いちばん人が多いルーム"],
    "Novos na loja": ["New in the store", "ストアの新着"], "O que acabou de chegar": ["What just arrived", "届いたばかりのもの"], "Os seus amigos": ["Your friends", "あなたのフレンド"],
    "Meus salvos": ["My saved items", "保存したもの"], "O que você salvou na loja": ["What you saved in the store", "ストアで保存したもの"], "Bloco de notas": ["Notepad", "メモ帳"], "Anotações neste navegador": ["Notes in this browser", "このブラウザのメモ"],
    "Escreva aqui...": ["Write here...", "ここに書く..."], "Entre na sua conta para ver os amigos.": ["Log in to see your friends.", "フレンドを見るにはログインしてください。"],
    "Entre na sua conta para salvar itens da loja.": ["Log in to save store items.", "ストアのアイテムを保存するにはログインしてください。"], "Para a esquerda": ["Move left", "左へ"], "Para a direita": ["Move right", "右へ"],
    "Tirar do início": ["Remove from home", "ホームから外す"], "Adicionar widget": ["Add widget", "ウィジェットを追加"], "Adicionar um widget ao seu início": ["Add a widget to your home", "ホームにウィジェットを追加"],
    "Adicionar": ["Add", "追加"], "Pronto": ["Done", "完了"], "Escolha o que fica no seu início. Os widgets ficam guardados neste navegador.": ["Choose what goes on your home page. Widgets are saved in this browser.", "ホームに置くものを選んでください。ウィジェットはこのブラウザに保存されます。"],
  });
})();

// ── o Sketchfab na loja e os mapas com animação ──────────────────────
(function () {
  "use strict";
  const C = window.C, T = C.TEXTOS;
  Object.assign(T, {
    "Sketchfab": ["Sketchfab", "Sketchfab"], "Trazer mapas do Sketchfab": ["Bring maps from Sketchfab", "Sketchfab からマップを取り込む"], "Mapas do Sketchfab": ["Sketchfab maps", "Sketchfab のマップ"],
    "Cole a sua chave da API do Sketchfab": ["Paste your Sketchfab API token", "Sketchfab の API トークンを貼り付け"], "Chave da API do Sketchfab": ["Sketchfab API token", "Sketchfab の API トークン"],
    "Procurar mapas no Sketchfab (ex.: praça, castelo, fnaf)": ["Search Sketchfab for maps (e.g. plaza, castle, fnaf)", "Sketchfab でマップを検索（例: 広場、城、fnaf）"], "Procurar no Sketchfab": ["Search Sketchfab", "Sketchfab で検索"],
    "Mais resultados": ["More results", "もっと見る"], "# para achar na loja (opcional)": ["# to find it in the store (optional)", "ストアで探すための #（任意）"], "# para achar na loja": ["# to find it in the store", "ストアで探すための #"],
    "A chave do Sketchfab está guardada no servidor.": ["The Sketchfab token is saved on the server.", "Sketchfab のトークンはサーバーに保存されています。"], "Trocar a chave": ["Change the token", "トークンを変更"],
    "Guardar a chave": ["Save the token", "トークンを保存"], "Chave do Sketchfab guardada no servidor.": ["Sketchfab token saved on the server.", "Sketchfab のトークンをサーバーに保存しました。"],
    "Para baixar, o Sketchfab pede a chave da sua conta (sketchfab.com › Configurações › Senha e API). Ela fica só no servidor, nunca no navegador.": ["To download, Sketchfab asks for your account's API token (sketchfab.com › Settings › Password & API). It stays only on the server, never in the browser.", "ダウンロードには Sketchfab アカウントの API トークンが必要です（sketchfab.com › 設定 › パスワードと API）。トークンはサーバーだけに保存され、ブラウザには残りません。"],
    "Procurando...": ["Searching...", "検索中..."], "Trazer para a loja": ["Bring to the store", "ストアに取り込む"], "Licença não deixa": ["License doesn't allow", "ライセンス上不可"],
    "A licença deste modelo não deixa redistribuir: ele não pode ir para a loja.": ["This model's license doesn't allow redistribution: it can't go into the store.", "このモデルのライセンスは再配布を認めていないため、ストアに入れられません。"],
    "animado": ["animated", "アニメーション"], "Ver no Sketchfab": ["View on Sketchfab", "Sketchfab で見る"], "Falta a chave do Sketchfab.": ["The Sketchfab token is missing.", "Sketchfab のトークンがありません。"],
    "Trazendo do Sketchfab": ["Bringing from Sketchfab", "Sketchfab から取り込み中"], "Baixando \"{nome}\" e convertendo para .glb...": ["Downloading \"{nome}\" and converting to .glb...", "「{nome}」をダウンロードして .glb に変換中..."],
    "Procurar": ["Search", "検索"], "Só os com animação (moinhos, água, portas...)": ["Only animated ones (windmills, water, doors...)", "アニメーション付きだけ（風車、水、ドアなど）"],
    "Só entram na loja os modelos com licença Creative Commons que deixa redistribuir (CC0, BY, BY-SA, BY-NC, BY-NC-SA), com o crédito de quem fez. Os comprados (licença Standard) não podem ir para a loja.": ["Only models with a Creative Commons license that allows redistribution (CC0, BY, BY-SA, BY-NC, BY-NC-SA) go into the store, credited to their creator. Purchased ones (Standard license) can't go into the store.", "ストアに入れられるのは、再配布できるクリエイティブ・コモンズのライセンス（CC0、BY、BY-SA、BY-NC、BY-NC-SA）のモデルだけで、作者のクレジットが付きます。購入したモデル（Standard ライセンス）は入れられません。"],
    "Original:": ["Original:", "元の作品:"], "Com 1 animação: ela toca no jogo.": ["With 1 animation: it plays in the game.", "アニメーション 1 個: ゲーム内で再生されます。"],
    "Com {n} animações: elas tocam no jogo.": ["With {n} animations: they play in the game.", "アニメーション {n} 個: ゲーム内で再生されます。"], "Com {n} animação(ões): elas tocam no jogo.": ["With {n} animation(s): they play in the game.", "アニメーション {n} 個: ゲーム内で再生されます。"],
    // o que o servidor responde
    "Só o dono do servidor traz mapas do Sketchfab.": ["Only the server owner can bring maps from Sketchfab.", "Sketchfab からマップを取り込めるのはサーバーの管理者だけです。"],
    "Essa chave do Sketchfab não parece certa.": ["That Sketchfab token doesn't look right.", "その Sketchfab のトークンは正しくないようです。"], "Esse não é um modelo do Sketchfab (falta o código dele).": ["That's not a Sketchfab model (its code is missing).", "Sketchfab のモデルではありません（コードがありません）。"],
    "Falta a chave do Sketchfab (em 🔑 Chaves das APIs).": ["The Sketchfab token is missing (in 🔑 API keys).", "Sketchfab のトークンがありません（🔑 API キー）。"], "O Sketchfab não mandou um glTF para este modelo.": ["Sketchfab didn't send a glTF for this model.", "Sketchfab はこのモデルの glTF を送りませんでした。"],
    "O que veio do Sketchfab não é um glTF de verdade.": ["What came from Sketchfab isn't a real glTF.", "Sketchfab から届いたものは正しい glTF ではありません。"], "A chave do Sketchfab não vale (confira em 🔑 Chaves das APIs).": ["The Sketchfab token isn't valid (check 🔑 API keys).", "Sketchfab のトークンが無効です（🔑 API キーを確認）。"],
    "O Sketchfab não deixou baixar este modelo.": ["Sketchfab didn't allow downloading this model.", "Sketchfab はこのモデルのダウンロードを許可しませんでした。"], "Esse modelo não existe no Sketchfab.": ["That model doesn't exist on Sketchfab.", "そのモデルは Sketchfab にありません。"],
    "O Sketchfab pediu para esperar um pouco (pedidos demais).": ["Sketchfab asked to wait a bit (too many requests).", "Sketchfab から少し待つよう求められました（リクエストが多すぎます）。"],
    "O pacote do modelo é grande demais.": ["The model package is too big.", "モデルのパッケージが大きすぎます。"], "O pacote não tem um .gltf.": ["The package has no .gltf.", "パッケージに .gltf がありません。"],
    "O endereço do download não é da internet.": ["The download address isn't an internet address.", "ダウンロード先がインターネットのアドレスではありません。"],
    "Mapas do Sketchfab na loja (com o crédito de quem fez) e mapas com movimento que tocam dentro do jogo.": ["Sketchfab maps in the store (credited to their creators) and animated maps that play inside the game.", "ストアに Sketchfab のマップ（作者のクレジット付き）、そしてゲーム内で動くアニメーション付きマップ。"],
  });
  C.PADROES.push(
    [/^A licença deste modelo \((.+)\) não deixa redistribuir: ele não pode ir para a loja\.$/, "This model's license ($1) doesn't allow redistribution: it can't go into the store.", "このモデルのライセンス（$1）は再配布を認めていないため、ストアに入れられません。"],
    [/^Não consegui falar com o Sketchfab \((.+)\)\. Tem internet\?$/, "Couldn't reach Sketchfab ($1). Is there internet?", "Sketchfab に接続できませんでした（$1）。インターネットにつながっていますか？"],
    [/^O Sketchfab respondeu (\d+)\.$/, "Sketchfab responded $1.", "Sketchfab の応答: $1"],
    [/^O download respondeu (\d+)\.$/, "The download responded $1.", "ダウンロードの応答: $1"],
    [/^O download não terminou \((.+)\)\.$/, "The download didn't finish ($1).", "ダウンロードが終わりませんでした（$1）。"],
    [/^O arquivo passa de (\d+) MB\.$/, "The file is over $1 MB.", "ファイルが $1 MB を超えています。"],
  );
})();

// O e-mail do servidor: o servidor de receber (IMAP/POP) no lugar do de mandar, a senha de app do Gmail e os erros do envio
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Esse é o servidor de receber e-mails ({tipo}), não o de mandar. Para mandar os códigos, use o SMTP: {smtp}.": ["That's the server for receiving email ({tipo}), not for sending. To send the codes, use the SMTP server: {smtp}.", "それはメールを受信するサーバー（{tipo}）で、送信用ではありません。コードを送るには SMTP サーバーを使ってください: {smtp}。"],
    "porta": ["port", "ポート"], "Corrigir": ["Fix it", "修正"], "Servidor SMTP (de mandar)": ["SMTP server (for sending)", "SMTP サーバー（送信用）"],
    "Use uma conta de e-mail sua. Quem manda os códigos é este servidor: não precisa configurar nada no app de e-mail do celular. A senha fica guardada só no servidor e não volta para a tela.": ["Use an email account of your own. This server sends the codes: you don't need to set up anything in your phone's email app. The password is stored only on the server and never comes back to the screen.", "ご自分のメールアカウントを使ってください。コードを送るのはこのサーバーなので、スマホのメールアプリで設定する必要はありません。パスワードはサーバーだけに保存され、画面には戻りません。"],
    "No Gmail: ligue a verificação em duas etapas e crie uma senha de app (16 letras) em": ["On Gmail: turn on 2-Step Verification and create an app password (16 letters) at", "Gmail の場合: 2 段階認証プロセスをオンにして、アプリ パスワード（16 文字）を次の場所で作成します:"],
    ". Use essa senha aqui, não a senha normal da conta. O servidor é smtp.gmail.com, porta 465 (SSL/TLS).": [". Use that password here, not your normal account password. The server is smtp.gmail.com, port 465 (SSL/TLS).", "。ここではそのパスワードを使い、通常のアカウントのパスワードは使わないでください。サーバーは smtp.gmail.com、ポート 465（SSL/TLS）です。"],
    // o que o servidor responde
    "O Gmail recusou o usuário ou a senha. Use uma senha de app (16 letras, criada em myaccount.google.com/apppasswords, com a verificação em duas etapas ligada), não a senha normal da conta; o usuário é o e-mail inteiro.": ["Gmail rejected the username or password. Use an app password (16 letters, created at myaccount.google.com/apppasswords with 2-Step Verification on), not your normal account password; the username is the full email address.", "Gmail がユーザー名またはパスワードを拒否しました。通常のアカウントのパスワードではなく、アプリ パスワード（2 段階認証プロセスをオンにして myaccount.google.com/apppasswords で作成する 16 文字）を使ってください。ユーザー名はメールアドレス全体です。"],
    "O servidor de e-mail pede usuário e senha: preencha os dois.": ["The email server requires a username and password: fill in both.", "メールサーバーはユーザー名とパスワードを必要としています。両方入力してください。"],
    "Esse servidor só aceita a senha numa conexão segura: escolha SSL/TLS (porta 465) ou STARTTLS (porta 587).": ["That server only accepts the password over a secure connection: choose SSL/TLS (port 465) or STARTTLS (port 587).", "このサーバーは安全な接続でのみパスワードを受け付けます。SSL/TLS（ポート 465）か STARTTLS（ポート 587）を選んでください。"],
    "O servidor de e-mail recusou o endereço para onde mandar.": ["The email server rejected the destination address.", "メールサーバーが送信先のアドレスを拒否しました。"],
    "A segurança não combina com a porta: SSL/TLS é a 465 e STARTTLS é a 587.": ["The security doesn't match the port: SSL/TLS is 465 and STARTTLS is 587.", "セキュリティとポートが合っていません。SSL/TLS は 465、STARTTLS は 587 です。"],
  });
  C.PADROES.push(
    [/^Esse é o servidor de receber e-mails \((IMAP|POP)\), não o de mandar\. Para mandar os códigos, use o SMTP: (.+), porta (\d+) \((SSL\/TLS|STARTTLS)\)\.$/, "That's the server for receiving email ($1), not for sending. To send the codes, use the SMTP server: $2, port $3 ($4).", "それはメールを受信するサーバー（$1）で、送信用ではありません。コードを送るには SMTP サーバーを使ってください: $2、ポート $3（$4）。"],
    [/^O servidor de e-mail recusou o usuário ou a senha \((\d+)\)\. Confira os dois \(alguns provedores pedem uma senha de app\)\.$/, "The email server rejected the username or password ($1). Check both (some providers require an app password).", "メールサーバーがユーザー名またはパスワードを拒否しました（$1）。両方を確認してください（アプリ パスワードが必要なプロバイダーもあります）。"],
    [/^Não achei o servidor de e-mail “(.+)”: confira o nome \(ou se o aparelho tem internet\)\.$/, "Couldn't find the email server “$1”: check the name (or whether the device has internet).", "メールサーバー「$1」が見つかりません。名前を確認してください（またはインターネットにつながっているか）。"],
    [/^O servidor de e-mail \((.+), porta (\d+)\) não respondeu\. A rede pode estar bloqueando essa porta: tente a outra \(465 com SSL\/TLS ou 587 com STARTTLS\)\.$/, "The email server ($1, port $2) didn't respond. The network may be blocking that port: try the other one (465 with SSL/TLS or 587 with STARTTLS).", "メールサーバー（$1、ポート $2）が応答しません。ネットワークがそのポートをブロックしている可能性があります。もう一方を試してください（SSL/TLS なら 465、STARTTLS なら 587）。"],
    [/^O servidor de e-mail \((.+)\) recusou a conexão na porta (\d+): confira a porta\.$/, "The email server ($1) refused the connection on port $2: check the port.", "メールサーバー（$1）がポート $2 での接続を拒否しました。ポートを確認してください。"],
  );
})();

// Arrumar a foto e o banner do perfil (zoom e posição) e os mapas com material specular/glossiness
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Não consegui abrir essa imagem (use PNG, JPEG, WebP ou GIF).": ["Couldn't open that image (use PNG, JPEG, WebP or GIF).", "その画像を開けませんでした（PNG、JPEG、WebP、GIF を使ってください）。"],
    "Arraste para posicionar a imagem": ["Drag to position the image", "ドラッグして画像の位置を決めます"],
    "Reduzir": ["Zoom out", "縮小"], "Ampliar": ["Zoom in", "拡大"], "Imagem inteira": ["Whole image", "画像全体"], "Preencher": ["Fill", "全体に合わせる"],
    "Arraste para posicionar. Use o controle, a rodinha do mouse ou dois dedos para ampliar e reduzir. Fica com {l} × {a} pixels.": ["Drag to position. Use the slider, the mouse wheel or two fingers to zoom in and out. It will be {l} × {a} pixels.", "ドラッグして位置を決めます。スライダー、マウスホイール、または 2 本指で拡大・縮小できます。サイズは {l} × {a} ピクセルになります。"],
    "Ajustar a imagem": ["Adjust the image", "画像を調整"], "Ajustar a foto": ["Adjust the photo", "写真を調整"], "Ajustar o banner": ["Adjust the banner", "バナーを調整"],
    "Foto e banner do perfil do seu jeito (arrastar, ampliar e reduzir; o banner em 750 × 325), e o perfil de cada um no tema que a pessoa usa.": ["Profile photo and banner your way (drag, zoom in and out; the banner at 750 × 325), and each profile in the theme that person uses.", "プロフィールの写真とバナーを自由に調整（ドラッグ、拡大・縮小。バナーは 750 × 325）。各プロフィールはその人が使っているテーマで表示。"],
    "Mapas com o material antigo do Sketchfab (specular/glossiness) abrem com as texturas.": ["Maps with the old Sketchfab material (specular/glossiness) open with their textures.", "Sketchfab の古いマテリアル（スペキュラー／グロシネス）のマップがテクスチャ付きで開きます。"],
    "Usar": ["Use", "使う"], "Banner do perfil": ["Profile banner", "プロフィールのバナー"], "Trocar o banner": ["Change the banner", "バナーを変更"], "Pôr um banner": ["Add a banner", "バナーを追加"],
    "Os materiais specular/glossiness (exportações antigas do Sketchfab) ganharam a versão padrão: as texturas aparecem em qualquer programa.": ["The specular/glossiness materials (older Sketchfab exports) got the standard version: the textures show up in any program.", "スペキュラー／グロシネスのマテリアル（Sketchfab の古いエクスポート）に標準版を追加しました。どのソフトでもテクスチャが表示されます。"],
  });
})();

// O Sketchfab para todos (a chave fica com o dono), nomes únicos, títulos das contas e a IK das pernas
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "O dono do servidor ainda não guardou a chave do Sketchfab.": ["The server owner hasn't saved the Sketchfab token yet.", "サーバーの管理者がまだ Sketchfab のトークンを保存していません。"],
    "trazido por {nome}": ["brought by {nome}", "{nome} が取り込み"],
    "Só o dono do servidor guarda ou troca a chave do Sketchfab.": ["Only the server owner saves or changes the Sketchfab token.", "Sketchfab のトークンを保存・変更できるのはサーバーの管理者だけです。"],
    // títulos
    "Títulos": ["Titles", "称号"], "Dar títulos...": ["Give titles...", "称号を付ける..."], "Escolher": ["Choose", "選ぶ"], "Pôr": ["Add", "追加"],
    "Outro título": ["Another title", "ほかの称号"], "Cor do título": ["Title color", "称号の色"], "Até 4 títulos por pessoa.": ["Up to 4 titles per person.", "称号は 1 人 4 つまでです。"],
    "Tirar {nome}": ["Remove {nome}", "{nome} を外す"], "Sem títulos.": ["No titles.", "称号なし。"], "Títulos salvos.": ["Titles saved.", "称号を保存しました。"],
    "Admin": ["Admin", "管理者"], "Moderador": ["Moderator", "モデレーター"], "Criador": ["Creator", "クリエイター"], "VIP": ["VIP", "VIP"], "Apoiador": ["Supporter", "サポーター"],
    "Dev": ["Dev", "開発者"], "Artista": ["Artist", "アーティスト"], "Ajudante": ["Helper", "ヘルパー"], "Veterano": ["Veteran", "ベテラン"],
    "Cargo": ["Role", "役割"], "Nenhum": ["None", "なし"], "Administrador (também dá títulos)": ["Administrator (also gives titles)", "管理者（称号も付けられる）"], "Dono do servidor": ["Server owner", "サーバーの所有者"],
    "dono": ["owner", "所有者"], "administrador": ["administrator", "管理者"],
    "Quem é administrador também dá títulos, pelo perfil das pessoas (até pelo celular).": ["Administrators also give titles, from people's profiles (even on a phone).", "管理者も、相手のプロフィールから称号を付けられます（スマホからでも）。"],
    "Só o dono do servidor e os administradores dão títulos.": ["Only the server owner and administrators give titles.", "称号を付けられるのはサーバーの所有者と管理者だけです。"],
    "Um administrador não muda os títulos do dono.": ["An administrator can't change the owner's titles.", "管理者は所有者の称号を変更できません。"],
    "Cargo: dono, admin ou nenhum.": ["Role: owner, admin or none.", "役割: 所有者、管理者、またはなし。"],
    "Só o dono dá ou tira o cargo de administrador.": ["Only the owner gives or removes the administrator role.", "管理者の役割を付け外しできるのは所有者だけです。"],
    "O cargo de dono só muda no aparelho do servidor.": ["The owner role can only be changed on the server device.", "所有者の役割はサーバーの端末でのみ変更できます。"],
    // nomes únicos
    "Esse nome já é de outra conta. Escolha outro.": ["That name already belongs to another account. Choose another one.", "その名前はすでに別のアカウントが使っています。別の名前を選んでください。"],
    "Esse nome é de uma conta deste servidor. Entre na conta ou escolha outro nome.": ["That name belongs to an account on this server. Sign in to it or choose another name.", "その名前はこのサーバーのアカウントのものです。そのアカウントでログインするか、別の名前を選んでください。"],
    "Enquanto você confirmava, outra pessoa ficou com esse nome. Crie a conta de novo com outro nome.": ["While you were confirming, someone else took that name. Create the account again with another name.", "確認している間に、別の人がその名前を使いました。別の名前でアカウントを作り直してください。"],
    // IK
    "Pés no chão (IK): as pernas se ajustam a degraus e rampas": ["Feet on the ground (IK): legs adapt to steps and slopes", "足を地面に（IK）：段差や坂に脚が合わせます"],
  });
})();

// O Sketchfab (carregar e baixar sem pôr na loja) e as Opções do jogo em grupos (bate-papo, conta, aparência, som, câmera, teclado)
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Carregar": ["Load", "読み込む"], "Baixar": ["Download", "ダウンロード"],
    "Abrir este mapa no jogo agora (sem pôr na loja)": ["Open this map in the game now (without adding it to the store)", "このマップを今すぐゲームで開く（ストアには入れない）"],
    "Baixar o .glb para o aparelho": ["Download the .glb to this device", ".glb をこの端末にダウンロード"],
    "Só o dono do servidor baixa este (a licença não deixa passar para os outros).": ["Only the server owner can download this one (the license doesn't allow passing it on).", "これはサーバーの所有者だけがダウンロードできます（ライセンス上、他の人に渡せません）。"],
    "Carregando do Sketchfab": ["Loading from Sketchfab", "Sketchfab から読み込み中"], "Baixando do Sketchfab": ["Downloading from Sketchfab", "Sketchfab からダウンロード中"],
    "Baixando \"{nome}\"...": ["Downloading \"{nome}\"...", "「{nome}」をダウンロード中..."], "\"{nome}\" baixado.": ["\"{nome}\" downloaded.", "「{nome}」をダウンロードしました。"],
    // as Opções
    "Jogo": ["Game", "ゲーム"], "Ajustes": ["Settings", "設定"], "Som": ["Sound", "サウンド"], "Categorias": ["Categories", "カテゴリー"], "fecha": ["closes", "で閉じる"],
    "Você está na conta de {nome}.": ["You're signed in as {nome}.", "{nome} のアカウントでログインしています。"],
    "Você joga sem conta, como {nome}.": ["You're playing without an account, as {nome}.", "アカウントなしで {nome} としてプレイしています。"],
    "Trocar o meu nome...": ["Change my name...", "名前を変更..."], "Editar o perfil (foto, banner, bio)...": ["Edit profile (photo, banner, bio)...", "プロフィールを編集（写真、バナー、自己紹介）..."],
    "Mensagens": ["Messages", "メッセージ"], "Balões com as mensagens em cima das personagens": ["Message bubbles above the characters", "キャラクターの上にメッセージの吹き出し"],
    "Avisar as mensagens novas (o número no botão)": ["Show new messages (the number on the button)", "新しいメッセージを知らせる（ボタンの数字）"],
    "Tamanho do texto do bate-papo": ["Chat text size", "チャットの文字サイズ"],
    "Enter abre o bate-papo; Esc fecha. Quem criou a sala pode desligar o bate-papo em Sala › Opções da sala.": ["Enter opens the chat; Esc closes it. The room's creator can turn the chat off in Room › Room options.", "Enter でチャットを開き、Esc で閉じます。ルームの作成者は「ルーム › ルームのオプション」でチャットをオフにできます。"],
    "Com conta, o tema vai para o seu perfil: quem abre o seu perfil o vê nele.": ["With an account, the theme goes to your profile: whoever opens your profile sees it in that theme.", "アカウントがあれば、テーマはプロフィールに反映され、プロフィールを開いた人にもそのテーマで表示されます。"],
    "Ainda não há som para ajustar aqui.": ["There's no sound to adjust here yet.", "ここで調整できるサウンドはまだありません。"],
    "Vídeos na sala": ["Videos in the room", "ルームの動画"], "Volume dos vídeos": ["Video volume", "動画の音量"], "Silenciar o meu vídeo": ["Mute my video", "自分の動画をミュート"],
    "Ouvir os vídeos dos outros": ["Hear other people's videos", "他の人の動画の音を聞く"],
    "O som das telas dos outros diminui com a distância: chegue perto para ouvir melhor.": ["Other people's screens get quieter with distance: come closer to hear better.", "他の人の画面の音は距離で小さくなります。近づくとよく聞こえます。"],
    "Distância da câmera": ["Camera distance", "カメラの距離"],
    "Arrastar gira a câmera; a rodinha do mouse (ou a pinça, no celular) aproxima e afasta. A câmera não atravessa as paredes.": ["Dragging turns the camera; the mouse wheel (or pinching, on a phone) zooms in and out. The camera doesn't go through walls.", "ドラッグでカメラを回し、マウスホイール（スマホではピンチ）で寄ったり離れたりします。カメラは壁を通り抜けません。"],
    "Andar": ["Walking", "歩く"], "No celular": ["On a phone", "スマホでは"], "Janelas": ["Windows", "ウィンドウ"], "Abrir e fechar as Opções": ["Open and close Options", "オプションを開く・閉じる"],
  });
  C.PADROES.push(
    [/^A licença deste modelo \((.+)\) não deixa redistribuir: só o dono do servidor pode baixar, para usar ele mesmo\.$/, "This model's license ($1) doesn't allow redistribution: only the server owner can download it, for their own use.", "このモデルのライセンス（$1）は再配布を認めていないため、サーバーの所有者だけが自分で使うためにダウンロードできます。"],
  );
})();

// Os arquivos de um modelo do Sketchfab (os formatos e as texturas em 1K, 2K, 4K...)
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Arquivos e formatos...": ["Files and formats...", "ファイルと形式..."], "original": ["original", "オリジナル"], "texturas": ["textures", "テクスチャ"],
    "Procurando os arquivos...": ["Looking for the files...", "ファイルを探しています..."], "Arquivos de “{nome}”": ["Files of “{nome}”", "「{nome}」のファイル"],
    "Texturas menores (1K) carregam mais rápido, principalmente no celular; as maiores (4K) ficam mais bonitas. Carregar abre no jogo; Baixar guarda o arquivo como veio.": ["Smaller textures (1K) load faster, especially on phones; bigger ones (4K) look better. Load opens it in the game; Download saves the file as it came.", "小さいテクスチャ（1K）は特にスマホで速く読み込め、大きいもの（4K）はきれいです。「読み込む」でゲームで開き、「ダウンロード」でファイルをそのまま保存します。"],
    "Este formato não abre direto no jogo: baixe e abra em Movimento › Cenário (o WEBC converte).": ["This format doesn't open directly in the game: download it and open it in Movement › Scene (WEBC converts it).", "この形式はゲームで直接開けません。ダウンロードして「動き › シーン」で開いてください（WEBC が変換します）。"],
    "Baixar o arquivo para o aparelho, como veio": ["Download the file to this device, as it came", "ファイルをそのままこの端末にダウンロード"],
    "Pôr esta versão na loja": ["Put this version in the store", "このバージョンをストアに入れる"], "Pôr na loja": ["Add to store", "ストアに入れる"],
    "Tamanho máximo das texturas": ["Maximum texture size", "テクスチャの最大サイズ"],
    "A licença deste modelo ({licenca}) não deixa passar para os outros: só o dono do servidor baixa, para usar ele mesmo.": ["This model's license ({licenca}) doesn't allow passing it on: only the server owner downloads it, for their own use.", "このモデルのライセンス（{licenca}）は他の人に渡すことを認めていないため、サーバーの所有者だけが自分で使うためにダウンロードできます。"],
    "O Sketchfab não mandou nenhum arquivo para este modelo.": ["Sketchfab didn't send any file for this model.", "Sketchfab はこのモデルのファイルを送りませんでした。"],
    "Baixando \"{nome}\" ({versao})...": ["Downloading \"{nome}\" ({versao})...", "「{nome}」（{versao}）をダウンロード中..."],
    "Esse arquivo não abre no jogo (só GLB e glTF) ou não está mais na lista do Sketchfab.": ["That file doesn't open in the game (only GLB and glTF) or is no longer in Sketchfab's list.", "そのファイルはゲームで開けません（GLB と glTF のみ）。または Sketchfab の一覧にもうありません。"],
    "Esse arquivo não está mais na lista do Sketchfab: abra a lista de novo.": ["That file is no longer in Sketchfab's list: open the list again.", "そのファイルは Sketchfab の一覧にもうありません。一覧を開き直してください。"],
    "O Sketchfab mandou um endereço de download estranho.": ["Sketchfab sent a strange download address.", "Sketchfab から不審なダウンロード先が送られてきました。"],
    "O Sketchfab não mandou o link do download.": ["Sketchfab didn't send the download link.", "Sketchfab はダウンロードリンクを送りませんでした。"],
    "Original do autor (ZIP)": ["Author's original (ZIP)", "作者のオリジナル（ZIP）"], "texturas originais": ["original textures", "オリジナルのテクスチャ"],
  });
})();

// Só quem tem conta publica na loja (e traz do Sketchfab)
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Só quem tem conta publica na loja. Entre na sua conta (ou crie uma) para publicar.": ["Only people with an account can publish to the store. Sign in (or create an account) to publish.", "ストアに公開できるのはアカウントを持っている人だけです。公開するにはログイン（またはアカウントを作成）してください。"],
    "Entre na sua conta para trazer para a loja.": ["Sign in to bring it to the store.", "ストアに入れるにはログインしてください。"],
    "Quem não tem conta só vê, baixa e usa.": ["People without an account can only view, download and use.", "アカウントがない人は見る・ダウンロード・使うことだけができます。"],
    "Para as pessoas criarem conta, configure o e-mail do servidor (Conta › Contas e e-mail do servidor).": ["For people to create accounts, set up the server's e-mail (Account › Server accounts and e-mail).", "みんながアカウントを作れるように、サーバーのメールを設定してください（アカウント › サーバーのアカウントとメール）。"],
  });
})();

// Pesquisar por alguém, as bolinhas em cima das personagens e o chat privado
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Pesquisar por alguém": ["Search for someone", "誰かを検索"], "pesquisa por alguém": ["search for someone", "誰かを検索"],
    "Digite o nome de alguém.": ["Type someone's name.", "名前を入力してください。"], "Ninguém com esse nome.": ["No one with that name.", "その名前の人はいません。"],
    "Tem mais gente: digite mais letras do nome.": ["There are more people: type more of the name.", "ほかにもいます。名前をもっと入力してください。"],
    "Adicionar amigo": ["Add friend", "フレンドに追加"], "Já são amigos": ["Already friends", "フレンドです"], "Pedido enviado": ["Request sent", "申請済み"],
    "Aceitar amizade": ["Accept friendship", "フレンド申請を承認"], "É você": ["That's you", "あなたです"], "Ver perfil": ["View profile", "プロフィールを見る"],
    "Chat privado": ["Private chat", "プライベートチャット"], "Abrir o chat privado": ["Open the private chat", "プライベートチャットを開く"],
    "Chat privado pedido": ["Private chat requested", "プライベートチャットを申請済み"], "Aceitar o chat privado": ["Accept the private chat", "プライベートチャットを承認"],
    "Opções para {nome}": ["Options for {nome}", "{nome} へのオプション"], "{nome} está jogando sem conta.": ["{nome} is playing without an account.", "{nome} はアカウントなしで遊んでいます。"],
    "Entre na sua conta para adicionar amigos.": ["Sign in to add friends.", "フレンドを追加するにはログインしてください。"], "Vocês já são amigos.": ["You're already friends.", "すでにフレンドです。"],
    "O pedido já foi enviado. Espere {nome} aceitar.": ["The request was already sent. Wait for {nome} to accept.", "申請は送信済みです。{nome} の承認を待ってください。"],
    "Agora você e {nome} são amigos.": ["You and {nome} are now friends.", "{nome} とフレンドになりました。"],
    "Pedido de amizade enviado para {nome}.": ["Friend request sent to {nome}.", "{nome} にフレンド申請を送りました。"],
    "Pedido de chat privado enviado para {nome}.": ["Private chat request sent to {nome}.", "{nome} にプライベートチャットを申請しました。"],
    "Pedido de chat privado": ["Private chat request", "プライベートチャットの申請"], "quer conversar no privado.": ["wants to chat privately.", "がプライベートで話したがっています。"],
    "Alguém": ["Someone", "誰か"],
    "Chat privado com {nome}": ["Private chat with {nome}", "{nome} とのプライベートチャット"],
    "Chat privado com {nome}: só você e {nome} veem estas mensagens.": ["Private chat with {nome}: only you and {nome} see these messages.", "{nome} とのプライベートチャット: このメッセージはあなたと {nome} だけが見られます。"],
    "Mensagens do chat privado": ["Private chat messages", "プライベートチャットのメッセージ"], "Escreva no privado...": ["Write privately...", "プライベートで書く..."],
    "Mensagem para {nome}": ["Message to {nome}", "{nome} へのメッセージ"], "Minimizar": ["Minimize", "最小化"],
    "Fechar o chat privado": ["Close the private chat", "プライベートチャットを閉じる"], "Esperando {nome} aceitar...": ["Waiting for {nome} to accept...", "{nome} の承認を待っています..."],
    "{nome} fechou o chat privado.": ["{nome} closed the private chat.", "{nome} がプライベートチャットを閉じました。"],
    "{nome} não aceitou o chat privado.": ["{nome} didn't accept the private chat.", "{nome} はプライベートチャットを承認しませんでした。"],
    "{nome} saiu da sala.": ["{nome} left the room.", "{nome} がルームを出ました。"],
    "Pesquisar por alguém e as bolinhas em cima das personagens: adicionar amigo, ver perfil e chat privado.": ["Search for someone, and bubbles over characters: add friend, view profile and private chat.", "誰かを検索、キャラクターの上のバブル: フレンド追加、プロフィール、プライベートチャット。"],
  });
})();

// O layout novo da Loja e da Sala (as bolinhas pretas no alto)
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Pesquisar": ["Search", "検索"], "pesquisar": ["search", "検索"], "Filtro": ["Filter", "フィルター"], "Criar sala": ["Create room", "ルームを作成"],
    "Opções da loja": ["Store options", "ストアのオプション"], "Opções das salas": ["Room options", "ルームのオプション"],
    "{nome}: cheia": ["{nome}: full", "{nome}: 満員"], "Entrar na sala {nome}": ["Join the room {nome}", "ルーム {nome} に入る"],
    "O layout novo da loja e da sala: os cartões altos com o nome embaixo e as bolinhas no alto (pesquisar, filtro e mais).": ["The new store and room layout: tall cards with the name at the bottom and the bubbles at the top (search, filter and more).", "ストアとルームの新しいレイアウト: 名前が下にある縦長のカードと、上のバブル（検索、フィルターなど）。"],
  });
})();

// Câmeras (terceira pessoa, ombro, primeira pessoa), boneco de pano e colisão entre as pessoas
(function () {
  "use strict";
  const C = window.C;
  const novos = {
    "Tipo de câmera": ["Camera type", "カメラの種類"], "Câmera": ["Camera", "カメラ"], "Terceira pessoa": ["Third person", "三人称"], "No ombro": ["Over the shoulder", "肩越し"],
    "Primeira pessoa": ["First person", "一人称"], "F troca a câmera; Q põe a câmera no ombro e troca o lado.": ["F switches the camera; Q puts it over the shoulder and switches sides.", "F でカメラを切り替え、Q で肩越しにして左右を入れ替えます。"],
    "Câmera para o lado": ["Camera to the side", "カメラを横に"], "no meio": ["centered", "中央"], "direita": ["right", "右"], "esquerda": ["left", "左"],
    "Altura da câmera": ["Camera height", "カメラの高さ"], "Lado": ["Side", "側"], "Ombro esquerdo": ["Left shoulder", "左肩"], "Ombro direito": ["Right shoulder", "右肩"],
    "Afastar para o lado": ["Move to the side", "横にずらす"], "Campo de visão": ["Field of view", "視野角"],
    "Olhe para baixo para ver o corpo. A cabeça acompanha o olhar, e a câmera segue a cabeça nos movimentos grandes (um mortal, uma dança).": ["Look down to see your body. The head follows your gaze, and the camera follows the head during big moves (a flip, a dance).", "下を見ると体が見えます。頭は視線に合わせて動き、大きな動き（宙返りやダンス）ではカメラが頭についていきます。"],
    "Boneco de pano": ["Ragdoll", "ラグドール"], "Levantar (R)": ["Get up (R)", "起き上がる（R）"], "Cair agora (R)": ["Fall now (R)", "今すぐ倒れる（R）"],
    "Cair como boneco de pano ao despencar de muito alto": ["Fall like a ragdoll when dropping from very high", "とても高い所から落ちたらラグドールで倒れる"],
    "Caído, aperte R de novo ou ande para levantar.": ["When down, press R again or walk to get up.", "倒れたら、もう一度 R を押すか歩くと起き上がります。"],
    "Cair como boneco de pano (e levantar)": ["Fall like a ragdoll (and get up)", "ラグドールで倒れる（起き上がる）"],
    "Trocar a câmera (terceira pessoa, ombro, primeira pessoa)": ["Switch the camera (third person, shoulder, first person)", "カメラを切り替え（三人称・肩越し・一人称）"],
    "Câmera no ombro (de novo: troca o lado)": ["Over-the-shoulder camera (again: switch sides)", "肩越しカメラ（もう一度で左右を入れ替え）"],
    "Câmeras em primeira e terceira pessoa (e no ombro), boneco de pano (R) e ninguém atravessa ninguém na sala.": ["First- and third-person cameras (and over the shoulder), ragdoll (R) and nobody walks through anybody in the room.", "一人称・三人称（肩越しも）のカメラ、ラグドール（R）、ルームで人をすり抜けないように。"],
  };
  for (const [k, v] of Object.entries(novos)) if (!C.TEXTOS[k]) C.TEXTOS[k] = v;
})();

// Estúdio de itens, mochila e itens na sala
(function () {
  "use strict";
  const C = window.C;
  const novos = {
    "Nome do item": ["Item name", "アイテム名"], "A cena do item: arraste para girar a câmera ou mover a parte escolhida": ["The item scene: drag to orbit the camera or move the selected part", "アイテムのシーン: ドラッグでカメラを回すか、選んだパーツを動かします"],
    "As partes do item": ["The item's parts", "アイテムのパーツ"], "Ferramentas": ["Tools", "ツール"], "Meus itens": ["My items", "マイアイテム"], "Salvar o ajuste": ["Save the adjustment", "調整を保存"],
    "Exportar .glb": ["Export .glb", ".glb を書き出す"], "Estúdio de itens": ["Item studio", "アイテムスタジオ"], "AJUSTAR": ["ADJUST", "調整"], "CRIAR": ["CREATE", "作成"], "Criar": ["Create", "作成"],
    "Opções do estúdio": ["Studio options", "スタジオのオプション"],
    "Ajuste onde o item fica no seu corpo: arraste o item na mão de boneco (ou use os números à direita). Fica guardado só para você, e os outros na sala veem o item no lugar que você deixou.": ["Adjust where the item sits on your body: drag it on the puppet hand (or use the numbers on the right). It's saved just for you, and others in the room see the item where you put it.", "アイテムを体のどこに付けるか調整します。人形の手の上でドラッグ（または右の数値）。あなた専用に保存され、ルームの人にもその位置で見えます。"],
    "Partes": ["Parts", "パーツ"], "Encaixe: {lugar}": ["Attachment: {lugar}", "装着: {lugar}"], "Esconder": ["Hide", "隠す"], "Mostrar": ["Show", "表示"], "Subir": ["Move up", "上へ"], "Descer": ["Move down", "下へ"], "Corpo": ["Body", "体"],
    "Nenhuma parte ainda: adicione uma forma, um modelo 3D, uma luz, partículas ou um lançador.": ["No parts yet: add a shape, a 3D model, a light, particles or a launcher.", "まだパーツがありません。形、3D モデル、ライト、パーティクル、ランチャーを追加してください。"],
    "Adicionar": ["Add", "追加"], "Modelo 3D...": ["3D model...", "3D モデル..."], "＋ Luz": ["＋ Light", "＋ ライト"], "＋ Partículas": ["＋ Particles", "＋ パーティクル"], "＋ Lançador": ["＋ Launcher", "＋ ランチャー"],
    "Modelo 3D para o item (.glb, .gltf, .fbx, .obj ou ZIP)": ["3D model for the item (.glb, .gltf, .fbx, .obj or ZIP)", "アイテムの 3D モデル（.glb、.gltf、.fbx、.obj、ZIP）"], "Não achei um modelo 3D nesses arquivos.": ["I couldn't find a 3D model in those files.", "それらのファイルに 3D モデルが見つかりません。"],
    "Posição, giro e tamanho": ["Position, rotation and size", "位置・回転・サイズ"], "Posição (m)": ["Position (m)", "位置（m）"], "Giro (°)": ["Rotation (°)", "回転（°）"], "Tamanho": ["Size", "サイズ"],
    "Duplicar": ["Duplicate", "複製"], "Espelhar X": ["Mirror X", "X 反転"], "Espelhar Y": ["Mirror Y", "Y 反転"], "Espelhar Z": ["Mirror Z", "Z 反転"], "Centralizar": ["Center", "中央へ"], "Pôr no chão": ["Put on the floor", "床に置く"], "Zerar": ["Reset", "リセット"],
    "Nome da parte": ["Part name", "パーツ名"], "Forma e material": ["Shape and material", "形と素材"], "Forma": ["Shape", "形"], "Metal": ["Metal", "金属感"], "Rugosidade": ["Roughness", "粗さ"], "Brilho (luz própria)": ["Glow (own light)", "発光"],
    "Cor do brilho": ["Glow color", "発光の色"], "Opacidade": ["Opacity", "不透明度"], "Aramado": ["Wireframe", "ワイヤーフレーム"], "Faces chapadas": ["Flat faces", "フラットシェーディング"], "Textura (imagem)...": ["Texture (image)...", "テクスチャ（画像）..."],
    "Modelo": ["Model", "モデル"], "Tocar as animações do arquivo ao usar": ["Play the file's animations when used", "使用時にファイルのアニメーションを再生"], "{n} animação(ões) no arquivo.": ["{n} animation(s) in the file.", "ファイル内のアニメーション: {n}"], "O arquivo não tem animações.": ["The file has no animations.", "ファイルにアニメーションはありません。"],
    "Luz": ["Light", "ライト"], "Tipo": ["Type", "種類"], "Força": ["Strength", "強さ"], "Alcance (m)": ["Range (m)", "範囲（m）"], "Abertura do cone (°)": ["Cone angle (°)", "円錐の角度（°）"], "Suavidade da borda": ["Edge softness", "縁のやわらかさ"],
    "Piscar (como uma tocha)": ["Flicker (like a torch)", "ちらつき（たいまつ風）"], "Faz sombra": ["Casts shadows", "影を落とす"], "Cone visível no ar": ["Visible cone in the air", "空中に見える光の円錐"], "Liga e desliga ao usar (E)": ["Turns on and off when used (E)", "使用（E）でオン・オフ"], "Começa ligada": ["Starts on", "最初はオン"],
    "Lanterna (um cone)": ["Flashlight (a cone)", "懐中電灯（円錐）"], "Lâmpada (para todos os lados)": ["Lamp (all directions)", "ランプ（全方向）"],
    "Partículas": ["Particles", "パーティクル"], "Modelo pronto": ["Preset", "プリセット"], "Quando": ["When", "いつ"], "Sempre": ["Always", "常に"], "Enquanto usa (segurando E)": ["While using (holding E)", "使用中（E を押している間）"], "Uma rajada ao usar": ["A burst when used", "使用時に一斉に"],
    "Por segundo": ["Per second", "毎秒"], "Rajada ao usar": ["Burst when used", "使用時の量"], "Vida (s)": ["Lifetime (s)", "寿命（秒）"], "Abertura (°)": ["Spread (°)", "広がり（°）"], "Gravidade": ["Gravity", "重力"], "Arrasto do ar": ["Air drag", "空気抵抗"],
    "Tamanho no começo": ["Start size", "最初の大きさ"], "Tamanho no fim": ["End size", "最後の大きさ"], "Cor no começo": ["Start color", "最初の色"], "Cor no fim": ["End color", "最後の色"], "Desenho": ["Sprite", "形"], "De onde saem": ["Emit from", "出る場所"],
    "Círculo": ["Circle", "円"], "Faísca": ["Spark", "火花"], "Fumaça": ["Smoke", "煙"], "Estrela": ["Star", "星"], "Quadrado": ["Square", "四角"], "Bolha": ["Bubble", "泡"], "Um ponto": ["A point", "点"], "Uma esfera": ["A sphere", "球"], "Uma caixa": ["A box", "箱"],
    "Brilho somado (luz)": ["Additive glow (light)", "加算発光"], "Ficam no mundo (não seguem o item)": ["Stay in the world (don't follow the item)", "ワールドに残る（アイテムに追従しない）"],
    "Lançador de projéteis": ["Projectile launcher", "発射装置"], "Velocidade (m/s)": ["Speed (m/s)", "速度（m/s）"], "Alcance (s de voo)": ["Range (seconds of flight)", "射程（飛行秒数）"], "Intervalo entre tiros (ms)": ["Time between shots (ms)", "発射間隔（ms）"],
    "Projéteis por tiro": ["Projectiles per shot", "1 回の弾数"], "Dispersão (°)": ["Spread (°)", "ばらつき（°）"], "Quiques": ["Bounces", "跳ね返り"], "Recuo": ["Recoil", "反動"], "Rastro": ["Trail", "軌跡"], "Brilhante": ["Glowing", "光る"],
    "Faíscas no impacto": ["Sparks on impact", "着弾時の火花"], "Clarão no cano": ["Muzzle flash", "マズルフラッシュ"], "O tiro sai na direção da seta (+Z). No jogo, vai para onde a câmera aponta.": ["Shots go in the arrow's direction (+Z). In the game, they go where the camera points.", "矢印の方向（+Z）に発射します。ゲームではカメラの向きに飛びます。"],
    "O item": ["The item", "アイテム"], "Encaixe no corpo": ["Attachment on the body", "体への装着"], "Onde fica": ["Where it goes", "付ける場所"], "Ver na mão de boneco": ["See on the puppet hand", "人形の手で見る"], "Ver no boneco inteiro": ["See on the whole puppet", "人形全体で見る"],
    "Encaixe padrão": ["Default attachment", "標準の装着"], "Voltar ao do criador": ["Back to the creator's", "作者の設定に戻す"],
    "Escolha \"Encaixe\" na lista (ou clique aqui) e arraste o item na cena: ele se move em relação ao osso. A parte azul na mão de boneco é onde fica o cabo.": ["Choose \"Attachment\" in the list (or click here) and drag the item in the scene: it moves relative to the bone. The blue part on the puppet hand is where the handle goes.", "リストで「装着」を選び（またはここをクリック）、シーンでアイテムをドラッグすると骨に対して動きます。人形の手の青い部分が持ち手の位置です。"],
    "Dica: monte o item com a frente para a seta verde (+Z). Lanternas e lançadores apontam para a frente.": ["Tip: build the item facing the green arrow (+Z). Flashlights and launchers point forward.", "ヒント: アイテムは緑の矢印（+Z）を前にして作りましょう。懐中電灯やランチャーは前を向きます。"],
    "(cópia)": ["(copy)", "（コピー）"], "Imagem para a textura": ["Image for the texture", "テクスチャの画像"], "Arrastar": ["Drag", "ドラッグ"], "Mover": ["Move", "移動"], "Girar": ["Rotate", "回転"], "Eixo": ["Axis", "軸"], "Livre": ["Free", "自由"],
    "Encaixar na grade (1 cm e 15°)": ["Snap to grid (1 cm and 15°)", "グリッドに吸着（1 cm・15°）"], "Grade": ["Grid", "グリッド"], "Desfazer (Ctrl+Z)": ["Undo (Ctrl+Z)", "元に戻す（Ctrl+Z）"], "Desfazer": ["Undo", "元に戻す"], "Refazer (Ctrl+Y)": ["Redo (Ctrl+Y)", "やり直す（Ctrl+Y）"], "Refazer": ["Redo", "やり直す"],
    "Vista": ["View", "表示"], "Item": ["Item", "アイテム"], "Mão": ["Hand", "手"], "Focar (F)": ["Focus (F)", "フォーカス（F）"], "Focar": ["Focus", "フォーカス"], "Usar (E)": ["Use (E)", "使う（E）"], "Testar": ["Test", "テスト"], "Novo": ["New", "新規"], "Importar": ["Import", "読み込み"], "Salvar": ["Save", "保存"], "Publicar na loja": ["Publish to the store", "ストアに公開"],
    "Segure para disparar sem parar. A parede fica na frente do item (+Z).": ["Hold to fire continuously. The wall is in front of the item (+Z).", "押し続けると連射します。壁はアイテムの前（+Z）にあります。"],
    "Ajuste guardado: o item fica assim no seu corpo.": ["Adjustment saved: the item sits like this on your body.", "調整を保存しました。アイテムはこの位置に付きます。"], "Guardando o item": ["Saving the item", "アイテムを保存中"],
    "\"{nome}\" foi guardado em Meus itens.": ["\"{nome}\" was saved in My items.", "「{nome}」をマイアイテムに保存しました。"], "Adicione pelo menos uma parte antes de publicar.": ["Add at least one part before publishing.", "公開する前にパーツを 1 つ以上追加してください。"],
    "Publicar \"{nome}\" na loja": ["Publish \"{nome}\" to the store", "「{nome}」をストアに公開"],
    "O item vai para a loja, em Itens: todos veem, baixam e usam. Quem baixar recebe o item já no lugar que você deixou (e pode ajustar no próprio corpo).": ["The item goes to the store, under Items: everyone can see, download and use it. Whoever downloads it gets it already where you placed it (and can adjust it on their own body).", "アイテムはストアの「アイテム」に入り、誰でも見て・ダウンロードして・使えます。ダウンロードした人にはあなたが決めた位置で付き、自分の体に合わせて調整もできます。"],
    "# para achar (separados por espaço)": ["# to find it (separated by spaces)", "検索用の #（スペース区切り）"], "\"{nome}\" está na loja, em Itens.": ["\"{nome}\" is in the store, under Items.", "「{nome}」はストアの「アイテム」にあります。"], "Item para abrir (.glb)": ["Item to open (.glb)", "開くアイテム（.glb）"],
    "O item voltou ao encaixe de quem criou.": ["The item is back to the creator's attachment.", "アイテムを作者の装着位置に戻しました。"], "Começar um item novo? O que não foi guardado se perde.": ["Start a new item? Anything not saved will be lost.", "新しいアイテムを始めますか？保存していない内容は失われます。"],
    "Item novo": ["New item", "新しいアイテム"], "da loja": ["from the store", "ストアから"], "meu": ["mine", "自作"], "Abrir": ["Open", "開く"], "Abrir outro item? O que não foi guardado se perde.": ["Open another item? Anything not saved will be lost.", "別のアイテムを開きますか？保存していない内容は失われます。"],
    "Editar uma cópia": ["Edit a copy", "コピーを編集"], "Apagar \"{nome}\" deste aparelho?": ["Delete \"{nome}\" from this device?", "「{nome}」をこの端末から削除しますか？"], "Nenhum item guardado ainda. Monte um e aperte Salvar.": ["No saved items yet. Build one and press Save.", "保存したアイテムはまだありません。作って「保存」を押してください。"],
    "{p} partículas · {q} projéteis · {n} tiros": ["{p} particles · {q} projectiles · {n} shots", "パーティクル {p}・弾 {q}・発射 {n}"], "Abra uma personagem VRoid (.vrm) para segurar itens.": ["Open a VRoid character (.vrm) to hold items.", "アイテムを持つには VRoid キャラクター（.vrm）を開いてください。"],
    "Esse item não está mais guardado.": ["That item is no longer saved.", "そのアイテムはもう保存されていません。"], "Esse item é grande demais (o limite é 25 MB).": ["That item is too big (the limit is 25 MB).", "そのアイテムは大きすぎます（上限は 25 MB）。"],
    "Itens": ["Items", "アイテム"], "usar": ["use", "使う"], "esconder": ["hide", "隠す"], "mostrar": ["show", "表示"], "criado por você": ["made by you", "あなたが作成"], "Guardar": ["Put away", "しまう"], "Segurar": ["Hold", "持つ"], "Usar": ["Use", "使う"],
    "Ajustar no meu corpo": ["Adjust on my body", "自分の体に合わせる"], "Nenhum item ainda. Crie um no Estúdio de itens ou baixe da loja.": ["No items yet. Create one in the Item studio or download one from the store.", "まだアイテムがありません。アイテムスタジオで作るか、ストアからダウンロードしてください。"],
    "Criar um item...": ["Create an item...", "アイテムを作る..."], "Itens da loja...": ["Store items...", "ストアのアイテム..."],
    "Com o item na mão: E usa (segurando, o lançador dispara sem parar), G esconde e mostra. Os outros na sala veem o item e o que ele faz.": ["With the item in hand: E uses it (holding it, a launcher fires continuously), G hides and shows it. Others in the room see the item and what it does.", "アイテムを持っているとき: E で使用（押し続けるとランチャーは連射）、G で隠す・表示。ルームの人にもアイテムと効果が見えます。"],
    "\"{nome}\" foi para Opções › Itens{mao}.": ["\"{nome}\" went to Options › Items{mao}.", "「{nome}」をオプション › アイテムに入れました{mao}。"], " e está na sua mão": [" and it's in your hand", "（手に持っています）"],
    "Usar o item (segurando: sem parar)": ["Use the item (holding: continuously)", "アイテムを使う（押し続けると連続）"], "Esconder e mostrar o item": ["Hide and show the item", "アイテムを隠す・表示"],
    "Usar este item": ["Use this item", "このアイテムを使う"],
    "Arraste para girar; a rodinha aproxima. Usar guarda o item em Opções › Itens e já põe na mão (dá para ajustar no seu corpo).": ["Drag to rotate; the wheel zooms. Use saves the item in Options › Items and puts it in your hand (you can adjust it on your body).", "ドラッグで回転、ホイールで拡大。「使う」でオプション › アイテムに保存し、手に持ちます（体に合わせて調整できます）。"],
    "Estúdio de itens: lanternas, armas de bolha, varinhas...": ["Item studio: flashlights, bubble guns, wands...", "アイテムスタジオ: 懐中電灯、シャボン銃、魔法の杖..."],
    "Estúdio de itens (Criar): lanternas que iluminam o mapa, partículas, lançadores de projéteis, modelos 3D e o encaixe na mão.": ["Item studio (Create): flashlights that light up the map, particles, projectile launchers, 3D models and the hand attachment.", "アイテムスタジオ（作成）: マップを照らす懐中電灯、パーティクル、発射装置、3D モデル、手への装着。"],
    // os nomes das formas, dos modelos prontos e dos lugares do corpo
    "Cubo": ["Cube", "立方体"], "Esfera": ["Sphere", "球"], "Cilindro": ["Cylinder", "円柱"], "Cone": ["Cone", "円錐"], "Cápsula": ["Capsule", "カプセル"], "Toro": ["Torus", "トーラス"], "Plano": ["Plane", "平面"], "Anel": ["Ring", "リング"],
    "Faíscas": ["Sparks", "火花"], "Fogo": ["Fire", "炎"], "Neve": ["Snow", "雪"], "Bolhas": ["Bubbles", "泡"], "Confete": ["Confetti", "紙吹雪"], "Estrelas": ["Stars", "星"], "Magia": ["Magic", "魔法"],
    "Pistola": ["Pistol", "ピストル"], "Laser": ["Laser", "レーザー"], "Fogos": ["Fireworks", "花火"], "Bola de neve": ["Snowball", "雪玉"], "Lanterna": ["Flashlight", "懐中電灯"], "Lâmpada": ["Lamp", "ランプ"], "Tocha": ["Torch", "たいまつ"],
    "Mão direita": ["Right hand", "右手"], "Mão esquerda": ["Left hand", "左手"], "Cabeça": ["Head", "頭"], "Peito": ["Chest", "胸"], "Costas": ["Back", "背中"], "Quadril": ["Hips", "腰"], "Pé direito": ["Right foot", "右足"], "Pé esquerdo": ["Left foot", "左足"],
    "Modelo 3D": ["3D model", "3D モデル"], "Lançador": ["Launcher", "ランチャー"],
  };
  for (const [k, v] of Object.entries(novos)) if (!C.TEXTOS[k]) C.TEXTOS[k] = v;
})();

// Personagens do Blender (.blend)
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Personagens do Blender (.blend) viram personagens VRM: com a armadura ou só com os grupos de vértices (o esqueleto é refeito).": ["Blender characters (.blend) become VRM characters: with the armature or with only the vertex groups (the skeleton is rebuilt).", "Blender のキャラクター（.blend）が VRM キャラクターに。アーマチュア付きでも、頂点グループだけでも（骨格を再構築）。"],
  });
})();

// Pacotes com vários modelos, cenas do Unity e texturas pelo nome
(function () {
  "use strict";
  const C = window.C;
  Object.assign(C.TEXTOS, {
    "Pacotes do Unity com vários modelos entram de uma vez: a personagem, as roupas vestidas nela, os itens e o cenário. As cenas do Unity (.unity) viram mapas com cada peça no lugar.": ["Unity packages with several models come in at once: the character, the clothes put on her, the items and the map. Unity scenes (.unity) become maps with every piece in place.", "複数のモデルが入った Unity パッケージをまとめて取り込み: キャラクター、着せる服、アイテム、マップ。Unity のシーン（.unity）は各パーツを元の位置に置いたマップに。"],
    "Boneco de pano melhor: o corpo bate nele mesmo (sem braço entrando no peito) e quem passa por cima arrasta.": ["Better ragdoll: the body collides with itself (no arm going into the chest) and whoever walks over it drags it.", "ラグドールを改善: 体どうしがぶつかり（腕が胸にめり込まない）、上を通るとひきずられます。"],
    "O Y Bot é a personagem de quem não escolhe nenhuma, e o boneco do estúdio de itens (a mão fechada no cabo e o corpo inteiro).": ["Y Bot is the character for whoever doesn't pick one, and the dummy in the item studio (the hand closed around the handle and the whole body).", "キャラクターを選ばない人は Y Bot に。アイテムスタジオのマネキンにもなりました（取っ手を握った手と全身）。"],
    "Mundos do Unity sem .fbx abrem (malhas e texturas guardadas pelo Unity), com a física: só o que tinha colisor segura, as plantas dobram quando você passa, e bolas, copos e enfeites caem, rolam e podem ser pegos (E).": ["Unity worlds without .fbx files open (meshes and textures stored by Unity), with their physics: only what had a collider blocks you, plants bend as you pass, and balls, cups and props fall, roll and can be picked up (E).", "Unity が保存したメッシュとテクスチャで、.fbx のない Unity ワールドも開けます。物理付き：コライダーのある物だけがぶつかり、植物は通ると曲がり、ボールやコップや小物は落ちて転がり、拾えます（E）。"],
    "Esse pacote é um mundo (uma cena do Unity): abra uma personagem VRoid (.vrm) e solte de novo, ou use Movimento › Cenário.": ["This package is a world (a Unity scene): open a VRoid character (.vrm) and drop it again, or use Movement › Map.", "このパッケージはワールド（Unity のシーン）です。VRoid キャラクター（.vrm）を開いてからもう一度ドロップするか、動き › マップを使ってください。"],
    "Texturas do cenário convertido": ["Textures of the converted map", "変換したマップのテクスチャ"], "Tamanho máximo": ["Maximum size", "最大サイズ"], "Formato": ["Format", "形式"],
    "Tamanho máximo das texturas": ["Maximum texture size", "テクスチャの最大サイズ"], "Formato das texturas": ["Texture format", "テクスチャの形式"],
    "512 px (leve, celular)": ["512 px (light, phones)", "512 px（軽い・スマホ向け）"], "1024 px (recomendado)": ["1024 px (recommended)", "1024 px（おすすめ）"], "2048 px (mais nítido)": ["2048 px (sharper)", "2048 px（より鮮明）"], "4096 px (máximo)": ["4096 px (maximum)", "4096 px（最大）"],
    "JPEG/PNG automático (recomendado)": ["Automatic JPEG/PNG (recommended)", "JPEG/PNG 自動（おすすめ）"], "KTX2 (comprimida na placa de vídeo; mais lento para converter)": ["KTX2 (compressed on the graphics card; slower to convert)", "KTX2（GPU で圧縮・変換に時間がかかります）"],
    "Como vieram (PNG, sem reduzir)": ["As they came (PNG, not reduced)", "そのまま（PNG・縮小なし）"],
    "JPEG onde não há transparência e PNG onde há (folhas, grades, vidro). KTX2 ocupa menos memória de vídeo e o arquivo fica menor; baixa um codificador de uns 3 MB na primeira vez.": ["JPEG where there is no transparency and PNG where there is (leaves, fences, glass). KTX2 uses less video memory and makes the file smaller; it downloads an encoder of about 3 MB the first time.", "透明のない所は JPEG、ある所（葉・柵・ガラス）は PNG。KTX2 はビデオメモリを節約しファイルも小さくなります。初回に約 3 MB のエンコーダーをダウンロードします。"],
    "{n} reduzida(s) para {px} px": ["{n} reduced to {px} px", "{n} 枚を {px} px に縮小"], "{n} em KTX2 ({antes} → {depois})": ["{n} in KTX2 ({antes} → {depois})", "{n} 枚を KTX2 に（{antes} → {depois}）"],
    "{n} em JPEG (sem transparência)": ["{n} in JPEG (no transparency)", "{n} 枚を JPEG に（透明なし）"], "Texturas: {lista}.": ["Textures: {lista}.", "テクスチャ: {lista}。"],
    "Cenários mais leves: as texturas são reduzidas (1024 px por padrão), vão em JPEG onde não há transparência e podem virar KTX2 (comprimidas na placa de vídeo). Cenários com KTX2 abrem.": ["Lighter maps: textures are scaled down (1024 px by default), saved as JPEG where there is no transparency and can become KTX2 (compressed on the graphics card). Maps with KTX2 open.", "マップが軽く：テクスチャを縮小し（標準 1024 px）、透明のない所は JPEG に、KTX2（GPU 圧縮）にもできます。KTX2 のマップも開けます。"],
    "Avatares do Unity: escolha os ossos à mão quando o esqueleto não é reconhecido, os shaders (Poiyomi, lilToon, Standard...) viram sombra, borda, contorno e metal, os materiais vêm como a cena do Unity põe e as outras peles viram variações. E a opacidade do menu, o céu do cenário que não muda com o tema e a sala vazia que fecha sozinha.": ["Unity avatars: pick the bones by hand when the skeleton is not recognized, shaders (Poiyomi, lilToon, Standard...) become shadow, rim, outline and metal, materials come as the Unity scene sets them and the other skins become variations. Plus menu opacity, a map sky that doesn't change with the theme and empty rooms that close by themselves.", "Unity アバター：骨格を認識できないときは手でボーンを選べます。シェーダー（Poiyomi、lilToon、Standard…）は影・リム・輪郭・金属に、マテリアルは Unity のシーンどおりに、ほかの肌はバリエーションに。さらにメニューの不透明度、テーマで変わらないマップの空、誰もいないルームは自動で閉じます。"],
    "Escolher os ossos": ["Choose the bones", "ボーンを選ぶ"], "Escolher os ossos...": ["Choose the bones...", "ボーンを選ぶ..."], "Converter com estes ossos": ["Convert with these bones", "このボーンで変換"],
    "(escolha)": ["(choose)", "（選択）"], "(nenhum)": ["(none)", "（なし）"], "obrigatório": ["required", "必須"], "Faltam: {lista}.": ["Missing: {lista}.", "不足: {lista}。"], "O mesmo osso está em duas partes: {osso}.": ["The same bone is in two parts: {osso}.", "同じボーンが 2 か所にあります: {osso}。"],
    "Diga qual osso do arquivo é cada parte do corpo. Os marcados com * são obrigatórios; a lista mostra os ossos do arquivo em árvore (cada nível um pouco para dentro).": ["Say which bone of the file is each body part. Those marked with * are required; the list shows the file's bones as a tree (each level indented a bit).", "体の各部分がファイルのどのボーンかを選んでください。* は必須です。リストはファイルのボーンを階層順に表示します（階層ごとに字下げ）。"],
    "Shaders do Unity": ["Unity shaders", "Unity のシェーダー"], "Shaders do Unity (para converter avatares)...": ["Unity shaders (for converting avatars)...", "Unity のシェーダー（アバター変換用）..."], "Carregar shaders...": ["Load shaders...", "シェーダーを読み込む..."],
    "Nenhum shader carregado ainda.": ["No shaders loaded yet.", "まだシェーダーがありません。"], "propriedades": ["properties", "プロパティ"], "Tirar": ["Remove", "削除"],
    "Shaders do Unity (.shader ou .unitypackage)": ["Unity shaders (.shader or .unitypackage)", "Unity のシェーダー（.shader または .unitypackage）"],
    "Shaders: {novos} novo(s), {atualizados} atualizado(s){ignorados}.": ["Shaders: {novos} new, {atualizados} updated{ignorados}.", "シェーダー: 新規 {novos}、更新 {atualizados}{ignorados}。"], ", {n} sem nome (ignorados)": [", {n} without a name (ignored)", "、名前なし {n}（無視）"],
    "desenho (MToon)": ["toon (MToon)", "トゥーン（MToon）"], "realista (PBR)": ["realistic (PBR)", "リアル（PBR）"], "sem luz": ["unlit", "ライティングなし"], "não reconhecido (fica no estilo VRoid)": ["not recognized (stays in the VRoid style)", "不明（VRoid の見た目のまま）"],
    "desenho": ["toon", "トゥーン"], "realista": ["realistic", "リアル"], "não reconhecido": ["not recognized", "不明"],
    "Os materiais dos avatares do Unity apontam para um shader. Com ele conhecido, a conversão leva o que ele quer dizer: a cor da sombra, o brilho na borda, o contorno e o relevo (shaders de desenho: Poiyomi, lilToon, UTS...) ou o metal e a rugosidade (realistas: Standard, Rero Standard...).": ["Unity avatar materials point to a shader. When it is known, the conversion carries over what it means: the shadow color, rim light, outline and normal map (toon shaders: Poiyomi, lilToon, UTS...) or metal and roughness (realistic: Standard, Rero Standard...).", "Unity アバターのマテリアルはシェーダーを指しています。シェーダーがわかれば、その意味を変換に引き継ぎます：影の色、リムライト、輪郭、ノーマルマップ（トゥーン: Poiyomi、lilToon、UTS…）、または金属と粗さ（リアル: Standard、Rero Standard…）。"],
    "Quando o shader vem no pacote do avatar, ele já é usado. Carregue aqui os que o avatar usa mas não traz (o .shader ou o .unitypackage deles): ficam guardados neste aparelho para os próximos avatares. Só o nome e as propriedades são lidos — o código do shader não roda no navegador.": ["When the shader comes in the avatar package, it is used right away. Load here the ones the avatar uses but doesn't include (their .shader or .unitypackage): they are kept on this device for the next avatars. Only the name and properties are read — the shader code doesn't run in the browser.", "シェーダーがアバターのパッケージに入っていればそのまま使います。アバターが使うのに入っていないものはここで読み込んでください（.shader または .unitypackage）。この端末に保存され、次のアバターにも使われます。読むのは名前とプロパティだけで、シェーダーのコードはブラウザーでは動きません。"],
    ", {n} como a cena do Unity põe": [", {n} as the Unity scene sets them", "、{n} 個は Unity のシーンどおり"],
    "{n} material(is) traduzidos do shader do Unity ({lista}): sombra, brilho na borda, contorno, relevo e metal quando o material usa.": ["{n} material(s) translated from the Unity shader ({lista}): shadow, rim light, outline, normal map and metal when the material uses them.", "{n} 個のマテリアルを Unity のシェーダーから変換（{lista}）：使われていれば影・リムライト・輪郭・ノーマルマップ・金属。"],
    "o pacote não diz o shader (ou ele não está na biblioteca: Personagem › Shaders do Unity). Ficou no estilo das personagens VRoid.": ["the package doesn't say the shader (or it isn't in the library: Character › Unity shaders). It stays in the VRoid character style.", "パッケージにシェーダーの情報がありません（またはライブラリにありません: キャラクター › Unity のシェーダー）。VRoid キャラクターの見た目になります。"],
    "{n} material(is) têm outras versões no pacote (outro tom de pele, outra cor): elas vão para Personagem › Editor de personagem, em vez de se misturarem.": ["{n} material(s) have other versions in the package (another skin tone, another color): they go to Character › Character editor › Texture of each part instead of mixing.", "{n} 個のマテリアルにパッケージ内の別バージョン（別の肌色・別の色）があります。混ざらないよう、キャラクター › キャラクターエディター › パーツごとのテクスチャに入ります。"],
    "Menu e opções": ["Menu and options", "メニューとオプション"], "Opacidade do menu e das opções": ["Menu and options opacity", "メニューとオプションの不透明度"],
    "Menos opacidade deixa ver o jogo atrás do menu e da janela Opções; o texto continua igual.": ["Less opacity lets you see the game behind the menu and the Options window; the text stays the same.", "不透明度を下げるとメニューやオプションの後ろにゲームが見えます。文字はそのままです。"],
    "CONVERSÃO": ["CONVERSION", "変換"], "Conversão": ["Conversion", "変換"], "Avatares e mapas de outros programas": ["Avatars and maps from other programs", "ほかのソフトのアバターとマップ"],
    "converter avatar": ["convert avatar", "アバターを変換"], "converter mapa": ["convert map", "マップを変換"], "A prévia aparece aqui": ["The preview appears here", "ここにプレビューが表示されます"],
    "Escolha converter um avatar ou um mapa.": ["Choose to convert an avatar or a map.", "アバターかマップの変換を選んでください。"], "Prévia 3D": ["3D preview", "3D プレビュー"],
    "Arquivo": ["File", "ファイル"], "Escolher arquivo...": ["Choose file...", "ファイルを選ぶ..."], "Nenhum arquivo escolhido": ["No file chosen", "ファイルが選ばれていません"],
    "Resolução das texturas": ["Texture resolution", "テクスチャの解像度"], "Formato das texturas": ["Texture format", "テクスチャの形式"],
    "Automático: JPG nas fotos, PNG com transparência": ["Automatic: JPG for photos, PNG with transparency", "自動：写真は JPG、透明は PNG"], "JPG (menor; PNG só onde há transparência)": ["JPG (smaller; PNG only where there is transparency)", "JPG（小さい。透明がある所だけ PNG）"],
    "PNG (sem perda)": ["PNG (lossless)", "PNG（劣化なし）"], "KTX2 (comprimida na placa de vídeo)": ["KTX2 (compressed on the graphics card)", "KTX2（GPU で圧縮）"], "Como vieram (sem mudar)": ["As they came (unchanged)", "そのまま（変更なし）"],
    "Ajuda da IA": ["AI help", "AI の手助け"], "Configure o Gemini (ou outra IA) em IA › Provedores para usar.": ["Set up Gemini (or another AI) in AI › Providers to use it.", "使うには AI › プロバイダーで Gemini（またはほかの AI）を設定してください。"],
    "{ia}: quando o arquivo não diz, a IA sugere as texturas{ossos}. Só os nomes vão para a IA.": ["{ia}: when the file doesn't say, the AI suggests the textures{ossos}. Only the names go to the AI.", "{ia}：ファイルに情報がないとき、AI がテクスチャ{ossos}を提案します。AI に送るのは名前だけです。"],
    " e os ossos": [" and the bones", "とボーン"], "Escolher os ossos à mão": ["Choose the bones by hand", "ボーンを手で選ぶ"],
    "Sem marcar, o conversor reconhece sozinho e só pergunta se não achar.": ["Unchecked, the converter recognizes them by itself and only asks if it can't.", "オフのときは自動で認識し、見つからないときだけ聞きます。"],
    "Biblioteca de shaders...": ["Shader library...", "シェーダーライブラリ..."], "Converter": ["Convert", "変換"], "Baixar .vrm": ["Download .vrm", ".vrm をダウンロード"], "Baixar .glb": ["Download .glb", ".glb をダウンロード"],
    "Carregar o avatar": ["Load the avatar", "アバターを読み込む"], "Usar como cenário": ["Use as map", "マップとして使う"], "Já era um .vrm: entra como está.": ["It was already a .vrm: it goes in as is.", "すでに .vrm です。そのまま使います。"],
    "Avatar convertido: {nome}": ["Avatar converted: {nome}", "アバターを変換しました: {nome}"], "Mapa convertido: {nome}": ["Map converted: {nome}", "マップを変換しました: {nome}"], "Convertido {como}": ["Converted {como}", "変換方法: {como}"],
    "{tam} · {tri} triângulos": ["{tam} · {tri} triangles", "{tam}・三角形 {tri}"],
    "Avatar para converter (.unitypackage, .fbx, .glb, .blend, .vrm ou ZIP)": ["Avatar to convert (.unitypackage, .fbx, .glb, .blend, .vrm or ZIP)", "変換するアバター（.unitypackage、.fbx、.glb、.blend、.vrm、ZIP）"],
    "Mapa para converter (.unitypackage, .blend, .fbx, .obj, .glb, ZIP...)": ["Map to convert (.unitypackage, .blend, .fbx, .obj, .glb, ZIP...)", "変換するマップ（.unitypackage、.blend、.fbx、.obj、.glb、ZIP…）"],
    "Salvar o avatar convertido (.vrm)": ["Save the converted avatar (.vrm)", "変換したアバターを保存（.vrm）"], "Salvar o mapa convertido (.glb)": ["Save the converted map (.glb)", "変換したマップを保存（.glb）"],
    "{nome} virou a sua personagem (Personagem › Editor de personagem para trocar as versões).": ["{nome} is now your character (Character › Character editor to switch the versions).", "{nome} があなたのキャラクターになりました（バージョンの切り替えはキャラクター › キャラクターエディター）。"],
    "\"{nome}\" é o cenário agora (e fica em Movimento › Cenário).": ["\"{nome}\" is the map now (and stays in Movement › Map).", "「{nome}」が今のマップです（動き › マップに保存されます）。"],
    "Conversão: avatares e mapas de outros programas...": ["Conversion: avatars and maps from other programs...", "変換：ほかのソフトのアバターとマップ..."], "Conversão: mapas de outros programas...": ["Conversion: maps from other programs...", "変換：ほかのソフトのマップ..."],
    "Avatares e mapas de outros programas são convertidos na página Conversão: abrindo com o arquivo.": ["Avatars and maps from other programs are converted on the Conversion page: opening it with the file.", "ほかのソフトのアバターとマップは「変換」ページで変換します。ファイルを持って開きます。"],
    "Esse formato é convertido na página Conversão: abrindo com o arquivo.": ["This format is converted on the Conversion page: opening it with the file.", "この形式は「変換」ページで変換します。ファイルを持って開きます。"],
    "Converter um mapa (Unity, Blender, FBX...)...": ["Convert a map (Unity, Blender, FBX...)...", "マップを変換（Unity、Blender、FBX…）..."],
    "Converta o avatar primeiro na página Conversão (o .vrm que sai de lá é o que vai para a loja).": ["Convert the avatar first on the Conversion page (the .vrm from there is what goes to the store).", "まず「変換」ページでアバターを変換してください（そこで作った .vrm をストアに出します）。"],
    "Perguntando à IA os ossos...": ["Asking the AI about the bones...", "AI にボーンを聞いています..."], "Perguntando à IA as texturas que faltam...": ["Asking the AI for the missing textures...", "AI に足りないテクスチャを聞いています..."],
    "A IA ({ia}) sugeriu os ossos abaixo: confira e converta.": ["The AI ({ia}) suggested the bones below: check and convert.", "AI（{ia}）が下のボーンを提案しました。確認して変換してください。"], "(A IA não ajudou: {erro})": ["(The AI didn't help: {erro})", "（AI は役に立ちませんでした: {erro}）"],
    "{n} textura(s) ligadas pela IA ({ia}): confira as cores em Personagem › Editor de personagem.": ["{n} texture(s) linked by the AI ({ia}): check the colors in Character › Character editor.", "{n} 枚のテクスチャを AI（{ia}）がつなぎました。キャラクター › キャラクターエディターで色を確認してください。"],
    "{n} textura(s) ligadas pela IA ({ia}).": ["{n} texture(s) linked by the AI ({ia}).", "{n} 枚のテクスチャを AI（{ia}）がつなぎました。"], "A IA não ajudou nas texturas: {erro}": ["The AI didn't help with the textures: {erro}", "AI はテクスチャに役立ちませんでした: {erro}"],
    "Nenhuma IA configurada (IA › Provedores: o Gemini ou outra).": ["No AI configured (AI › Providers: Gemini or another).", "AI が設定されていません（AI › プロバイダー：Gemini など）。"], "A IA não respondeu no formato esperado.": ["The AI didn't answer in the expected format.", "AI の回答が想定の形式ではありませんでした。"],
    "Nova página Conversão no início do site: avatares e mapas de outros programas com a prévia 3D, a resolução e o formato das texturas (JPG, PNG, KTX2), baixar ou usar. A ajuda da IA (Gemini) sugere ossos e texturas quando o arquivo não diz.": ["New Conversion page on the site's start: avatars and maps from other programs with a 3D preview, texture resolution and format (JPG, PNG, KTX2), download or use. AI help (Gemini) suggests bones and textures when the file doesn't say.", "サイトのはじめに新しい「変換」ページ：ほかのソフトのアバターとマップを 3D プレビュー付きで、テクスチャの解像度と形式（JPG、PNG、KTX2）を選んで変換し、ダウンロードまたは使用。ファイルに情報がないときは AI（Gemini）がボーンとテクスチャを提案します。"],
    "Pegar (ou E)": ["Pick up (or E)", "拾う（または E）"], "Pegar": ["Pick up", "拾う"],
    "O pacote tem {n} modelos{cena}. O que vira o cenário?": ["The package has {n} models{cena}. What becomes the map?", "パッケージに {n} 個のモデルがあります{cena}。どれをマップにしますか？"],
    " e {c} cena(s) do Unity": [" and {c} Unity scene(s)", "（Unity のシーン {c} 個）"],
    "Montar a cena do Unity (cada modelo no lugar)": ["Assemble the Unity scene (each model in place)", "Unity のシーンを組み立てる（各モデルを元の位置に）"],
    "Como o mundo foi feito no Unity: as peças nos lugares, com os materiais.": ["The way the world was made in Unity: the pieces in place, with the materials.", "Unity で作られたとおりのワールド: パーツを元の位置に、マテリアル付きで。"],
    "Todos os modelos juntos ({n}), lado a lado": ["All the models together ({n}), side by side", "すべてのモデル（{n} 個）を並べる"],
    "Para ver tudo o que veio no pacote.": ["To see everything that came in the package.", "パッケージの中身をすべて見るために。"],
    "Só um modelo:": ["Only one model:", "モデルを 1 つだけ:"], "O que vira o cenário?": ["What becomes the map?", "どれをマップにしますか？"],
    "O que é cada modelo?": ["What is each model?", "それぞれのモデルは何ですか？"],
    "O pacote tem mais de um modelo. Diga o que cada um é: tudo entra de uma vez.": ["The package has more than one model. Say what each one is: everything comes in at once.", "パッケージに複数のモデルがあります。それぞれが何かを選んでください。まとめて取り込みます。"],
    "Junto da personagem (roupa, acessório)": ["With the character (clothing, accessory)", "キャラクターと一緒に（服・アクセサリー）"],
    "Não importar": ["Don't import", "取り込まない"], "esqueleto de pessoa": ["human skeleton", "人型の骨格"], "cena do Unity": ["Unity scene", "Unity のシーン"],
    "Junto da personagem: as peças feitas para o mesmo corpo (com os mesmos ossos) são vestidas nela; as peças soltas vão no osso em que estavam. Item: vai para a mochila. Cenário: vai para Movimento › Cenário.":
      ["With the character: pieces made for the same body (with the same bones) are put on her; loose pieces go on the bone they were on. Item: goes to the backpack. Map: goes to Movement › Map.", "キャラクターと一緒に: 同じ体（同じボーン）用のパーツは着せ、単体のパーツは元のボーンに付けます。アイテム: バッグへ。マップ: 動き › マップへ。"],
    "Só um modelo pode ser a personagem.": ["Only one model can be the character.", "キャラクターにできるモデルは 1 つだけです。"], "Nada foi escolhido para importar.": ["Nothing was chosen to import.", "取り込むものが選ばれていません。"],
    "As peças \"junto da personagem\" precisam de uma personagem.": ["The \"with the character\" pieces need a character.", "「キャラクターと一緒に」のパーツにはキャラクターが必要です。"],
    "Convertendo os itens e cenários do pacote": ["Converting the package's items and map", "パッケージのアイテムとマップを変換中"],
    "item {nome}": ["item {nome}", "アイテム {nome}"], "cenário {nome}": ["map {nome}", "マップ {nome}"], "Do pacote: {lista}.": ["From the package: {lista}.", "パッケージから: {lista}。"],
    "{nome} não virou item: {erro}": ["{nome} did not become an item: {erro}", "{nome} はアイテムになりませんでした: {erro}"], "{nome} não virou cenário: {erro}": ["{nome} did not become map: {erro}", "{nome} はマップになりませんでした: {erro}"],
    "Peças juntas: ": ["Pieces added: ", "一緒のパーツ: "], "Também do pacote: ": ["Also from the package: ", "パッケージからほかに: "],
    "{n} modelo(s) do pacote vestidos na personagem (roupas e acessórios).": ["{n} model(s) from the package put on the character (clothes and accessories).", "パッケージのモデル {n} 個をキャラクターに着せました（服とアクセサリー）。"],
    // o Editor de personagem (js/editor-personagem.js)
    "Adicionar .vrm...": ["Add .vrm...", ".vrm を追加..."],
    "As mudanças nas peças desta personagem não foram salvas.": ["The changes to this character's parts were not saved.", "このキャラクターのパーツの変更は保存されていません。"],
    "Carregando o avatar...": ["Loading the avatar...", "アバターを読み込み中..."],
    "EDITOR DE PERSONAGEM": ["CHARACTER EDITOR", "キャラクターエディター"],
    "Editor de personagem": ["Character editor", "キャラクターエディター"],
    "Esconder todas": ["Hide all", "すべて隠す"],
    "Mostrar todas": ["Show all", "すべて表示"],
    "Esconder uma peça pode mostrar o corpo sem acabamento embaixo dela.": ["Hiding a part may show the unfinished body under it.", "パーツを隠すと、下の体の未仕上げ部分が見えることがあります。"],
    "Este avatar não tem peças separadas.": ["This avatar has no separate parts.", "このアバターには分かれたパーツがありません。"],
    "Nenhuma personagem ainda": ["No characters yet", "まだキャラクターがいません"],
    "Não consegui abrir este avatar.": ["I couldn't open this avatar.", "このアバターを開けませんでした。"],
    "O editor é para avatares 3D (.vrm). Nos modelos Live2D, as roupas ficam em Personagem › Roupas (Live2D).": ["The editor is for 3D avatars (.vrm). For Live2D models, outfits are in Character › Outfits (Live2D).", "エディターは 3D アバター（.vrm）用です。Live2D モデルの衣装は「キャラクター › 衣装（Live2D）」にあります。"],
    "Restaurar o padrão": ["Restore the default", "初期状態に戻す"],
    "Salvo": ["Saved", "保存済み"],
    "Textura de {p}": ["Texture of {p}", "{p} のテクスチャ"],
    "Textura para {p}": ["Texture for {p}", "{p} 用のテクスチャ"],
    "Trocar sem salvar?": ["Switch without saving?", "保存せずに切り替えますか？"],
    "Versão (cada uma é um .vrm da personagem)": ["Version (each one is a .vrm of the character)", "バージョン（それぞれがキャラクターの .vrm）"],
    "Versão": ["Version", "バージョン"],
    "desligada pelo autor": ["turned off by the author", "作者がオフにしたもの"],
    "{nome} salva.": ["{nome} saved.", "{nome} を保存しました。"],
    "{v} de {n}": ["{v} of {n}", "{n} 中 {v}"],
    "Adicionar versão (outro .vrm da mesma personagem)": ["Add version (another .vrm of the same character)", "バージョンを追加（同じキャラクターの別の .vrm）"],
    "Versão \"{nome}\" adicionada.": ["Version \"{nome}\" added.", "バージョン「{nome}」を追加しました。"],
    "{n} jogo(s) de texturas guardado(s).": ["{n} texture set(s) saved.", "テクスチャセットを {n} 個保存しました。"],
    "roupa": ["outfit", "服"],
    "cabelo": ["hair", "髪"],
    "olhos e rosto": ["eyes and face", "目と顔"],
    "acessórios": ["accessories", "アクセサリー"],
    "outras peças": ["other parts", "その他のパーツ"],
    "Editor de personagem: trocar e alterar o avatar...": ["Character editor: switch and change the avatar...", "キャラクターエディター：アバターを切り替え・変更..."],
    "Editor de personagem: roupa, cabelo, olhos...": ["Character editor: outfit, hair, eyes...", "キャラクターエディター：服、髪、目..."],
    "Roupas (Live2D)...": ["Outfits (Live2D)...", "衣装（Live2D）..."],
    "Editor": ["Editor", "エディター"],
    "Trocar e alterar o seu avatar: roupa, cabelo, olhos": ["Switch and change your avatar: outfit, hair, eyes", "アバターを切り替え・変更：服、髪、目"],
    "Novo Editor de personagem (no início do site e em Personagem): troque de avatar e escolha a roupa, o cabelo, os olhos e os acessórios que ele traz, com a prévia 3D. As peças que o autor deixou desligadas no Unity começam escondidas, e os avatares convertidos ficam mais leves (um pedaço por material).": ["New Character editor (on the site's home and in Character): switch avatars and choose the outfit, hair, eyes and accessories it comes with, with a 3D preview. Parts the author left off in Unity start hidden, and converted avatars are lighter (one piece per material).", "新しいキャラクターエディター（サイトのホームと「キャラクター」）：アバターを切り替え、付属の服・髪・目・アクセサリーを 3D プレビューで選べます。Unity で作者がオフにしたパーツは最初から隠れ、変換したアバターは軽くなりました（マテリアルごとに 1 つ）。"],
    // a reorganização: a página IA, o chat bot e o site
    "{nome} conectada": ["{nome} connected", "{nome} 接続済み"],
    "Nenhuma IA conectada": ["No AI connected", "AI が接続されていません"],
    "modelo padrão do provedor": ["the provider's default model", "プロバイダーの既定モデル"],
    "Sem IA, a personagem responde pelo motor local (frases prontas, 0 tokens).": ["Without AI, the character answers with the local engine (ready-made phrases, 0 tokens).", "AI なしでは、キャラクターはローカルエンジン（定型文、0 トークン）で答えます。"],
    "conversa com a personagem, lembra de você e reage aos toques.": ["talks as the character, remembers you and reacts to touches.", "キャラクターとして話し、あなたを覚え、タッチに反応します。"],
    "descobre os ossos e as texturas quando o arquivo do avatar ou do mapa não diz.": ["figures out the bones and textures when the avatar or map file doesn't say.", "アバターやマップのファイルに書かれていないとき、ボーンとテクスチャを見つけます。"],
    "Conversar com a personagem": ["Talk to the character", "キャラクターと話す"],
    "Desligar a IA": ["Turn off the AI", "AI をオフにする"],
    "grátis": ["free", "無料"],
    "Conectando e testando...": ["Connecting and testing...", "接続してテスト中..."],
    "Funcionou ({modelo}): \"{texto}\"": ["It works ({modelo}): \"{texto}\"", "成功しました（{modelo}）：「{texto}」"],
    "Não funcionou: {erro}": ["It didn't work: {erro}", "うまくいきませんでした：{erro}"],
    "Usar e testar": ["Use and test", "使ってテスト"],
    "Conectar e testar": ["Connect and test", "接続してテスト"],
    "conectar uma IA": ["connect an AI", "AI を接続"],
    "Outros provedores": ["Other providers", "その他のプロバイダー"],
    "1. Pegue a chave": ["1. Get the key", "1. キーを取得"],
    "Abrir a página de chaves do {nome} ↗": ["Open the {nome} keys page ↗", "{nome} のキーのページを開く ↗"],
    "No site do provedor.": ["On the provider's website.", "プロバイダーのサイトで。"],
    "Roda no próprio aparelho: nada sai para a internet e não gasta créditos.": ["Runs on the device itself: nothing goes to the internet and it uses no credits.", "この端末で動きます：インターネットに何も送らず、クレジットも使いません。"],
    "2. Cole a chave": ["2. Paste the key", "2. キーを貼り付け"],
    "Chave": ["Key", "キー"],
    "A chave fica guardada no servidor (a ponte faz os pedidos); ela não passa pelo navegador.": ["The key is stored on the server (the bridge makes the requests); it never goes through the browser.", "キーはサーバーに保存されます（ブリッジがリクエストします）。ブラウザーを通りません。"],
    "A chave fica guardada só neste navegador e o pedido vai direto ao provedor.": ["The key is stored only in this browser and requests go straight to the provider.", "キーはこのブラウザーにだけ保存され、リクエストはプロバイダーへ直接送られます。"],
    "Mais opções: modelo, endereço e rotas...": ["More options: model, address and routes...", "詳細：モデル、アドレス、ルート..."],
    "Conecte o Gemini (grátis) ou outra IA: ela conversa com a sua personagem e ajuda na conversão.": ["Connect Gemini (free) or another AI: it talks as your character and helps with conversion.", "Gemini（無料）などの AI を接続：キャラクターとして話し、変換も手伝います。"],
    "Conectar": ["Connect", "接続"],
    "{nome} conectada{modelo}: conversa com a sua personagem e ajuda na conversão.": ["{nome} connected{modelo}: talks as your character and helps with conversion.", "{nome} 接続済み{modelo}：キャラクターとして話し、変換も手伝います。"],
    "Cole a chave primeiro.": ["Paste the key first.", "先にキーを貼り付けてください。"],
    "Conectar uma IA (Gemini, ChatGPT, Claude...)...": ["Connect an AI (Gemini, ChatGPT, Claude...)...", "AI を接続（Gemini、ChatGPT、Claude...）..."],
    "Conecte uma IA": ["Connect an AI", "AI を接続しましょう"],
    "para ela conversar de verdade (o Gemini é grátis). Sem IA, ela responde com frases prontas.": ["so she can really talk (Gemini is free). Without AI, she answers with ready-made phrases.", "本当に会話できるように（Gemini は無料）。AI なしでは定型文で答えます。"],
    "Captura de movimento, pacotes de movimento e esqueleto": ["Motion capture, motion packs and skeleton", "モーションキャプチャ、モーションパック、骨格"],
    "Ollama (no aparelho)": ["Ollama (on device)", "Ollama（端末上）"],
    "Reorganização: o chat bot ficou só com a personagem (andar, cenário, salas e loja são do jogo), a IA ganhou a página IA (conecte o Gemini grátis em dois passos) e destaque no alto e no início, o site carrega mais rápido (arquivos comprimidos e guardados no navegador) e tudo entra com animações. Conserto: trocar de personagem dentro de uma sala não volta mais para o cenário da primeira sala.": ["Reorganization: the chat bot now has only the character (walking, maps, rooms and the store belong to the game), the AI got its own AI page (connect free Gemini in two steps) and stands out at the top and on the home page, the site loads faster (compressed files kept by the browser) and everything comes in with animations. Fix: switching characters inside a room no longer goes back to the first room's map.", "再構成：チャットボットはキャラクターだけに（歩く・マップ・ルーム・ストアはゲーム側）。AI ページを追加（無料の Gemini を 2 ステップで接続）し、上部とホームで目立つように。サイトの読み込みが速くなり（圧縮・ブラウザーに保存）、すべてアニメーションで表示。修正：ルーム内でキャラクターを替えても、最初のルームのマップに戻らなくなりました。"],
  });
})();
