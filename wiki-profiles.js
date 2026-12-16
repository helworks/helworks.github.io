// Adapter-specific experiments are deliberately independent of the proof catalog.
window.HelworksWikiProfiles = (() => {
  const media = {
    ps1:'PS-X EXE · BIN/CUE', ps2:'Instalação · ISO', ps3:'SELF', psp:'Pasta de jogo', psvita:'Cartão do Vita',
    n64:'Cartucho Z64', gamecube:'Pasta de instalação', wii:'Pasta de instalação', wiiu:'Pasta de instalação',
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
    n64: {
      label:'Cartucho de 2 GiB', read:'Cartucho 1–16×', capacity:'64 MiB a 2 GiB',
      settings:[
        ['Cartucho','De 64 MiB a 2 GiB, com até 32 bancos de 64 MiB. O primeiro guarda o programa original. Os demais podem conter música, cenas e outros arquivos de streaming.'],
        ['Leitura PI','O ajuste de 1× a 16× altera o tempo das transferências por DMA. O jogo pode ler por endereço, banco ou região.'],
        ['Último byte','O teste chegou ao endereço 0x7fffffff em uma imagem de 2.147.483.648 bytes. Com uma ROM de 2,33 MiB e dados de teste no final, o arquivo esparso ocupou 2,44 MiB no SSD.']
      ],
      evidence:'O controlador PI passou pelos 32 bancos nas 16 velocidades. O cartucho estendido exige versões modificadas do host e do núcleo do Mupen64Plus. Falta validar o boot e o streaming dentro do jogo.'
    },
    ps1: {
      label:'CD e cartão', read:'CD e cartão 1–16×', write:'Cartão 1–16×', cpu:'100–200%', ram:'2 ou 8 MiB',
      settings:[
        ['CPU e RAM','O perfil altera a emissão de instruções do R3000A entre 100% e 200%. A memória pode ter 2 ou 8 MiB.'],
        ...io('CD de dados','Cartão de memória'),
        ['Áudio','Os modos CD-DA e XA mantêm a cadência original. O CD permite somente leitura.'],
        ['Iteração de código','Em um ensaio local do Demo Disc, oito edições levaram uma mediana de 1,945 s do salvamento à entrega da imagem. A primeira compilação ficou fora da medição.']
      ],
      evidence:'Foram testadas 65.536 combinações de I/O e 256 combinações do cartão. A taxa no jogo ainda precisa ser medida com o Mednafen recompilado.'
    },
    xbox: {
      label:'DVD e HD', read:'DVD e HD 1–16×', write:'HD 1–16×', capacity:'XISO de 2 GiB testada',
      settings:[...io('DVD'),['Tamanho da imagem','A expansão de uma XISO de 2 GiB foi conferida até o último byte. O conteúdo extra é lido pelo endereço dos setores. Ele não recebe uma entrada no diretório do disco.'],['Relógio',host]],
      evidence:'O modelo de I/O do xemu foi testado isoladamente. A medição de streaming no jogo ainda está pendente.'
    },
    x360: {
      label:'DVD e HD', read:'DVD e HD 1–16×', write:'HD 1–16×', capacity:'XISO ou arquivo de dados',
      settings:[...io('DVD'),['Origem dos dados','O Xenia trata XISO como disco e XEX instalado como HD. Um recurso já carregado em RAM não gera tráfego de leitura.'],['Relógio',host]],
      evidence:'Os testes do componente de I/O cobriram os quatro controles, as filas e os contadores. Falta medir com o Xenia completo.'
    },
    ps3: {
      label:'Blu-ray e HD', read:'Blu-ray e HD 1–16×', write:'HD 1–16×', capacity:'Arquivo de dados',
      settings:[...io('Blu-ray'),['Instalação','Uma instalação com SELF pode usar um arquivo de streaming separado. O tamanho desse arquivo não altera a capacidade do HD emulado.'],['Relógio',host]],
      evidence:'O componente do RPCS3 foi testado por chamada de sistema. A confirmação em sessão e as taxas de leitura no jogo estão pendentes.'
    },
    gamecube: {
      label:'CPU e memória', cpu:'100–500%',ram:'MEM1 de 24 a 64 MiB',
      settings:[['CPU','O perfil do Dolphin aceita de 100% a 500%.'],['MEM1','A configuração original tem 24 MiB. O perfil aceita até 64 MiB.']],
      evidence:'Perfil experimental do Dolphin. A configuração precisa ser confirmada na sessão de teste.'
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
