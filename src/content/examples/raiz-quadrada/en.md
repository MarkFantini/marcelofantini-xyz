---
type: article
maturity: settled
title: A square root is a rectangle that is almost square
summary: An ancient algorithm for √2, seen as geometry.
date: 2026-12-20
updated: 2026-12-22
---

Draw a rectangle of area 2, with sides 1 and 2. We want a square of the same area, because its side is $\sqrt{2}$. The rectangle is too long, so we replace one side with the average of the two: $1.5$. To keep the area, the other side becomes $2/1.5$.[^sides]

The new rectangle already looks like a square. Repeat the step and the difference between the sides is too small to see.

## The rule in one line

If $x_n$ is one side and $a$ is the area, the other side is $a/x_n$. The next side is the average:

$$
x_{n+1} = \frac{1}{2}\left(x_n + \frac{a}{x_n}\right)
$$

This is Newton's method applied to $f(x) = x^2 - a$.[^tablet]

## Four steps are enough

In code, the formula fits on one line:

```python
# Each turn replaces x with the average of x and a / x.
def root(a, x=1.0, steps=4):
    for _ in range(steps):
        x = (x + a / x) / 2
        print(x)
    return x


root(2)
```

| Step | Value of $x$ | Correct digits |
| ---: | :----------- | -------------: |
|    1 | 1.5          |              0 |
|    2 | 1.41666…     |              2 |
|    3 | 1.4142156…   |              5 |
|    4 | 1.414213562… |             11 |

The starting point matters little, as long as it is positive.

[^sides]: The sides are now 1.5 and 1.333…, much closer to each other than 1 and 2.

[^tablet]: **The tablet YBC 7289**

    A much older Babylonian tablet, YBC 7289, already had $\sqrt{2}$ with an error of less than one millionth.
