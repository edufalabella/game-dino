# 🦖 Dino Runner - A Evolução de um Clássico

[![Licença: MIT](https://img.shields.io/badge/Licença-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Versão](https://img.shields.io/badge/versão-2.0--beta-blue)](https://github.com/seu-usuario/dino-runner)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript)
[![Canvas API](https://img.shields.io/badge/Canvas_API-FF6F00?logo=html5&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/API/Canvas_API)
[![Web Audio API](https://img.shields.io/badge/Web_Audio_API-FF9800?logo=web-audio-api&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/API/Web_Audio_API)
[![Status do Projeto](https://img.shields.io/badge/status-concluído-brightgreen)]()

Bem-vindo ao **Dino Runner**, uma reinvenção completa e cheia de personalidade do clássico jogo do dinossauro do Chrome. O que começou como um simples exercício de lógica se transformou em um projeto rico, com gráficos dinâmicos, sistema de progressão, conquistas e muito mais.

Acompanhe abaixo a jornada de desenvolvimento e as camadas de complexidade que foram adicionadas para criar esta experiência única.

---

## 🚀 A Jornada do Desenvolvimento

Abaixo está a linha do tempo das melhorias, desde a base até os sistemas mais complexos.

### 🧱 Fase 1: A Base Sólida (Versão 1.0)

O objetivo inicial era recriar a mecânica fundamental do jogo com código limpo e funcional.

-   **Lógica de Pulo e Colisão:** Implementação da física básica de pulo (subida/descida) e detecção de colisão entre o dinossauro e os cactos.
-   **Geração Procedural de Obstáculos:** Criação de um loop infinito que gera cactos em intervalos aleatórios, garantindo que o jogo nunca acabe.
-   **Estrutura Inicial de Arquivos:** Separação das responsabilidades em `index.html` (estrutura), `style.css` (estilo) e `script.js` (lógica).
-   **Game Over Simples:** Tela de fim de jogo básica que substitui o conteúdo da página.

### ⚙️ Fase 2: Refinamento e Jogabilidade (Versão 1.5)

Com a base pronta, foi hora de polir a experiência e adicionar sistemas de progressão.

-   **Sistema de Pontuação e Recorde Local:** Implementação de um placar que aumenta com o tempo e um recorde permanente salvo no `localStorage` do navegador.
-   **Sistema de Vidas:** Adição de três vidas, dando mais chances ao jogador e aumentando a duração das partidas.
-   **Progressão de Velocidade:** A velocidade do jogo (e dos obstáculos) aumenta gradualmente com a pontuação, elevando a dificuldade de forma dinâmica.
-   **Efeitos Visuais Simples:** Inclusão de um efeito de "flash" para indicar o aumento de velocidade e uma breve invencibilidade após sofrer dano.
-   **Sistema de Pausa:** Funcionalidade para pausar o jogo a qualquer momento com a tecla `P`.
-   **Tela Inicial e Reinicialização:** Criação de uma tela de início e a lógica para reiniciar o jogo sem recarregar a página.

### 🎨 Fase 3: A Grande Reformulação Visual e de Sistemas (Versão 2.0 - Atual)

Esta foi a fase de maior transformação, onde o jogo ganhou personalidade, profundidade e um visual moderno.

-   **Motor de Cenário Parallax (`Scene.js`):** Substituição do fundo estático por um sistema de camadas (céu, montanhas, nuvens, chão) que se movem em velocidades diferentes, criando uma ilusão de profundidade 3D. O cenário agora também alterna entre **Dia e Noite** dinamicamente durante a partida!
-   **Power-ups:** Adição de itens coletáveis que mudam a estratégia do jogo:
    -   🛡️ **Escudo:** Torna o jogador invulnerável por alguns segundos.
    -   🐢 **Câmera Lenta:** Reduz drasticamente a velocidade do jogo.
    -   ⭐ **2x Pontos:** Dobra a pontuação ganha por tempo.
    -   🌀 **Pulo Duplo:** Permite um segundo pulo no ar.
-   **Sistema de Combo:** Um multiplicador de pontuação que aumenta cada vez que um obstáculo é ultrapassado com sucesso, incentivando a precisão.
-   **Sons 8-bit Sintetizados:** Implementação de efeitos sonoros via **Web Audio API**, gerados proceduralmente (sem arquivos de áudio externos) para cada ação: pular, coletar, game over, etc.
-   **Sistema de Conquistas (Troféus):** Adição de 11 conquistas desbloqueáveis que desafiam o jogador a atingir marcos específicos (ex: "Combo x10", "Sobreviva ao modo noturno").
-   **Placar Top-5 com Nomes:** Um ranking dos 5 melhores scores de todos os tempos, onde o jogador pode digitar seu nome ao bater um recorde.
-   **Missões Diárias:** Geração de 3 missões aleatórias por dia, recompensando o jogador com pontos extras ao completá-las.
-   **Sistema de Skins:** Desbloqueio de 6 skins diferentes para o dinossauro, baseadas na pontuação total acumulada (`allTimeHigh`).
-   **Design Totalmente Responsivo:** Uma reformulação completa do CSS com uso de `grid`, `clamp()` e media queries para garantir uma experiência perfeita em monitores, tablets e celulares.
-   **Controles por Toque:** Botões na tela para dispositivos móveis, permitindo jogar sem um teclado físico.

---

## ✨ Recursos e Tecnologias em Destaque

Aqui estão os principais recursos do jogo, representados por badges para facilitar a visualização:

[![Jogabilidade](https://img.shields.io/badge/dinâmica-pulo,_velocidade_progressiva,_combo-blueviolet)]()
[![Sistemas](https://img.shields.io/badge/sistemas-vidas,_pausa,_power--ups,_skin-blueviolet)]()
[![Progressão](https://img.shields.io/badge/progressão-conquistas,_missões_diárias,_placar_top--5-blueviolet)]()
[![Gráficos](https://img.shields.io/badge/gráficos-parallax_multicamada,_dia/noite,_canvas-blueviolet)]()
[![Áudio](https://img.shields.io/badge/áudio-sons_8--bit_sintetizados_(Web_Audio_API)-blueviolet)]()
[![Armazenamento](https://img.shields.io/badge/armazenamento-localStorage_(recordes,_missões,_conquistas)-blueviolet)]()
[![Responsividade](https://img.shields.io/badge/responsividade-mobile,_tablet,_desktop-blueviolet)]()
[![Acessibilidade](https://img.shields.io/badge/acessibilidade-controles_por_toque,_teclado-blueviolet)]()

---

## 🎮 Como Jogar

-   **Desktop:**
    -   **ESPAÇO / ↑ (Seta para cima):** Pular.
    -   **P:** Pausar/Continuar.
-   **Mobile:**
    -   Toque no botão **▲ (amarelo)** para pular.
    -   Toque no botão **⏸ (cinza)** para pausar.
-   **Objetivo:** Sobreviva o máximo que puder! Colete power-ups, mantenha o combo alto, complete missões e desbloqueie conquistas para se tornar o melhor Dino Runner.

---

## 📁 Estrutura do Projeto

O projeto é modular para facilitar a manutenção:

-   `index.html`: A espinha dorsal da aplicação, contendo toda a estrutura da tela inicial, HUD e containers do jogo.
-   `style.css`: O coração visual. Contém todos os estilos, desde o HUD até as animações complexas e a responsividade.
-   `script.js`: O cérebro da jogabilidade. Gerencia estado do jogo, power-ups, pontuação, conquistas, skins e a lógica principal.
-   `scene.js`: O motor gráfico. Responsável por todo o cenário dinâmico parallax, desenhando tudo com a **Canvas API**.

---

## ⚙️ Como Executar

1.  Clone ou faça o download deste repositório.
2.  Certifique-se de que todos os arquivos (`index.html`, `style.css`, `script.js`, `scene.js`) estejam na mesma pasta.
3.  Crie uma subpasta chamada `img` e adicione as imagens `dino.png`, `cactus.png` e `background.png` (ou utilize as imagens padrão de um jogo de dinossauro).
4.  Abra o arquivo `index.html` em seu navegador web moderno favorito (Chrome, Firefox, Edge, etc.).

> **Nota:** Os efeitos sonoros são gerados via JavaScript e não dependem de arquivos de áudio na pasta `img`.

---

## 🛣️ Próximos Passos (Ideias Futuras)

-   [ ] Adicionar mais tipos de obstáculos (pássaros, etc.).
-   [ ] Criar um sistema de power-ups negativos (desafios).
-   [ ] Implementar um modo "Infinito" vs. "Desafio".
-   [ ] Permitir compartilhar a pontuação nas redes sociais.

---

Desenvolvido com ❤️ e muitos cafés. A jornada de um simples código a um ecossistema de jogo completo.