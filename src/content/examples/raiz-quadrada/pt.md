---
type: article
maturity: settled
title: A raiz quadrada é um retângulo quase quadrado
summary: Um algoritmo antigo para calcular √2, visto como geometria.
date: 2026-12-20
updated: 2026-12-22
---

Desenhe um retângulo de área 2, com lados 1 e 2. Queremos um quadrado de mesma área, porque o lado dele é $\sqrt{2}$. O retângulo é comprido demais, então trocamos um dos lados pela média dos dois: $1{,}5$. Para a área continuar igual, o outro lado passa a ser $2/1{,}5$.[^lados]

O novo retângulo já parece um quadrado. Repita a conta e a diferença entre os lados some a olho nu.

## A conta em uma linha

Se $x_n$ é um dos lados e $a$ é a área, o outro lado é $a/x_n$. O próximo lado é a média:

$$
x_{n+1} = \frac{1}{2}\left(x_n + \frac{a}{x_n}\right)
$$

É o método de Newton aplicado a $f(x) = x^2 - a$.[^tabuleta] O erro também cabe em uma fórmula, larga de propósito, para testar a rolagem no celular:

$$
x_{n+1} - \sqrt{a} = \frac{1}{2}\left(x_n + \frac{a}{x_n}\right) - \sqrt{a} = \frac{x_n^2 - 2x_n\sqrt{a} + a}{2x_n} = \frac{\left(x_n - \sqrt{a}\right)^2}{2x_n}
$$

## Quatro passos bastam

Em código, a fórmula cabe em uma linha:

```python
# Cada volta troca x pela média de x e a / x.
def raiz(a, x=1.0, passos=4):
    for _ in range(passos):
        x = (x + a / x) / 2
        print(x)
    return x


raiz(2)  # uma linha comprida de propósito, para testar a rolagem lateral do código no celular e no computador
```

Os valores que ele escreve:

| Passo | Valor de $x$ | Diferença para $\sqrt{2}$ | Casas certas |
| ----: | :----------- | :------------------------ | -----------: |
|     1 | 1,5          | $8{,}6 \times 10^{-2}$    |            0 |
|     2 | 1,41666…     | $2{,}5 \times 10^{-3}$    |            2 |
|     3 | 1,4142156…   | $2{,}1 \times 10^{-6}$    |            5 |
|     4 | 1,414213562… | $1{,}6 \times 10^{-12}$   |           11 |

### O que muda com outro começo

O ponto de partida importa pouco, desde que seja positivo:

- um chute perto da raiz poupa um ou dois passos;
- um chute ruim custa alguns passos a mais;
- zero não serve, porque a conta divide por `x`.

Para testar, na ordem:

1. escolha um começo;
2. rode quatro passos;
3. compare com `math.sqrt(2)`.

> Uma citação de exemplo, para ver como ela fica entre dois parágrafos de texto comum.

O texto continua depois da citação.

[^lados]: Os lados ficam 1,5 e 1,333…, bem mais próximos entre si do que 1 e 2.

[^tabuleta]: **A tabuleta YBC 7289**

    Uma tabuleta babilônica bem mais antiga, a YBC 7289, já trazia $\sqrt{2}$ com erro menor que um milionésimo.
