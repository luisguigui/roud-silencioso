# Round Silencioso

**Round Silencioso** é um jogo tático de infiltração e tiro que roda no navegador. Em contratos curtos, você invade um local, encontra e elimina um alvo e tenta chegar à saída. É um projeto independente, em desenvolvimento, feito para jogar sozinho no computador ou no celular.

## Como funciona

Cada contrato começa com um briefing e uma etapa de preparação. Use o dinheiro disponível para escolher armas e comprar equipamentos; depois, entre no mapa, cuide do tempo e escape pela saída. A abordagem importa: agir sem ser detectado, usar uma arma silenciosa e esconder corpos ajuda a preservar a recompensa. Se falhar, você perde o arsenal da tentativa.

O jogo tem dois modos:

- **Campanha:** quatro contratos em sequência, com cenários e alvos definidos.
- **Contrato aleatório:** cinco rodadas com combinações sorteadas de cenário, alvo e patrulhas.

Até o momento, há dois cenários jogáveis: **Mansão** e **Galpão**. Guardas patrulham o local e podem reagir a barulho, perceber o jogador ou encontrar corpos. Armários permitem trocar de disfarce; o disfarce ajuda contra guardas comuns, mas não contra seguranças de elite nem em áreas restritas. Entre contratos, a loja oferece armas, munição, colete e granadas de luz ou fragmentação.

## Computador e celular

No computador, o jogo usa teclado e mouse. Em telas sensíveis ao toque, há controles próprios na tela: arraste o lado esquerdo para andar e o lado direito para mirar; use **Atirar** separadamente. Segure o botão de tiro com armas automáticas. É possível andar, mirar e atirar ao mesmo tempo; o gesto de pinça ajusta o zoom.

## Controles

### Teclado e mouse

| Controle | Ação |
| --- | --- |
| `WASD` ou setas | Mover |
| Mouse | Mirar |
| Clique esquerdo | Atirar |
| `Shift` | Esgueirar |
| `E` | Interagir |
| `R` | Recarregar |
| `1` / `2` | Trocar de arma |
| `F` | Granada de luz |
| `G` | Granada de fragmentação |
| `P` ou `Esc` | Pausar |
| `M` | Ligar ou desligar o som |
| Roda do mouse | Ajustar o zoom |

No celular, os botões de ação, recarga, troca de arma, granadas, pausa e tela cheia aparecem durante a partida.

## Executar localmente

Não é necessário instalar dependências do projeto. Na pasta do repositório, inicie um servidor HTTP:

```bash
python3 -m http.server 4175
```

Abra <http://127.0.0.1:4175/> no navegador. A página inicial é `index.html`, usada também pelo GitHub Pages. O jogo carrega o Three.js e as fontes por serviços externos, então é necessária conexão à internet para esses recursos.

## Estrutura atual

- `index.html` — página publicada, interface, estilos e implementação do jogo.
- `round-silencioso.css` e `round-silencioso.js` — arquivos CSS e JavaScript mantidos no repositório.

O projeto é uma experiência individual no navegador; não há servidor de partidas nem modo multiplayer.
