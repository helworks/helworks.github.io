// Adapter-specific experiments are deliberately independent of the proof catalog.
window.HelworksWikiProfiles = (() => {
  const media = {
    ps1:'PS-X EXE · BIN/CUE', ps2:'Instalação · ISO', ps3:'SELF', psp:'Pasta de jogo', psvita:'Cartão do Vita',
    n64:'Cartucho Z64', gamecube:'Disco GCM', wii:'Pasta de instalação', wiiu:'Pasta de instalação',
    switch:'Homebrew NRO', ds:'Cartucho DS', '3ds':'Homebrew 3DSX', snes:'Cartucho SNES',
    xbox:'Imagem de DVD · XISO', x360:'XEX · XISO', dc:'Dreamcast ELF', android:'APK',
    windows:'Pasta de instalação', 'windows-vulkan':'Pasta de instalação', apple:'Aplicativo nativo',
    linux:'Pasta de instalação', webgpu:'Pacote web'
  };
  const host = 'O perfil limita o tempo de serviço no computador. Aumentar o fator reduz a espera programada até o limite do host. O modo livre elimina essa espera.';
  const io = (drive,card='HD') => [
    [drive,'Leitura sequencial e busca por setor com fatores independentes de 1× a 16×.'],
    [card,'Leitura e escrita independentes de 1× a 16×.']
  ];
  const profiles = {
    psp: {
      label:'Allegrex, GE, UMD e Memory Stick', read:'UMD e Memory Stick 1–16×', write:'Memory Stick 1–16×',
      cpu:'MIPS 100–8000%', gpu:'GE 100–8000%', ram:'32, 64, 76, 93 ou 128 MiB', capacity:'ISO até 64 GiB no leitor experimental',
      settings:[
        ['Code no Demo Disc','Quatro partidas independentes passaram em 43 verificações. O vídeo mostra a atualização 103 com resultados 310 e 516. A memória já estava na atualização 104 com 313 e 521.'],
        ['Iteração C#','Em 12 alternâncias após o aquecimento, a mediana até o EBOOT foi 2,50 s e até o resultado foi 3,71 s. A preparação levou 20,25 s e a primeira partida, 16,43 s.'],
        ['Prévia rápida','A restauração confere uma instrução MIPS e a constante de ganho. Outros programas inicializam do zero. As 27 amostras de seis programas coincidiram com os controles em registradores, estado da cena e imagem.'],
        ['Allegrex','No intérprete a 800%, o primeiro desenho passou do quadro 7 para o 2. Em 121 quadros, o total de desenhos passou de 1.600 para 1.840.'],
        ['Tracer do GE','Com o GE a 800%, o custo de 23.956 comandos passou de 1.798.408 para 224.801 ciclos. Os 1.600 desenhos e as imagens de controle permaneceram iguais. O ajuste trata o tempo simulado dos comandos.'],
        ['RAM','O núcleo verificou e restaurou uma palavra por página nas quatro vistas da memória, em cinco tamanhos. A ponte expõe uma janela de 24 MiB. O teste não mede a alocação máxima pelo jogo.'],
        ['Memory Stick','A espera inicial de leitura do Demo Disc passou de 100 µs a 1× para 25 µs a 4× e 7 µs a 16×. O ajuste de escrita é independente.'],
        ['UMD','O leitor permite ajustar a leitura, a busca e o intervalo de endereçamento da ISO. O formato e os arquivos internos mantêm seus limites. Em oito partidas de uma sonda separada, a mediana por bloco de 64 KiB caiu de 661 para 47 µs a 16× na leitura do UMD e na leitura e escrita do cartão. O teste mediu o relógio virtual do PSP.']
      ],
      evidence:'O host experimental repetiu dez perfis em vinte partidas. Os contadores e as imagens nos quadros 31, 61 e 121 coincidiram em cada par. Os tempos de mídia representam esperas programadas.'
    },
    ds: {
      label:'ARM9, ARM7, 2D, geometria e cartucho', read:'ROM e save 1–16×', write:'Save 1–16×',
      cpu:'ARM9 e ARM7 100–8000%', gpu:'Geometria 100–8000%', ram:'4, 8 ou 16 MiB', capacity:'ROM até 16×, limitada a 2 GiB',
      settings:[
        ['Code no Demo Disc','Quatro partidas desde o menu portátil passaram em 43 verificações. No quadro 394, as duas telas e a memória registraram a atualização 41 com resultado 124 em A e 206 em B.'],
        ['Iteração C#','Em 12 alternâncias após o aquecimento, a mediana foi de 0,77 s até a ROM e 1,16 s até o resultado. O maior tempo foi 1,36 s. A preparação levou 8,98 s e a primeira partida, 3,93 s.'],
        ['Prévia rápida','O depurador restaura o quadro 230 e confere duas palavras do ARM9. As 21 amostras com seis programas coincidiram com inicializações independentes em registradores, estado da cena e pixels.'],
        ['CPU','O perfil muda o custo simulado das instruções dos dois processadores. Em 60 quadros o ARM9 passou de 23,91 milhões de passos a 100% para 32,88 milhões a 800%.'],
        ['Tracer 2D e 3D','Na cena 2D, o tracer registrou 11.520 linhas e 88 escritas em 60 quadros. Na sonda 3D, 16.384 operações de matriz levaram 311.239 ciclos a 100% e 38.894 a 800%. A troca de buffers passou do quadro 9 para o 8.'],
        ['Memória','O núcleo testou 4, 8 e 16 MiB com escrita e leitura entre ARM9 e ARM7 em cada página. A configuração de 16 MiB inicializa os dois endereços dos parâmetros de boot. O alocador do jogo continua com os limites originais.'],
        ['Leitura da ROM','A primeira transferência medida passou de 180 ciclos a 1× para 45 a 4× e 12 a 16×. A sonda de capacidade ampliou a área reportada de 1 para 16 MiB, sem mudar o NitroFS.'],
        ['Save','Uma sonda isolada de EEPROM gravou e releu quatro bytes. A espera do comando passou de 384 ciclos para 144 e 84 nos perfis de 1×, 4× e 16×. O teste usou memória descartável.']
      ],
      evidence:'Dezoito partidas repetiram os nove perfis de hardware. Mais quatro mediram o lote sintético de geometria. A medição desse lote não prevê o desempenho de uma cena inteira.'
    },
    ps2: {
      label:'Emotion Engine, GS, DVD e cartão', read:'DVD e cartão 1–16×', write:'Cartão 1–16×',
      cpu:'EE 100–8000%', gpu:'DMA para o GS 100–8000%', ram:'32 ou 256 MiB', capacity:'DVD até 16× com limite de setores',
      settings:[
        ['Code no Demo Disc','Quatro partidas com 840 quadros cada. No tick 251, a troca de ganho de 3 para 5 em C# mudou o resultado de 754 para 1256. As repetições de cada versão coincidiram quadro a quadro.'],
        ['Iteração local','Em 12 edições de ganho e posição, a mediana foi 1,42 s do C# à ISO e 2,71 s até a leitura no jogo. Preparação de 14,15 s e primeiro boot de 9,74 s medidos à parte. Sob carga, as prévias compatíveis chegaram a medianas de 4,61 e 4,73 s em duas séries mistas.'],
        ['Prévia rápida','Restaura o menu no quadro 773 e confere o resultado no 790. Só reutiliza o estado para edições validadas com layout compatível. Outras alterações reiniciam o jogo. Em 43 observações, as leituras coincidiram com os controles de dez ISOs iniciadas do zero.'],
        ['Emotion Engine','O perfil experimental usa o intérprete do EE e muda o custo das instruções. O ajuste vai de 100% a 8000%.'],
        ['Graphics Synthesizer','O perfil acelera as transferências DMA de comandos GIF ao GS, inclusive em MFIFO. A velocidade de rasterização permanece a mesma.'],
        ['Tracer GIF','Em 14 pares de execuções, o tracer mediu comandos GIF e chamadas de desenho. Até o VSync 340, contou 157 desenhos no perfil padrão, 15.703 com EE a 8000% e 15.925 com EE e DMA GIF a 8000%. São contagens durante o boot, sem equivalência direta em FPS.'],
        ['Memória','O EE pode acessar 32 ou 256 MiB de dados lineares. A sonda gravou e leu 56 marcadores nas sete faixas extras, sem erro. DMA e IOP preservam o alcance original. A restauração de estados expandidos ainda precisa de validação em jogo.'],
        ['DVD','Com leitura e busca aceleradas juntas, o primeiro desenho do GS apareceu no campo 156 a 1×, no 55 a 4× e no 31 a 16×. A primeira busca passou de 1.105.920 para 69.120 ciclos do IOP. Duas partidas por perfil repetiram os resultados.'],
        ['Capacidade','O leitor aceita até 2.298.496 setores vezes o fator escolhido, com teto de 16.580.608 setores. Os fatores de 8× a 16× chegam ao mesmo teto. O formato dos volumes e o tamanho real da ISO continuam valendo.'],
        ['Cartão','Leitura, escrita e apagamento têm ajustes de 1× a 16× no tempo de DMA11 do SIO2. A capacidade do cartão permanece igual.']
      ],
      evidence:'A prova Code usa o PCSX2 de referência. Os ensaios de hardware usam outra compilação experimental. O primeiro desenho pode ocorrer antes do menu. Os testes de cartão e capacidade cobrem o código, sem validação em jogo.'
    },
    dc: {
      label:'SH-4, PowerVR, GD-ROM e VMU', read:'GD-ROM e VMU 1–16×', write:'VMU 1–16×',
      cpu:'SH-4 100–8000%', gpu:'PowerVR 100–8000%', ram:'16 ou 256 MiB', capacity:'GDI até 16×',
      settings:[
        ['Code no Demo Disc','O multiplicador em C# passa de 3 para 5. Cada versão percorre o menu duas vezes com os mesmos comandos. No quadro 450, a tela mostra a atualização 14 com resultados 43 e 71. A memória já registra a atualização 16 com resultados 49 e 81.'],
        ['Iteração local','Duas séries de 14 edições após o aquecimento deram medianas de 0,88 s e 1,51 s até o ELF. Até conferir o quadro 450, foram 1,55 s e 2,81 s. A imagem, o resultado e os 28 registradores das prévias coincidiram com os controles iniciados do zero para os dez executáveis distintos.'],
        ['Prévia rápida','O Flycast guarda o menu no quadro 365 para dois layouts do executável. Em cada série, 12 pedidos reutilizaram o menu, um criou o segundo estado e um exigiu novo boot. Esse último levou 5,49 s e 7,01 s.'],
        ['SH-4','O interpretador ajusta o custo das instruções de 100% a 8000%. Com SH-4 e PowerVR a 8000% e RAM de 256 MiB, o Replay chegou à interrupção de vídeo 360 com 349 conclusões de renderização. O perfil padrão registrou 75.'],
        ['PowerVR','O ajuste independente reduz a espera programada pelo fim da renderização de 1.500.000 para 18.750 ciclos a 8000%. Ele não mede quanto tempo o computador leva para desenhar.'],
        ['Tracer gráfico','No perfil padrão, o tracer registrou 46.530 blocos de 32 bytes enviados ao Tile Accelerator em 360 interrupções de vídeo. Duas partidas repetiram os mesmos blocos. Com os dois ajustes a 8000% e a RAM expandida, foram 218.560 blocos.'],
        ['RAM','Os 16 MiB nativos continuam acessíveis. No modo de 256 MiB, a CPU acessa mais 15 bancos de 16 MiB. A cena Code escreveu e releu 120 marcadores sem erro. A expansão requer boot novo e bloqueia salvar e carregar o estado do emulador.'],
        ['GD-ROM','A leitura por DMA aceita fatores de 1× a 16×. A busca depende do modo estrito do Flycast. Nas imagens GDI, a área de alta densidade pode crescer até 16× com dados reais em faixas menores que 2 GiB cada.'],
        ['VMU','Leitura e escrita em blocos têm ajustes separados de 1× a 16×. O cartão mantém 128 KiB.']
      ],
      evidence:'A prova Code usa o Flycast original da harness e quatro boots. Os ajustes de hardware usam um build experimental. CPU, PowerVR e RAM passaram em dez pares de execuções do Demo Disc. Os ajustes de GD-ROM e VMU passaram em testes isolados e ainda precisam de medição no jogo.'
    },
    n64: {
      label:'CPU, RSP, RDP e cartucho', read:'Cartucho 1–16×', capacity:'64 MiB a 2 GiB',
      cpu:'100–8000%', gpu:'RSP e RDP 100–8000%', ram:'8 ou 256 MiB',
      settings:[
        ['Code no Demo Disc','A e B percorrem o mesmo menu duas vezes cada. A única edição em C# troca o multiplicador de 3 para 5. A última imagem mostra 42 atualizações e resultados 127 e 211. No mesmo quadro, a memória já registra a atualização 43 e os resultados 130 e 216.'],
        ['Iteração local','Em 14 edições após o aquecimento, a mediana foi de 0,63 s até a ROM e 1,58 s até conferir a cena no quadro 20. As dez ROMs distintas reproduziram a mesma imagem e os 35 registradores de suas prévias ao iniciar do zero. A prova Code usa compilações completas.'],
        ['Prévia rápida','O emulador volta ao menu no quadro 7 e aplica até 256 bytes de alterações compatíveis no módulo Harness. As 13 prévias desse tipo levaram até 1,85 s. Uma mudança de layout exigiu novo boot e levou 4,65 s.'],
        ['CPU','De 100% a 8000% no custo das instruções do R4300. No teste combinado, o jogo iniciou a 100% e mudou para 8000% na interrupção de vídeo 200.'],
        ['RSP e RDP','Os ajustes de 100% a 8000% são independentes. O RSP reduz as esperas de DMA e retomada. O RDP padrão sinaliza a conclusão imediatamente. Com uma espera simulada de 4.000 ticks em SyncFull, o ajuste do RDP a 8000% reduziu essa espera para 50 ticks.'],
        ['Tracer gráfico','Em 210 interrupções de vídeo, o perfil padrão registrou 4.447 chamadas do RSP e 74.954 comandos em 507 listas do RDP. Com 256 MiB, a imagem final e os comandos permaneceram idênticos aos de 8 MiB.'],
        ['RAM','O modo de 256 MiB mantém 8 MiB nativos e oferece 31 bancos extras de 8 MiB pela CPU. O jogo escreveu e releu 248 marcadores. Esse modo exige novo boot e desativa salvar e restaurar o estado do emulador.'],
        ['Cartucho','De 64 MiB a 2 GiB, com até 32 bancos de 64 MiB. O primeiro guarda o programa original. Os demais podem conter música, cenas e outros arquivos de streaming.'],
        ['Streaming no jogo','O Demo Disc iniciou em um cartucho esparso de 2 GiB. A cena conferiu 159.769 bytes em 64 leituras, atravessou as 31 divisões entre bancos e leu o último byte em 0x7fffffff.'],
        ['DMA direto','A 1×, ler os blocos alinhados de 4 KiB direto na memória reduziu a contagem de 538.598 para 356.690 ticks do processador emulado. O jogo gastou 33,8% menos tempo nas chamadas de leitura.'],
        ['Leitura PI','O ajuste de 1× a 16× reduz o custo da transferência no emulador. Com DMA direto, 4× a 16× empataram em 354.024 ticks, uma redução de 0,75% em relação a 1×. Com o buffer de 1 KiB, o tempo ficou igual nas 16 velocidades.']
      ],
      evidence:'Ensaios experimentais no Mupen64Plus modificado. Cada um dos sete perfis de CPU, gráficos e RAM repetiu a imagem e os comandos RDP em dois boots até o quadro 210. Os percentuais ajustam tempos emulados. No teste separado do cartucho, as duas rotinas devolveram os mesmos dados nas 16 velocidades. A imagem esparsa ficava em memória, portanto o ensaio não mede o SSD.'
    },
    ps1: {
      label:'GPU, CD e cartão', read:'CD e cartão 1–16×', write:'Cartão 1–16×', cpu:'100–8000%', gpu:'100–8000%', ram:'2, 8 ou 256 MiB',
      settings:[
        ['CPU','De 100% a 8000% na emissão de instruções do R3000A. As esperas de memória, o GTE e os periféricos mantêm seus tempos.'],
        ['GPU','De 100% a 8000% no processamento dos comandos gráficos. No teste de preenchimento de 64 × 16 pixels, o sinal de GPU livre passou de 160 para 2 ciclos. A contagem de vídeo permaneceu igual em PAL e NTSC.'],
        ['Tracer de GPU','No Demo Disc, o tracer registrou 333.087 palavras da CPU e do DMA e 71.881 despachos de desenho em 1.200 quadros, sem perdas. Duas execuções repetiram os mesmos comandos e despachos até o quadro 900.'],
        ['Clock após o boot','No tracer, a CPU pode iniciar a 100% e mudar de velocidade em um quadro escolhido. Com 256 MiB, GPU a 8000% e CD e cartão a 16×, a cena A chegou a 1.200 quadros ao acelerar a CPU para 8000% no quadro 331. Ativar no quadro 326 interrompeu os desenhos.'],
        ['RAM','2, 8 ou 256 MiB. No perfil de 256 MiB, o jogo pode reservar 240 MiB para streaming pela CPU. O DMA continua usando buffers na memória baixa.'],
        ['Save com 256 MiB','O Demo Disc recuperou os marcadores dos 127 bancos extras na mesma sessão. A VRAM coincidiu ao restaurar e após repetir 24 quadros, com CPU a 100% e GPU a 8000%.'],
        ...io('CD de dados','Cartão de memória'),
        ['Áudio','Os modos CD-DA e XA mantêm a cadência original. O CD permite somente leitura.'],
        ['Iteração local','Em nove edições de C# na cena direta, a mediana do salvamento ao disco pronto caiu de 1,348 s para 0,849 s. Desfazer levou 74 ms. Com o monitor aberto e outra gravação em paralelo, 12 recompilações com pré-carga do CD levaram 3,19 s na mediana até o quadro 900, incluindo uma partida nova.'],
        ['Code via MCP','O servidor do PS1 volta ao início e reaplica os comandos gravados no menu do Demo Disc. Ao mudar o ganho de 3 para 5, a RAM divergiu no quadro 636, os registradores no 2962 e a imagem no 3230. No quadro 3300, a tela mostrou 130 em A e 196 em B. O texto do HUD em memória estava duas atualizações à frente, com 136 e 206.']
      ],
      evidence:'Com prioridade para a pausa do leitor, o tracer chegou ao quadro 900 em todas as velocidades de leitura de 2× a 16×. Com leitura e busca a 16×, o primeiro quadro com pelo menos 90 comandos de desenho passou de 828 para 564. As taxas efetivas de leitura e de quadros ainda precisam ser medidas.'
    },
    xbox: {
      label:'x86, NV2A, DVD e HD', read:'DVD e HD 1–16×', write:'HD 1–16×', capacity:'XISO de 2 GiB testada',
      cpu:'x86 100–8000%', gpu:'PTIMER 100–8000%', ram:'64 MiB confirmados, 128 MiB no host',
      settings:[
        ['Salvar e restaurar','Duas cargas na mesma sessão voltaram ao quadro 2944. Os quadros 3004 e 3124 coincidiram nos 64 MiB de RAM. Uma nova sessão recusou o estado antigo.'],
        ['Replay','Os 16 botões e suas liberações foram registrados e repetidos em outro processo. As 33 observações de estado e as 415 imagens coincidiram. Trocar o botão ou atrasá-lo mudou o resultado.'],
        ['Timeline','Foram 11 saltos entre os quadros 0 e 72, com checkpoints a cada 24 quadros. A revisão comparou os 64 MiB de RAM, registradores, estado da cena e imagens. O teste exige o xemu 0028 r2, que corrige uma interrupção duplicada da GPU ao restaurar o estado.'],
        ['Code no Demo Disc','Quatro partidas passaram em 43 verificações. A imagem mostra os resultados 286 e 476 na atualização 95. A memória já registra 292 e 486 na atualização 97.'],
        ['Iteração C#','Após o aquecimento, a mediana de 12 edições foi 1,02 s até a XISO e 3,70 s até o resultado. No segundo ensaio, com a base compactada, a preparação levou 21 s e o primeiro resultado levou mais 99 s.'],
        ['Prévia rápida','O teste permite mudar o ganho e a posição na tela ou trocar a soma por subtração nos trechos validados. Os 22 resultados de cinco programas coincidiram com partidas independentes em registradores, estado da cena e pixels.'],
        ['CPU e tracer NV2A','A 800%, o primeiro desenho ocorreu no quadro 6, ante o 41 a 100%. O tracer conta comandos e desenhos desde a inicialização, inclusive antes de a cena aparecer.'],
        ['Relógio da GPU','O contador PTIMER lido pelo programa respondeu ao ajuste de 8000% com uma razão de 80× em dois pares de partidas. O teste não mede a velocidade de rasterização.'],
        ['RAM','O host aceita 64 ou 128 MiB. Com o firmware 4627, o kernel informou 64 MiB em ambos os perfis. O jogo não confirmou acesso a 128 MiB.'],
        ['DVD e HD','O modelo controla a leitura e a busca no DVD, além da leitura e escrita no HD. As esperas foram verificadas com relógio simulado. Ainda falta medir a taxa de transferência durante o jogo.'],
        ['Tamanho da imagem','A expansão de uma XISO de 2 GiB foi conferida até o último byte. O conteúdo extra é lido pelo endereço dos setores. Ele não recebe uma entrada no diretório do disco.']
      ],
      evidence:'Os ensaios usam perfis experimentais de xemu, separados do ranking. Os tempos de iteração foram medidos localmente com controle independente por versão.'
    },
    windows: {
      label:'Player DirectX 11',
      settings:[
        ['Build compatível','O player de Windows precisa ter o protocolo de controle por pipes. Uma build anterior precisa ser recompilada.'],
        ['Execução isolada','O player começa pausado no quadro 0, sem som. A harness envia as teclas e as coordenadas do ponteiro diretamente à instância de teste.'],
        ['Passos e captura','No teste de animação, a cena terminou de carregar no quadro 11. Um avanço de 24 quadros parou no 35. A captura lê o quadro interno do DirectX 11 e grava um BMP.'],
        ['Histórico e ramificações','A harness grava entradas e confere os quadros ao repetir a rota em outro processo. O player original fica pausado até a conferência terminar. Na animação esquelética, nove quadros coincidiram e uma tecla diferente abriu outro ramo.'],
        ['Inspeção de entidades','Com o player pausado, dá para consultar ou editar a posição de uma entidade. A nova posição foi reproduzida em outro processo.'],
        ['Tracer Direct3D 11','O tracer mede cada etapa do quadro. No desenho do quadro 21, contou 768 vértices de entrada, 256 primitivas e 74.522 execuções do pixel shader. Nos quadros 25 a 28, a animação ficou imóvel e a GPU continuou processando 256 primitivas por quadro. As consultas medem atividade, sem cronometrar a GPU.'],
        ['Comparação de builds','A mesma sequência de teclado e ponteiro pode rodar em outra build da cena. O relatório indica o primeiro quadro diferente e quais campos mudaram.'],
        ['Code pelo menu','Após alinhar a imagem inicial e repetir quatro eventos de teclado, o controle A reproduziu os 61 quadros. A build B mudou a partir do passo 15. Na atualização 45, os textos da cena mostraram 136 em A e 226 em B.'],
        ['Parada por texto','O comando until acompanha o número exibido em um texto ativo da cena. Na atualização 45, A e B pararam no passo 60 da gravação, nos quadros 82 e 83 dos respectivos processos. A repetição conferiu as duas imagens finais.'],
        ['Recompilação do jogo','Com o módulo isolado e o núcleo em cache, recompilar e vincular o código nativo levou 7,65 e 7,61 s, contra 27,51 s na unidade única. A conversão de C# levou cerca de 3 s à parte.']
      ],
      evidence:'Passaram nove testes de controle e dois do tracer no player atualizado. O histórico reconstrói a sessão pelas entradas. Ainda falta salvar e restaurar toda a memória do processo.'
    },
    x360: {
      label:'DVD e HD', read:'DVD e HD 1–16×', write:'HD 1–16×', capacity:'DVD até 64 GiB e HD até 4 TiB informados',
      settings:[...io('DVD'),
        ['Busca no HD','A duração de referência pode variar de 0 a 1 segundo. O multiplicador de 1× a 16× divide essa espera.'],
        ['Capacidade','O perfil informa ao jogo o tamanho virtual de cada volume. O espaço livre continua limitado pelo armazenamento disponível no computador.'],
        ['Origem dos dados','O Xenia trata XISO como disco e XEX instalado como HD. Um recurso já carregado em RAM não gera tráfego de leitura.'],
        ['Pausa e retomada','Na partida aprovada, a primeira mudança de imagem após retomar levou 200 ms na abertura, 146 ms no menu e 92 ms na cena. A auditoria conferiu 24 amostras de 512 MiB. O maior atraso de captura foi de 4,005 ms.'],
        ['Avanço de quadros','Em quatro partidas, dez passos de um quadro e um passo de dez chegaram ao quadro 11 com os mesmos 512 MiB de RAM e 56 campos de CPU. A prova conferiu 49 amostras. No Cube Test, um avanço de 600 quadros levou o contador de atualizações de 213 a 813.'],
        ['Compilação em C#','Com o menu e a cena Code incluídos, as três edições geraram XEX em 5,28 s, 1,79 s e 1,67 s após 54,57 s de preparação nativa. Mudar o ganho de 3 para 5 alterou duas instruções PowerPC. Voltar a 3 reproduziu o primeiro arquivo inteiro. A medição termina na verificação do executável.'],
        ['Code no Xenia','Três inicializações independentes repetiram a rota pelo menu. No quadro 360, o jogo calculou 394 com ganho 3, 656 com ganho 5 e 394 ao restaurar o código. Os quadros 360 e 361 da última execução repetiram as imagens da primeira.'],
        ['Timeline de desenvolvimento','A repetição pelas entradas conferiu a imagem e os registradores em seis paradas. Voltar ao quadro 364 com cima pressionado levou 127,96 s desde a inicialização. Trocar para esquerda por quatro quadros mudou a imagem do 368 e manteve o resultado 418. A busca refaz a rota desde o começo.'],
        ['Tracer Xenos','Em 361 quadros da build A, o Xenia processou 27.123 pacotes PM4 do tipo 3 e registrou 10.196 desenhos. O menu teve 29 desenhos no quadro 60 e a cena Code teve 10 no 360. As três imagens de controle coincidiram com as da execução sem o tracer.'],
        ['Relógio',host]
      ],
      evidence:'O modelo de mídia passou nos testes de filas, posições e capacidade. Falta medir os cinco controles de I/O no jogo emulado.'
    },
    ps3: {
      label:'PPU, RSX, Blu-ray e HD', read:'Blu-ray e HD 1–16×', write:'HD 1–16×',
      cpu:'40–320 ticks por leitura de tempo', gpu:'Grade de 30–120 Hz', ram:'Redução de até 64 MiB', capacity:'Até 800 GB de conteúdo declarado',
      settings:[
        ['Iteração local em C#','Em três edições do Demo Disc, o executável ficou pronto em 1,98 a 2,27 s. Com o interpretador, o ciclo completo levou de 20,49 a 22,13 s. Na atualização 99 o resultado passou de 298 a 496 e voltou a 298.'],
        ['Depuração da cena Code','O monitor lê registradores da PPU, compara quadros e para quando um valor de memória muda. Ao editar o contador para 100 e avançar uma atualização, o jogo mostrou 304 na build A e 506 na B.'],
        ['Controle digital','O jogo reconheceu os 16 botões e suas liberações. A conferência usou 35 paradas e repetiu a rota até o quadro 278 em outra partida.'],
        ['Repetição no Cube Test','Em quatro partidas, a harness comparou memória, vídeo da máquina virtual e registradores nos quadros 1, 125, 260 e 280. As entradas equivalentes produziram os mesmos valores. Sem Cross, o jogo ficou no menu e as duas últimas amostras mudaram.'],
        ['Comparação em paralelo','Duas instâncias chegaram à cena Code em 27 s com o preparo local. Com as duas builds prontas, alterar o contador, avançar um quadro e conferir os resultados levou 235 ms na mediana de 12 edições.'],
        ['Parada condicional','O monitor pode parar quando o contador, o resultado ou um registrador da PPU atender a uma condição. No teste, avançou três quadros em 394 ms até encontrar o resultado 313. A leitura ocorre a cada quadro e pode perder mudanças entre duas apresentações.'],
        ['Dois ramos ativos','Duas instâncias pausadas permitem trocar de ramo sem repetir a rota. Na build B, esquerda e direita produziram imagens diferentes com o mesmo resultado no quadro 198. A mediana de 12 trocas foi de 385 ms após abrir os ambientes em 11,8 s e chegar a Code em mais 32,3 s. Fechar uma instância encerra o ramo.'],
        ['Histórico local','Consultar um quadro registrado levou menos de 1 ms. Reposicionar o jogo exige repetir entradas. Com outras compilações em andamento, voltar do quadro 200 ao 127 levou 119 s.'],
        ['Restauração no servidor','O controlador experimental mantém a partida pausada enquanto outra instância refaz a rota e confere a PPU, a RAM e o vídeo. As quatro restaurações levaram de 8,56 a 29,13 s. O estado também coincidiu após mais dez quadros.'],
        ['Retomar em outra sessão','Um arquivo de 1.002 bytes guardou o roteiro e os hashes do Cube Test. A nova sessão reconstruiu o quadro 260, avançou até o 270 e reproduziu o estado das duas paradas. Com o cache LLVM frio, o segundo ensaio completo levou 243 s.'],
        ['Timeline do Cube Test','Oito saltos incluíram a troca entre o cubo e o menu no mesmo quadro 260. O controlador voltou ao ramo original no quadro 280 e avançou ao 281. Os pontos salvos contêm entradas e hashes, sem uma cópia integral da máquina.'],
        ['Relógios virtuais','O perfil ajusta o avanço do relógio por leitura da PPU, o custo de cada palavra de comando RSX e a grade de apresentação. A frequência física do hardware permanece igual.'],
        ['Tracer RSX','Em três execuções de 260 quadros, cada rodada registrou 493.683 palavras de comando e 2.451 chamadas de desenho.'],
        ['Memória','A memória de usuário LV2 caiu de 209 para 193 MiB no teste combinado. A redução de memória de vídeo foi validada apenas no teste isolado.'],
        ...io('Blu-ray'),
        ['Capacidade','Antes de iniciar, a harness soma os arquivos em setores de 2.048 bytes e testa limites de 1× a 16× sobre 50 GB. Esse teste mede o conteúdo da pasta e não muda o tamanho do HD emulado.'],
        ['Relógio de I/O',host]
      ],
      evidence:'O Demo Disc leu os dados pela pasta do aplicativo. As taxas de Blu-ray e HD ainda exigem uma execução com tráfego nesses canais. A medição de C# é independente da prova de Code.'
    },
    gamecube: {
      label:'Gekko, Flipper, disco e cartão', read:'Disco e cartão 1–16×', write:'Cartão 1–16×',
      cpu:'Gekko 100–8000%', gpu:'Flipper 100–8000%', ram:'24 ou 256 MiB', capacity:'GCM até 16 GiB no leitor',
      settings:[
        ['Code no Demo Disc','O ganho em C# muda de 3 para 5. Cada versão percorreu o menu duas vezes. A primeira diferença visual apareceu no passo 118. No passo 180, a tela mostrava a atualização 62 com resultados 187 e 311. Na memória, a atualização 63 já tinha produzido 190 e 316.'],
        ['Iteração local','Em duas séries de 14 edições após a primeira execução, as medianas até o disco foram 0,735 s e 0,742 s. Até a leitura do resultado no passo 126, foram 1,692 s e 1,664 s. A imagem, os 38 registradores e os dados da cena coincidiram com as partidas do zero nos dez discos distintos.'],
        ['Prévia rápida','Em cada série, 13 edições reutilizaram o estado do passo 116. A mais lenta levou 2,74 s. Dobrar o avanço do contador exigiu abrir um segundo disco em 6,78 s e 9,54 s. Repetir essa edição com o segundo estado pronto levou 1,83 s e 1,71 s.'],
        ['Gekko e Flipper','Os dois controles independentes ajustam o orçamento da CPU e os créditos de processamento da fila gráfica. A 8000%, os créditos por concessão aumentaram 80 vezes. A espera mínima do processador de pixels permaneceu em 500 ciclos neste teste.'],
        ['Tracer GX','Até o campo de vídeo 70, o Replay repetiu 51.593 comandos, 4.454 chamadas de desenho e 17.924 vértices. Os 28 testes deram as mesmas imagens nos passos 40, 55 e 70.'],
        ['Memória','A MEM1 de 24 MiB permanece disponível. No perfil de 256 MiB, uma janela de 16 KiB dá acesso a mais 29 bancos de 8 MiB. Durante a inicialização, a sonda gravou e releu 232 marcadores sem erro. Ainda falta validar os estados salvos com a expansão.'],
        ['Disco','Com leitura e busca aceleradas juntas, o primeiro desenho GX apareceu no campo 35 a 1×, no 25 a 4× e no 23 a 16×. Duas partidas por perfil confirmaram o resultado.'],
        ['Capacidade','O leitor pode ampliar o limite do miniDVD em até 16×, respeitando o tamanho real da imagem e o teto de 16 GiB do endereçamento. O empacotador ainda exige que cada arquivo comece abaixo de 4 GiB.'],
        ['Cartão','Leitura e escrita têm ajustes separados de 1× a 16× para as esperas no Dolphin. Falta medir o efeito no jogo.']
      ],
      evidence:'A prova Code usa o Dolphin de referência com o perfil 2D do Demo Disc. Os testes de hardware usam outra compilação experimental do Dolphin. O avanço do primeiro desenho mede a inicialização, sem indicar taxa do SSD ou ganho de FPS.'
    },
    wii: {
      label:'CPU e memória',cpu:'100–500%',ram:'MEM1 até 64 MiB · MEM2 até 128 MiB',
      settings:[['CPU','O perfil do Dolphin aceita de 100% a 500%.'],['MEM1','De 24 a 64 MiB.'],['MEM2','De 64 a 128 MiB, independente da MEM1.']],
      evidence:'Perfil experimental do Dolphin. A configuração precisa ser confirmada na sessão de teste.'
    },
    '3ds': {
      label:'CPU do New 3DS',cpu:'100–400%',ram:'256 MiB fixos',
      settings:[['CPU','De 100% a 400%, em passos de 25 pontos percentuais.'],['FCRAM','O perfil usa o modelo New 3DS com 256 MiB fixos. O adaptador não permite escolher outro tamanho para esse modelo.']],
      evidence:'O controle foi testado em um modelo do adaptador. Falta a validação integrada com o Azahar.'
    }
  };
  return id => ({media:media[id] || 'Sem registro',...profiles[id]});
})();
