# Helworks Demo Disc Tracker

Prévia estática da página pública de progresso da Helworks. HTML, CSS e JavaScript, sem dependências de produção.

O catálogo inclui os 21 alvos de plataforma do workspace. A prévia acompanha as situações do Demo Disc, com relatos vinculados de WebGPU, Linux, macOS, Windows e PS1. O catálogo sozinho não comprova execução.

`captures.html` documenta 193 imagens em 16 plataformas, incluindo vídeos históricos, backbuffers Windows e novas capturas WebGPU de um pacote identificado. `data/captures.json` guarda origem, hash, tipo e limitações. A data de modificação do arquivo não é tratada como data de execução. Linux, Apple, Android, Switch e SNES ainda têm lacunas de captura documentadas. Capturas não alteram automaticamente o score.

`data/harnesses.json` descreve 11 capacidades por plataforma: pausa, avanço por frame, input, leitura e escrita de memória, save/load, reinício com replay, restauração entre processos, navegação na timeline, reexecução de código e hot reload. As flags distinguem disponível, experimental, não suportado e não verificado. Cada uma tem escopo e fonte, disponíveis ao clicar. São capacidades da interface auditada, condicionadas ao ambiente e perfil; não certificam hardware físico, todos os jogos nem pacotes históricos. PS1 usa Mednafen nesta auditoria de harness, enquanto os benchmarks citam DuckStation. PS3 mantém save/load público indisponível; replay interno experimental não é suporte geral.

## Visualizar

Execute `python -m http.server 8767 --bind 127.0.0.1` neste diretório e abra http://127.0.0.1:8767.

## Publicar

O conteúdo está pronto para GitHub Pages como site estático. O repositório se chama `-helworks.github.io`, portanto não se deve presumir que ele seja o repositório especial `helworks.github.io`. Confirme a URL de publicação nas configurações do Pages.

## Dados

`catalog.js` foi gerado do catálogo de repositórios Helworks. `data/demodisc.json` preserva os cenários, fontes e limitações documentais; `demodisc-data.js` disponibiliza o snapshot sem dependência de backend. `tracker.js` apresenta os resultados. A proposta de score é uma escala de marcos cumulativos: pacote, boot, menu, cenas e interação. Não é porcentagem de conclusão nem indicador de desempenho. Controle de execução avança em paralelo, desde o boot. Menu e cenas podem utilizá-lo ou não. As flags descrevem a capacidade do harness; não comprovam uso por uma cena nem acrescentam pontos ao score. Score 5 não certifica todos os cenários, estabilidade, áudio ou paridade visual. Os ensaios documentados não foram executados novamente para esta prévia.
