---
type: article
maturity: developing
title: Notas laterais e imagens
summary: Página de exemplo com notas longas, fotos e tudo o que pode dar errado ao lado do texto.
date: 2026-12-05
updated: 2026-12-21
---

Este parágrafo tem três notas seguidas. A primeira é longa,[^longa] a segunda vem logo depois[^segunda] e a terceira fecha a frase.[^terceira] No computador, cada uma desce para não cobrir a anterior.

Outro parágrafo curto, também com nota.[^quarta]

## Uma foto larga

![Montanhas verdes em duas camadas, com o sol baixo ao fundo](paisagem.jpg)[^paisagem]
_Legenda da foto larga. Desenho feito só para este exemplo._

O texto continua depois da foto. Uma palavra _em destaque com nota_[^terceira] repete uma nota que já apareceu.

## Uma foto em pé[^titulo]

![Torre de pedra com três janelas, no alto de um morro](torre.jpg)
_Legenda da foto em pé, com a nota na legenda._[^legenda]

A foto em pé não passa da altura da tela.

- Um item de lista com nota.[^lista]
- Outro item, com um [endereço de fora](https://example.com/) e outro escrito por extenso: https://example.com/um-endereco.

1. Um item numerado, sem nota.
2. Outro item numerado, com nota.[^numerado]

> Uma citação também pode ter nota.[^citacao]

| Coluna | Valor[^tabela] |
| ------ | -------------: |
| Um     |              1 |

O último parágrafo termina com uma nota longa.[^fim]

[^longa]: **Uma nota longa, com assunto**

    O assunto fica ao lado do número. Esta nota tem mais de um parágrafo, para ocupar bastante espaço na margem e empurrar as próximas para baixo.

    Ela também tem uma lista e uma fórmula:

    - primeiro item;
    - segundo item.

    $$
    1 + 2 + \cdots + n = \frac{n(n + 1)}{2}
    $$

    E termina com um parágrafo comum.

[^segunda]: Uma nota sem assunto, só com texto.

[^terceira]: A terceira nota da mesma frase. Ela é citada de novo mais abaixo.

[^quarta]: Esta nota pertence ao segundo parágrafo, mas pode descer se as anteriores forem longas.

[^paisagem]: **Ao lado da foto**

    A nota começa na altura do alto da foto.

[^titulo]: Uma nota marcada no título fica logo depois dele.

[^legenda]: Esta nota está marcada na legenda, não na foto.

[^lista]: Nota de um item de lista.

[^numerado]: Nota de um item numerado.

[^citacao]: Nota de uma citação. O texto dela não fica em itálico.

[^tabela]: Uma nota marcada dentro de uma tabela fica logo depois da tabela.

[^fim]: **A última nota**

    Esta nota é longa e está no fim do texto. O link para o início e o rodapé precisam ficar abaixo dela, sem que nada se cubra.

    Um segundo parágrafo, para ela passar bem do fim do texto na tela do computador.

    Um terceiro parágrafo, com código: `x = (x + a / x) / 2`.
