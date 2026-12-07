(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const dictionary = {
    pt: {
      documentTitle: 'Demo Disc · Galeria · Helworks', lightTheme: 'Ativar tema claro', darkTheme: 'Ativar tema escuro',
      skip: 'Ir para as imagens', home: 'Helworks, início', navigation: 'Principal', tracker: 'Demo Disc Tracker', gallery: 'Galeria',
      eyebrow: 'HELWORKS / DEMO DISC', title: 'Capturas do\nDemo Disc',
      intro: 'Imagens do Demo Disc por plataforma. Abra um frame para ver a origem, os hashes e o que ele documenta.',
      historical: 'Frames de vídeos históricos, referências de backbuffer e capturas novas de canvas. Bugs e falhas visíveis fazem parte do registro.',
      platforms: 'Plataformas', filterPlatforms: 'Filtrar plataforma', notScore: 'Ter uma imagem no acervo não atribui um score de compatibilidade.',
      allScenes: 'Todas as cenas', searchLabel: 'Buscar cena ou arquivo', searchPlaceholder: 'Buscar cena ou arquivo…', clearSearch: 'Limpar busca',
      loading: 'Carregando o acervo…', errorTitle: 'Não foi possível carregar o acervo.', errorBody: 'O catálogo está indisponível ou contém dados inválidos. Tente novamente.', retry: 'Tentar novamente',
      emptyTitle: 'Nenhuma imagem encontrada.', emptyBody: 'Tente outra cena ou veja todas as plataformas.', reset: 'Limpar filtros',
      gapsEyebrow: 'ACERVO EM CONSTRUÇÃO', gapsTitle: 'Imagens que ainda faltam', gapsIntro: 'Sem imagem disponível não significa que a plataforma não funciona. A lacuna abaixo é sobre documentação visual.',
      methodTitle: 'O que estas imagens mostram', methodBody: 'Cada imagem documenta um instante de uma execução. Ela pode mostrar uma cena, uma falha ou um estado intermediário; não comprova sozinha navegação, áudio, estabilidade ou a conclusão de um teste.',
      dateWarning: 'A modificação do arquivo-fonte não é a data da captura. Datas de captura e versões do runtime só aparecem quando foram registradas.',
      download: 'Consultar catálogo e proveniência em JSON', footer: 'Demo Disc · Acervo visual documentado', top: 'Voltar ao início', previous: 'Imagem anterior', next: 'Próxima imagem',
      zoom: 'Ver tamanho original', fit: 'Ajustar imagem à janela', close: 'Fechar imagem', imageUnavailable: 'A imagem está indisponível. O registro de origem permanece abaixo.', openImage: 'Abrir arquivo da imagem',
      all: 'Todas as plataformas', image: 'imagem', images: 'imagens', platform: 'plataforma', platformPlural: 'plataformas', noImages: 'Sem imagens', frame: 'Frame histórico',
      linked: 'Recibo vinculado', unlinked: 'Sem recibo vinculado', unknown: 'Não registrado', source: 'Arquivo-fonte', dimensions: 'Dimensões da imagem',
      sourceDate: 'Modificação do arquivo-fonte (UTC)', originalDate: 'Data da captura original', framePosition: 'Posição no vídeo', duration: 'Duração do vídeo', runtime: 'Versão do runtime',
      review: 'Revisão da imagem', reviewed: 'Contact sheet revisada', pending: 'Revisão pendente', scope: 'Escopo do registro', receipt: 'Vínculo com recibo',
      rendering: 'Piloto de renderização', menu: 'Menu', fullDisc: 'Demo Disc', imageHash: 'SHA-256 da imagem', sourceHash: 'SHA-256 do artefato-fonte', copy: 'Copiar', copied: 'Hash copiado.',
      copyFailed: 'Não foi possível copiar. O hash foi selecionado; use Ctrl+C ou o comando de copiar do dispositivo.',
      historicalNote: 'Frame de um vídeo histórico. Falhas visíveis foram preservadas; isto não é uma nova execução nem uma certificação de compatibilidade.',
      noGapReason: 'Não foi localizada uma imagem com proveniência suficiente neste acervo.', dataPrepared: 'Catálogo preparado em', preparedNote: 'data de organização do acervo, não da captura original',
      view: 'Abrir', sourceNote: 'Anotação da fonte', incomplete: 'Registro incompleto: consulte o catálogo JSON.', observedFailure: 'Falha observada', olderTracer: 'Piloto histórico de ray tracing', longSession: 'Gravação de sessão longa', menuRecording: 'Gravação de menu',
      canvas: 'Captura nova de canvas', backbuffer: 'Backbuffer histórico', diagnostic: 'Captura diagnóstica', sceneCapture: 'Captura de cena', visualReview: 'Revisão visual', kind: 'Tipo de imagem', environment: 'Ambiente', artifact: 'Artefato-fonte',
      canvasNote: 'Captura nova do canvas de um pacote histórico. Não é uma repetição da suíte anterior; o hash do artefato-fonte identifica o WASM, e o hash da imagem identifica o PNG.',
      backbufferNote: 'Referência histórica do backbuffer. Não representa uma nova execução do build atual. Estados diagnósticos e imagens incompletas são indicados nas notas.',
      missingRuntime: 'Runtime indisponível para uma nova captura nesta edição.', unavailableBinary: 'Binário ou pacote executável não localizado.',
    },
    en: {
      documentTitle: 'Demo Disc · Gallery · Helworks', lightTheme: 'Use light theme', darkTheme: 'Use dark theme',
      skip: 'Skip to images', home: 'Helworks home', navigation: 'Main navigation', tracker: 'Demo Disc Tracker', gallery: 'Gallery',
      eyebrow: 'HELWORKS / DEMO DISC', title: 'Demo Disc\ncaptures',
      intro: 'Demo Disc images by platform. Open a frame to see its source, hashes and what it documents.',
      historical: 'Historical video frames, backbuffer references and new canvas captures. Visible bugs and failures are part of the record.',
      platforms: 'Platforms', filterPlatforms: 'Filter by platform', notScore: 'An image in this archive does not assign a compatibility score.',
      allScenes: 'All scenes', searchLabel: 'Search scenes or files', searchPlaceholder: 'Search scenes or files…', clearSearch: 'Clear search',
      loading: 'Loading the archive…', errorTitle: 'The archive could not be loaded.', errorBody: 'The catalog is unavailable or contains invalid data. Please try again.', retry: 'Try again',
      emptyTitle: 'No images found.', emptyBody: 'Try another scene or view all platforms.', reset: 'Clear filters',
      gapsEyebrow: 'AN ARCHIVE IN PROGRESS', gapsTitle: 'Images still missing', gapsIntro: 'A missing image does not mean the platform does not work. These gaps concern visual documentation.',
      methodTitle: 'What these images show', methodBody: 'Each image documents a moment in a run. It may show a scene, a failure or an intermediate state; on its own it does not prove navigation, audio, stability or a completed test.',
      dateWarning: 'Source-file modification is not the capture date. Capture dates and runtime versions are shown only when recorded.',
      download: 'View the catalog and provenance as JSON', footer: 'Demo Disc · Documented visual archive', top: 'Back to top', previous: 'Previous image', next: 'Next image',
      zoom: 'View original size', fit: 'Fit image to window', close: 'Close image', imageUnavailable: 'The image is unavailable. Its source record remains below.', openImage: 'Open image file',
      all: 'All platforms', image: 'image', images: 'images', platform: 'platform', platformPlural: 'platforms', noImages: 'No images', frame: 'Historical frame',
      linked: 'Linked receipt', unlinked: 'No linked receipt', unknown: 'Not recorded', source: 'Source file', dimensions: 'Image dimensions',
      sourceDate: 'Source-file modification (UTC)', originalDate: 'Original capture date', framePosition: 'Position in video', duration: 'Video duration', runtime: 'Runtime version',
      review: 'Image review', reviewed: 'Contact sheet reviewed', pending: 'Review pending', scope: 'Record scope', receipt: 'Receipt link',
      rendering: 'Rendering pilot', menu: 'Menu', fullDisc: 'Demo Disc', imageHash: 'Image SHA-256', sourceHash: 'Source-artifact SHA-256', copy: 'Copy', copied: 'Hash copied.',
      copyFailed: 'Could not copy automatically. The hash is selected; use Ctrl+C or your device copy command.',
      historicalNote: 'A frame from a historical video. Visible failures have been preserved; this is not a new run or compatibility certification.',
      noGapReason: 'No image with sufficient provenance was found in this archive.', dataPrepared: 'Catalog prepared on', preparedNote: 'archive preparation date, not original capture date',
      view: 'Open', sourceNote: 'Source note', incomplete: 'Incomplete record: see the JSON catalog.', observedFailure: 'Observed failure', olderTracer: 'Historical ray-tracing pilot', longSession: 'Long-session recording', menuRecording: 'Menu recording',
      canvas: 'New canvas capture', backbuffer: 'Historical backbuffer', diagnostic: 'Diagnostic capture', sceneCapture: 'Scene capture', visualReview: 'Visually reviewed', kind: 'Image type', environment: 'Environment', artifact: 'Source artifact',
      canvasNote: 'A new canvas capture from a historical package. This does not repeat the earlier test suite; the source-artifact hash identifies the WASM and the image hash identifies the PNG.',
      backbufferNote: 'A historical backbuffer reference. It does not represent a new run of the current build. Diagnostic states and incomplete images are identified in the notes.',
      missingRuntime: 'A runtime is unavailable for a new capture in this edition.', unavailableBinary: 'No runnable binary or package was found.',
    },
    es: {
      documentTitle: 'Demo Disc · Galería · Helworks', lightTheme: 'Activar tema claro', darkTheme: 'Activar tema oscuro',
      skip: 'Ir a las imágenes', home: 'Helworks, inicio', navigation: 'Navegación principal', tracker: 'Demo Disc Tracker', gallery: 'Galería',
      eyebrow: 'HELWORKS / DEMO DISC', title: 'Capturas del\nDemo Disc',
      intro: 'Imágenes del Demo Disc por plataforma. Abre un frame para consultar su origen, los hashes y lo que documenta.',
      historical: 'Frames de vídeos históricos, referencias de backbuffer y nuevas capturas del canvas. Los errores y fallos visibles forman parte del registro.',
      platforms: 'Plataformas', filterPlatforms: 'Filtrar por plataforma', notScore: 'Tener una imagen en el archivo no asigna una puntuación de compatibilidad.',
      allScenes: 'Todas las escenas', searchLabel: 'Buscar escena o archivo', searchPlaceholder: 'Buscar escena o archivo…', clearSearch: 'Borrar búsqueda',
      loading: 'Cargando el archivo…', errorTitle: 'No se pudo cargar el archivo.', errorBody: 'El catálogo no está disponible o contiene datos no válidos. Inténtalo de nuevo.', retry: 'Reintentar',
      emptyTitle: 'No se encontraron imágenes.', emptyBody: 'Prueba otra escena o consulta todas las plataformas.', reset: 'Restablecer filtros',
      gapsEyebrow: 'ARCHIVO EN CONSTRUCCIÓN', gapsTitle: 'Imágenes que aún faltan', gapsIntro: 'Que no haya una imagen disponible no significa que la plataforma no funcione. Estas carencias se refieren a la documentación visual.',
      methodTitle: 'Qué muestran estas imágenes', methodBody: 'Cada imagen documenta un instante de una ejecución. Puede mostrar una escena, un fallo o un estado intermedio; por sí sola no demuestra navegación, audio, estabilidad ni la finalización de una prueba.',
      dateWarning: 'La modificación del archivo fuente no es la fecha de captura. Las fechas de captura y las versiones del runtime solo aparecen cuando se registraron.',
      download: 'Consultar el catálogo y la procedencia en JSON', footer: 'Demo Disc · Archivo visual documentado', top: 'Volver al inicio', previous: 'Imagen anterior', next: 'Imagen siguiente',
      zoom: 'Ver tamaño original', fit: 'Ajustar imagen a la ventana', close: 'Cerrar imagen', imageUnavailable: 'La imagen no está disponible. Su registro de origen permanece abajo.', openImage: 'Abrir archivo de imagen',
      all: 'Todas las plataformas', image: 'imagen', images: 'imágenes', platform: 'plataforma', platformPlural: 'plataformas', noImages: 'Sin imágenes', frame: 'Frame histórico',
      linked: 'Recibo vinculado', unlinked: 'Sin recibo vinculado', unknown: 'No registrado', source: 'Archivo fuente', dimensions: 'Dimensiones de la imagen',
      sourceDate: 'Modificación del archivo fuente (UTC)', originalDate: 'Fecha de la captura original', framePosition: 'Posición en el vídeo', duration: 'Duración del vídeo', runtime: 'Versión del runtime',
      review: 'Revisión de la imagen', reviewed: 'Hoja de contacto revisada', pending: 'Revisión pendiente', scope: 'Alcance del registro', receipt: 'Vínculo con recibo',
      rendering: 'Piloto de renderizado', menu: 'Menú', fullDisc: 'Demo Disc', imageHash: 'SHA-256 de la imagen', sourceHash: 'SHA-256 del artefacto fuente', copy: 'Copiar', copied: 'Hash copiado.',
      copyFailed: 'No se pudo copiar automáticamente. El hash está seleccionado; usa Ctrl+C o el comando de copia del dispositivo.',
      historicalNote: 'Frame de un vídeo histórico. Se conservaron los fallos visibles; no es una nueva ejecución ni una certificación de compatibilidad.',
      noGapReason: 'No se encontró una imagen con procedencia suficiente en este archivo.', dataPrepared: 'Catálogo preparado el', preparedNote: 'fecha de organización del archivo, no de la captura original',
      view: 'Abrir', sourceNote: 'Anotación de la fuente', incomplete: 'Registro incompleto: consulta el catálogo JSON.', observedFailure: 'Fallo observado', olderTracer: 'Piloto histórico de ray tracing', longSession: 'Grabación de sesión larga', menuRecording: 'Grabación del menú',
      canvas: 'Nueva captura del canvas', backbuffer: 'Backbuffer histórico', diagnostic: 'Captura diagnóstica', sceneCapture: 'Captura de escena', visualReview: 'Revisión visual', kind: 'Tipo de imagen', environment: 'Entorno', artifact: 'Artefacto fuente',
      canvasNote: 'Nueva captura del canvas de un paquete histórico. No repite la batería de pruebas anterior; el hash del artefacto fuente identifica el WASM y el hash de la imagen identifica el PNG.',
      backbufferNote: 'Referencia histórica del backbuffer. No representa una nueva ejecución del build actual. Los estados diagnósticos y las imágenes incompletas se indican en las notas.',
      missingRuntime: 'No hay un runtime disponible para una nueva captura en esta edición.', unavailableBinary: 'No se encontró un binario o paquete ejecutable.',
    },
  };
  const sourceTranslations = new Map([
    ['Referência histórica do back-buffer. Não representa uma nova execução do build atual.', 'Historical backbuffer reference. It does not represent a new run of the current build.'],
    ['Captura diagnóstica de overlay, não uma composição normal da cena.', 'Diagnostic overlay capture, not a normal scene composition.'],
    ['Ray tracer no estado inicial SPP 0: imagem incompleta, não uma cena convergida.', 'Ray tracer in the initial SPP 0 state: an incomplete image, not a converged scene.'],
    ['Captura nova do canvas de um pacote histórico. Não é uma repetição da suíte anterior de 89 testes.', 'New canvas capture from a historical package. It does not repeat the earlier 89-test suite.'],
    ['Imagem extraída de gravação histórica. Não representa uma nova execução do Demo Disc.', 'Image extracted from a historical recording. It does not represent a new Demo Disc run.'],
    ['O FPS exibido no HUD não é um benchmark comparável entre plataformas.', 'The FPS displayed in the HUD is not a comparable benchmark across platforms.'],
    ['Piloto de ray tracing progressivo; pixels ausentes podem pertencer a uma amostra ainda incompleta.', 'Progressive ray-tracing pilot; missing pixels may belong to a sample that is still incomplete.'],
    ['Posição na linha do tempo do vídeo, não uma medição do tempo de execução no host.', 'Position on the video timeline, not a measurement of host execution time.'],
    ['O hash deste vídeo não corresponde ao descrito nas notas da pasta. Não atribuir a ele a versão do pacote ou as correções dessas notas.', 'This video hash does not match the one described in the folder notes. Do not attribute the package version or fixes in those notes to this video.'],
    ['As notas históricas discordam sobre sombras. O frame documenta a imagem observada, sem certificar o recurso.', 'Historical notes disagree about shadows. This frame documents the observed image without certifying the feature.'],
    ['Falha observada na gravação: tela vermelha de erro de abertura de conteúdo. Mantida para documentar o problema.', 'Observed failure in the recording: a red content-opening error screen. Preserved to document the problem.'],
    ['Frame de navegação do menu; pode mostrar um submenu.', 'A menu-navigation frame; it may show a submenu.'],
    ['Capturas históricas em revisão antes da inclusão.', 'Historical captures are being reviewed before inclusion.'],
    ['Capturas novas do canvas em revisão antes da inclusão.', 'New canvas captures are being reviewed before inclusion.'],
    ['Nenhum APK Demo Disc disponível nem pacote esperado instalado nos dispositivos consultados. O último receipt local de build registra falha.', 'No Demo Disc APK is available and the expected package is not installed on the inspected devices. The latest local build receipt records a failure.'],
    ['Pacote NRO localizado, mas sem captura existente e sem mecanismo de controle de janela disponível nesta sessão.', 'An NRO package was found, but no existing capture or window-control mechanism is available in this session.'],
    ['O marco documentado é uma ROM diagnóstica de quadrado vermelho. Não há execução do Demo Disc comprovada para capturar.', 'The documented milestone is a red-square diagnostic ROM. There is no proven Demo Disc run to capture.'],
    ['Nenhum player Demo Disc disponível nas pastas verificadas; testes históricos salvaram readbacks numéricos, não screenshots.', 'No Demo Disc player is available in the checked folders; historical tests saved numeric readbacks rather than screenshots.'],
    ['Sem acesso a um host macOS nesta sessão. As provas históricas consultadas não incluem screenshots.', 'No macOS host is accessible in this session. The historical evidence reviewed does not include screenshots.'],
  ]);
  const spanishSourceTranslations = new Map([
    ['Referência histórica do back-buffer. Não representa uma nova execução do build atual.', 'Referencia histórica del back-buffer. No representa una nueva ejecución del build actual.'],
    ['Captura diagnóstica de overlay, não uma composição normal da cena.', 'Captura diagnóstica del overlay, no una composición normal de la escena.'],
    ['Ray tracer no estado inicial SPP 0: imagem incompleta, não uma cena convergida.', 'Ray tracer en el estado inicial SPP 0: imagen incompleta, no una escena convergida.'],
    ['Captura nova do canvas de um pacote histórico. Não é uma repetição da suíte anterior de 89 testes.', 'Nueva captura del canvas de un paquete histórico. No repite la batería anterior de 89 pruebas.'],
    ['Imagem extraída de gravação histórica. Não representa uma nova execução do Demo Disc.', 'Imagen extraída de una grabación histórica. No representa una nueva ejecución del Demo Disc.'],
    ['O FPS exibido no HUD não é um benchmark comparável entre plataformas.', 'El FPS mostrado en el HUD no es un benchmark comparable entre plataformas.'],
    ['Piloto de ray tracing progressivo; pixels ausentes podem pertencer a uma amostra ainda incompleta.', 'Piloto de ray tracing progresivo; los píxeles ausentes pueden pertenecer a una muestra aún incompleta.'],
    ['Posição na linha do tempo do vídeo, não uma medição do tempo de execução no host.', 'Posición en la línea de tiempo del vídeo, no una medición del tiempo de ejecución en el host.'],
    ['O hash deste vídeo não corresponde ao descrito nas notas da pasta. Não atribuir a ele a versão do pacote ou as correções dessas notas.', 'El hash de este vídeo no coincide con el descrito en las notas de la carpeta. No se le debe atribuir la versión del paquete ni las correcciones de esas notas.'],
    ['As notas históricas discordam sobre sombras. O frame documenta a imagem observada, sem certificar o recurso.', 'Las notas históricas discrepan sobre las sombras. El frame documenta la imagen observada, sin certificar esa capacidad.'],
    ['Falha observada na gravação: tela vermelha de erro de abertura de conteúdo. Mantida para documentar o problema.', 'Fallo observado en la grabación: pantalla roja de error al abrir contenido. Se conserva para documentar el problema.'],
    ['Frame de navegação do menu; pode mostrar um submenu.', 'Frame de navegación del menú; puede mostrar un submenú.'],
    ['Capturas históricas em revisão antes da inclusão.', 'Capturas históricas en revisión antes de su inclusión.'],
    ['Capturas novas do canvas em revisão antes da inclusão.', 'Nuevas capturas del canvas en revisión antes de su inclusión.'],
    ['Nenhum APK Demo Disc disponível nem pacote esperado instalado nos dispositivos consultados. O último receipt local de build registra falha.', 'No hay ningún APK del Demo Disc disponible ni está instalado el paquete esperado en los dispositivos consultados. El último recibo local de build registra un fallo.'],
    ['Pacote NRO localizado, mas sem captura existente e sem mecanismo de controle de janela disponível nesta sessão.', 'Se encontró un paquete NRO, pero no hay una captura existente ni un mecanismo de control de ventana disponible en esta sesión.'],
    ['O marco documentado é uma ROM diagnóstica de quadrado vermelho. Não há execução do Demo Disc comprovada para capturar.', 'El hito documentado es una ROM diagnóstica de un cuadrado rojo. No hay una ejecución demostrada del Demo Disc que se pueda capturar.'],
    ['Nenhum player Demo Disc disponível nas pastas verificadas; testes históricos salvaram readbacks numéricos, não screenshots.', 'No hay ningún player del Demo Disc disponible en las carpetas revisadas; las pruebas históricas guardaron readbacks numéricos, no capturas de pantalla.'],
    ['Sem acesso a um host macOS nesta sessão. As provas históricas consultadas não incluem screenshots.', 'No hay acceso a un host macOS en esta sesión. Las pruebas históricas consultadas no incluyen capturas de pantalla.'],
  ]);
  // Accept the existing English source wording as well, without translating IDs or paths.
  for (const [original, english] of sourceTranslations) if (spanishSourceTranslations.has(original)) spanishSourceTranslations.set(english, spanishSourceTranslations.get(original));
  const spanishEnvironments = new Map([
    ['Chrome 158 headless / WebGPU / NVIDIA Lovelace', 'Chrome 158 headless / WebGPU / NVIDIA Lovelace'],
    ['Windows / native renderer / reference back-buffer', 'Windows / renderizador nativo / back-buffer de referencia'],
  ]);
  const defaultPlatforms = [
    ['windows', 'Windows DirectX'], ['windows-vulkan', 'Windows Vulkan'], ['webgpu', 'WebGPU'], ['android', 'Android'], ['ps1', 'PlayStation 1'], ['ps2', 'PlayStation 2'], ['ps3', 'PlayStation 3'], ['psp', 'PlayStation Portable'], ['psvita', 'PlayStation Vita'], ['n64', 'Nintendo 64'], ['gamecube', 'GameCube'], ['wii', 'Wii'], ['wiiu', 'Wii U'], ['switch', 'Nintendo Switch'], ['ds', 'Nintendo DS'], ['3ds', 'Nintendo 3DS'], ['snes', 'Super Nintendo'], ['dc', 'Dreamcast'], ['xbox', 'Xbox'], ['x360', 'Xbox 360'], ['linux', 'Linux Vulkan'], ['apple', 'Apple Metal'],
  ];
  const catalog = Array.isArray(window.HELWORKS_CATALOG) && window.HELWORKS_CATALOG.length ? window.HELWORKS_CATALOG.map((p) => [p.id, p.name]) : defaultPlatforms;
  const names = new Map(catalog);
  const pageLanguage = () => document.documentElement.lang.startsWith('es') ? 'es' : document.documentElement.lang.startsWith('en') ? 'en' : 'pt';
  let language = pageLanguage();
  let data = null, platform = new URL(location.href).searchParams.get('platform') || 'all', query = '', filtered = [], current = null, currentButton = null, busy = false;
  const dialog = $('#capture-dialog');
  const t = (key) => dictionary[language][key] || key;
  const number = (value, digits = 2) => new Intl.NumberFormat(language === 'en' ? 'en' : language === 'es' ? 'es-ES' : 'pt-BR', { maximumFractionDigits: digits }).format(value);
  const translatedSource = (text) => language === 'es' ? spanishSourceTranslations.get(text) : sourceTranslations.get(text);
  const imageCount = (count) => `${number(count, 0)} ${t(count === 1 ? 'image' : 'images')}`;
  const kindLabel = (capture) => t(capture.kind === 'fresh-canvas-capture' ? 'canvas' : capture.kind === 'historical-backbuffer-capture' ? 'backbuffer' : 'frame');
  const basename = (file) => typeof file === 'string' ? file.split(/[\\/]/).pop() : '';
  const sceneTitle = (scene) => String(scene).replace(/^\d+[-_]/, '').replace(/[-_]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
  const seconds = (value) => typeof value === 'number' && Number.isFinite(value) ? `${number(value)} s` : t('unknown');
  const element = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  const isHash = (hash) => typeof hash === 'string' && /^[a-f0-9]{64}$/i.test(hash);
  const isImage = (path) => typeof path === 'string' && /^assets\/screenshots\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp)$/i.test(path) && !path.split('/').includes('..');
  if (!names.has(platform)) platform = 'all';
  $('#platform-picker').open = matchMedia('(min-width: 58rem)').matches;
  function translatePage() {
    for (const node of document.querySelectorAll('[data-i18n]')) {
      const text = t(node.dataset.i18n);
      if (node.id === 'page-title') { node.replaceChildren(...text.split('\n').flatMap((line, i) => i ? [document.createElement('br'), document.createTextNode(line)] : [document.createTextNode(line)])); }
      else node.textContent = text;
    }
    for (const [attribute, key] of [['aria-label', 'i18nAria'], ['placeholder', 'i18nPlaceholder']]) for (const node of document.querySelectorAll(`[data-${key === 'i18nAria' ? 'i18n-aria' : 'i18n-placeholder'}]`)) node.setAttribute(attribute, t(node.dataset[key]));
    document.title = t('documentTitle');
    updateThemeLabel();
    if (data) { renderPlatforms(); renderResults(); if (current) renderDialog(current); }
  }
  function updateThemeLabel() { $('#theme').setAttribute('aria-label', t(document.documentElement.dataset.theme === 'dark' ? 'lightTheme' : 'darkTheme')); }
  $('#theme').addEventListener('click', () => { const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = theme; try { localStorage.setItem('helworks-demo-theme', theme); } catch { /* The visible theme still works when storage is unavailable. */ } updateThemeLabel(); });
  new MutationObserver(() => { const next = pageLanguage(); if (language !== next) { language = next; translatePage(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  function updateURL() { const url = new URL(location.href); if (platform === 'all') url.searchParams.delete('platform'); else url.searchParams.set('platform', platform); history.replaceState(null, '', url); }
  function choosePlatform(id) { platform = id; updateURL(); renderPlatforms(); renderResults(); }
  function renderPlatforms() {
    const host = $('#platform-filters'), focused = document.activeElement?.dataset.platform;
    const counts = new Map(); for (const capture of data.captures) counts.set(capture.platform, (counts.get(capture.platform) || 0) + 1);
    host.replaceChildren();
    for (const [id, name] of [['all', t('all')], ...catalog]) {
      const count = id === 'all' ? data.captures.length : counts.get(id) || 0;
      const button = element('button', 'capture-platform'); button.type = 'button'; button.dataset.platform = id; button.setAttribute('aria-pressed', String(platform === id));
      const label = element('span', 'capture-platform-label');
      if (id !== 'all') { const logo = element('img', 'capture-platform-logo'); logo.src = window.HELWORKS_PLATFORM_LOGOS[id]; logo.alt = ''; logo.width = 64; logo.height = 40; label.append(logo); }
      label.append(element('span', '', name));
      button.append(label, element('span', 'capture-count', number(count, 0))); button.setAttribute('aria-label', `${name}, ${imageCount(count)}`);
      button.addEventListener('click', () => choosePlatform(id)); host.append(button);
    }
    $('#platform-current').textContent = platform === 'all' ? t('all') : names.get(platform);
    if (focused) [...host.querySelectorAll('button')].find((b) => b.dataset.platform === focused)?.focus({ preventScroll: true });
  }
  function renderResults() {
    filtered = data.captures.filter((c) => (platform === 'all' || c.platform === platform) && (!query || `${names.get(c.platform)} ${c.scene} ${c.sourceFile} ${(c.notes || []).join(' ')}`.toLocaleLowerCase().includes(query)));
    $('#results-title').textContent = platform === 'all' ? t('allScenes') : names.get(platform);
    const count = new Set(filtered.map((c) => c.platform)).size;
    $('#result-count').textContent = `${imageCount(filtered.length)} · ${number(count, 0)} ${t(count === 1 ? 'platform' : 'platformPlural')}`;
    $('#clear-search').hidden = !query; $('#capture-empty').hidden = filtered.length > 0;
    const host = $('#capture-groups'); host.replaceChildren();
    for (const [id, name] of catalog) {
      const captures = filtered.filter((c) => c.platform === id); if (!captures.length) continue;
      const group = element('section', 'capture-group'); group.dataset.platform = id;
      const heading = element('div', 'capture-group-heading'); heading.append(element('h3', '', name), element('p', '', imageCount(captures.length))); group.append(heading);
      const grid = element('div', 'capture-grid');
      for (const capture of captures) grid.append(renderCard(capture));
      group.append(grid); host.append(group);
    }
    const gaps = data.gaps.filter((gap) => platform === 'all' || gap.platform === platform);
    $('#capture-gaps').hidden = !gaps.length;
    const list = $('#gap-list'); list.replaceChildren();
    for (const gap of gaps) { const row = element('div'); row.append(element('dt', '', names.get(gap.platform) || gap.platform), element('dd', '', gapReason(gap))); list.append(row); }
    const prepared = data.capturedAt || data.createdAt;
    $('#catalog-date').textContent = prepared && Number.isFinite(Date.parse(prepared)) ? `${t('dataPrepared')} ${formatDate(prepared)} · ${t('preparedNote')}.` : '';
  }
  function gapReason(gap) {
    if (language === 'pt') return gap.reason || t('noGapReason');
    if (language === 'es') return gap.reasonEs || translatedSource(gap.reason) || translatedSource(gap.reasonEn) || (gap.reason || gap.reasonEn ? `${t('sourceNote')} (original): ${gap.reason || gap.reasonEn}` : t('noGapReason'));
    if (gap.reasonEn) return gap.reasonEn;
    if (sourceTranslations.has(gap.reason)) return sourceTranslations.get(gap.reason);
    if (/runtime|bin[aá]rio|APK|pacote|execut[aá]vel/i.test(gap.reason || '')) return t('missingRuntime');
    return t('noGapReason');
  }
  function renderCard(capture) {
    const article = element('article', 'capture-card'), button = element('button', 'capture-open'); button.type = 'button'; button.setAttribute('aria-label', `${t('view')} ${sceneTitle(capture.scene)}, ${names.get(capture.platform)}`);
    const stage = element('span', 'capture-stage'), img = document.createElement('img'); img.src = capture.image; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = capture.width; img.height = capture.height;
    img.addEventListener('error', () => { img.hidden = true; stage.append(element('span', 'capture-broken', t('imageUnavailable'))); }, { once: true }); stage.append(img);
    const caption = element('span', 'capture-card-caption'); const timeline = capture.kind === 'historical-video-frame' ? `${seconds(capture.frameSeconds)} / ${seconds(capture.sourceDurationSeconds)} · ` : ''; caption.append(element('span', 'capture-card-title', sceneTitle(capture.scene)), element('span', 'capture-card-time', `${timeline}${number(capture.width, 0)} × ${number(capture.height, 0)}`));
    button.append(stage, caption); button.addEventListener('click', () => openCapture(capture, button)); article.append(button);
    const context = element('div', 'capture-card-context'); context.append(element('span', 'capture-tag', kindLabel(capture)), element('span', 'capture-tag', t(capture.receiptMatched ? 'linked' : 'unlinked'))); if (capture.observedFailure) context.append(element('span', 'capture-tag', t('observedFailure'))); if (capture.diagnostic) context.append(element('span', 'capture-tag', t('diagnostic'))); article.append(context);
    return article;
  }
  function formatDate(value) { if (typeof value !== 'string' || !value) return t('unknown'); const date = new Date(value); return Number.isFinite(+date) ? new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language === 'es' ? 'es-ES' : 'pt-BR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(date) + ' UTC' : t('unknown'); }
  function metadata(label, value) { const row = element('div'); row.append(element('dt', '', label), element('dd', '', value)); return row; }
  function hashField(label, value, id) {
    const row = element('div', 'capture-hash'), input = document.createElement('input'), text = element('label', '', label); text.htmlFor = id; input.id = id; input.readOnly = true; input.value = isHash(value) ? value : t('unknown'); input.spellcheck = false;
    const button = element('button', '', t('copy')); button.type = 'button'; button.disabled = !isHash(value); button.setAttribute('aria-label', `${t('copy')}: ${label}`);
    input.addEventListener('click', () => input.select()); button.addEventListener('click', async () => { try { await navigator.clipboard.writeText(input.value); $('#copy-status').textContent = t('copied'); } catch { input.focus(); input.select(); $('#copy-status').textContent = t('copyFailed'); } }); row.append(text, input, button); return row;
  }
  function renderDialog(capture) {
    const index = filtered.indexOf(capture); $('#capture-position').textContent = index < 0 ? '' : `${number(index + 1, 0)} / ${number(filtered.length, 0)}`; $('#capture-previous').disabled = index <= 0; $('#capture-next').disabled = index < 0 || index === filtered.length - 1;
    $('#capture-dialog-platform').textContent = names.get(capture.platform) || capture.platform; $('#capture-dialog-title').textContent = sceneTitle(capture.scene); $('#capture-dialog-note').textContent = t(capture.kind === 'fresh-canvas-capture' ? 'canvasNote' : capture.kind === 'historical-backbuffer-capture' ? 'backbufferNote' : 'historicalNote');
    const media = $('#capture-media'); media.classList.remove('is-zoomed'); $('#capture-zoom').setAttribute('aria-pressed', 'false'); $('#capture-zoom').setAttribute('aria-label', t('zoom')); $('#capture-image-error').hidden = true;
    let image = $('#capture-image'); if (!image) { image = document.createElement('img'); image.id = 'capture-image'; media.prepend(image); }
    image.hidden = false; image.alt = `${names.get(capture.platform)} · ${sceneTitle(capture.scene)} · ${kindLabel(capture)}`; image.width = capture.width; image.height = capture.height;
    image.onerror = () => { image.hidden = true; $('#capture-image-error').hidden = false; }; image.src = capture.image;
    const host = $('#capture-metadata'), grid = element('dl', 'capture-meta-grid');
    const scopeKeys = { 'rendering-pilot': 'rendering', 'menu': 'menu', 'demodisc': 'fullDisc', 'older-ray-tracing-pilot': 'olderTracer', 'long-session-recording': 'longSession', 'menu-recording': 'menuRecording', 'diagnostic-capture': 'diagnostic', 'scene-capture': 'sceneCapture' };
    const scope = scopeKeys[capture.scope] ? t(scopeKeys[capture.scope]) : capture.scope || t('unknown');
    grid.append(metadata(t('kind'), kindLabel(capture)), metadata(t(capture.kind === 'historical-video-frame' ? 'source' : 'artifact'), basename(capture.sourceFile) || t('unknown')), metadata(t('dimensions'), `${number(capture.width, 0)} × ${number(capture.height, 0)}`), metadata(t('sourceDate'), formatDate(capture.sourceModifiedUtc)), metadata(t('originalDate'), formatDate(capture.capturedAt)));
    if (capture.kind === 'historical-video-frame') grid.append(metadata(t('framePosition'), seconds(capture.frameSeconds)), metadata(t('duration'), seconds(capture.sourceDurationSeconds)));
    const environment = language === 'es' ? spanishEnvironments.get(capture.environment) || capture.environment : capture.environment;
    grid.append(metadata(t('runtime'), capture.runtimeVersion || t('unknown')), metadata(t('environment'), environment || t('unknown')), metadata(t('scope'), scope), metadata(t('receipt'), t(capture.receiptMatched ? 'linked' : 'unlinked')), metadata(t('review'), t(capture.review === 'contact-sheet-reviewed' ? 'reviewed' : capture.review === 'visually-reviewed' ? 'visualReview' : 'pending')));
    host.replaceChildren(grid, hashField(t('imageHash'), capture.imageSha256, 'capture-image-hash'), hashField(t('sourceHash'), capture.sourceSha256, 'capture-source-hash'));
    const notes = $('#capture-notes'); notes.replaceChildren();
    for (const text of capture.notes || []) notes.append(element('li', '', language !== 'pt' ? translatedSource(text) || `${t('sourceNote')} (original): ${text}` : text));
    $('#capture-original').href = capture.image; $('#copy-status').textContent = '';
  }
  function openCapture(capture, button) { current = capture; currentButton = button; renderDialog(capture); dialog.showModal(); dialog.scrollTop = 0; document.body.style.overflow = 'hidden'; $('#capture-close').focus(); }
  function moveCapture(direction) { const index = filtered.indexOf(current), next = filtered[index + direction]; if (next) { current = next; renderDialog(next); } }
  $('#capture-previous').addEventListener('click', () => moveCapture(-1)); $('#capture-next').addEventListener('click', () => moveCapture(1)); $('#capture-close').addEventListener('click', () => dialog.close());
  $('#capture-zoom').addEventListener('click', () => { const zoomed = $('#capture-media').classList.toggle('is-zoomed'); $('#capture-zoom').setAttribute('aria-pressed', String(zoomed)); $('#capture-zoom').setAttribute('aria-label', t(zoomed ? 'fit' : 'zoom')); });
  dialog.addEventListener('close', () => { current = null; document.body.style.overflow = ''; if (currentButton?.isConnected) currentButton.focus({ preventScroll: true }); else $('#capture-search').focus({ preventScroll: true }); });
  dialog.addEventListener('click', (event) => { if (event.target !== dialog) return; const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      const focusable = [...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')].filter((node) => node.getClientRects().length > 0);
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
    }
    if (event.target.matches('input,textarea')) return; if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); moveCapture(event.key === 'ArrowRight' ? 1 : -1); }
  });
  $('#capture-search').addEventListener('input', (event) => { query = event.target.value.trim().toLocaleLowerCase(); if (data) renderResults(); });
  $('#clear-search').addEventListener('click', () => { query = ''; $('#capture-search').value = ''; renderResults(); $('#capture-search').focus(); });
  $('#reset-captures').addEventListener('click', () => { query = ''; $('#capture-search').value = ''; choosePlatform('all'); $('#capture-search').focus(); });
  $('#retry-captures').addEventListener('click', load);
  window.addEventListener('popstate', () => { const requested = new URL(location.href).searchParams.get('platform'); platform = names.has(requested) ? requested : 'all'; if (data) { renderPlatforms(); renderResults(); } });
  async function load() {
    if (busy) return; busy = true; $('#capture-loading').hidden = false; $('#capture-error').hidden = true; $('#retry-captures').disabled = true; $('#gallery').setAttribute('aria-busy', 'true');
    try {
      const response = await fetch('data/captures.json', { cache: 'no-cache' }); if (!response.ok) throw new Error(`Catalog HTTP ${response.status}`);
      const result = await response.json();
      if (!Array.isArray(result.captures) || !Array.isArray(result.gaps) || result.captures.some((c) => !names.has(c.platform) || typeof c.scene !== 'string' || !isImage(c.image) || !Number.isInteger(c.width) || c.width <= 0 || !Number.isInteger(c.height) || c.height <= 0)) throw new Error('Invalid capture catalog');
      data = result; renderPlatforms(); renderResults();
    } catch (error) { $('#capture-error').hidden = false; $('#capture-empty').hidden = true; $('#capture-groups').replaceChildren(); $('#result-count').textContent = ''; console.error('Capture catalog unavailable:', error.message); }
    finally { busy = false; $('#capture-loading').hidden = true; $('#retry-captures').disabled = false; $('#gallery').setAttribute('aria-busy', 'false'); }
  }
  translatePage(); load();
})();
