---
title: "Q, K & V Matrices in Attention"
description: "Trace how Transformer attention projects token representations into queries, keys, and values, then turns them into a weighted context using a worked example and PyTorch."
slug: "q-k-v-matrices-transformer-attention"
date: "2026-12-08"
tags:
  - Artificial Intelligence
  - Machine Learning
  - Transformers
category: "Architecture"
difficulty: "intermediate"
published: true
featured: false
author: "Adarsh Kumar"
cover: null
---

Attention is a way for each token position to build a new representation from other positions. **Queries and keys calculate where information should come from; values are the information being combined.** The distinction becomes concrete when we follow the matrices from input to output.

## Why attention needs three projections

Consider: “The animal didn’t cross the street because it was too tired.” When constructing a representation for “it,” a model may use context from other positions, such as “animal.” Attention lets each position compare itself with other positions and combine information from them.

This sentence illustrates a possible contextual relationship, not a rule that attention must assign its highest weight to “animal.” Attention weights are learned routing values, not direct proof of how a model interpreted a sentence.

Each input position is projected three different ways:

- **Query (Q):** the features a position uses when comparing itself with other positions.
- **Key (K):** the features against which queries are compared.
- **Value (V):** the information that gets mixed into the output.

These are mathematical roles, not literal questions or manually assigned meanings.

## From token representations to Q, K, and V

Attention does not multiply raw words. A tokenizer first maps text to token IDs, and an embedding layer maps those IDs to vectors. A Transformer layer receives a matrix of such vectors—or, in later layers, the previous layer’s hidden representations. Positional information is also incorporated so the model can represent token order.

For a single sequence, write those input representations as:

\[
X\in\mathbb{R}^{N\times D}
\]

where \(N\) is the sequence length and \(D\) is the model feature dimension. The layer has three learned projection matrices:

\[
W_Q\in\mathbb{R}^{D\times d_k},\qquad
W_K\in\mathbb{R}^{D\times d_k},\qquad
W_V\in\mathbb{R}^{D\times d_v}
\]

It computes:

\[
Q=XW_Q,\qquad K=XW_K,\qquad V=XW_V
\]

So \(Q,K\in\mathbb{R}^{N\times d_k}\) and \(V\in\mathbb{R}^{N\times d_v}\). Each row is the projected vector for one token position.

The three matrices \(W_Q,W_K,W_V\) are learned parameters. Training adjusts them through backpropagation so the resulting attention operation helps reduce the model’s task loss. For a fixed trained model, the parameters stay fixed during inference, but Q, K, and V are recomputed from each new input.

The projections are separate because comparing features and transferring features are different jobs. A query-key dot product produces a scalar compatibility score; a value vector may have a different dimension and is what the output actually combines.

For batched self-attention, the corresponding shapes are \(X:[B,N,D]\), \(Q,K:[B,N,d_k]\), and \(V:[B,N,d_v]\), where \(B\) is batch size.

## One example, from X all the way to the output

The following values are deliberately small and hand-chosen so each multiplication can be checked. They are **not** embeddings or weights learned by a real language model.

Let three token positions have two input features each:

\[
X=
\begin{bmatrix}
1&0\\
0&1\\
1&1
\end{bmatrix}
\]

Choose these projection matrices:

\[
W_Q=
\begin{bmatrix}
1&0\\
1&1
\end{bmatrix},
\quad
W_K=
\begin{bmatrix}
1&1\\
0&1
\end{bmatrix},
\quad
W_V=
\begin{bmatrix}
1&0\\
0&2
\end{bmatrix}
\]

Here, \(N=3\), \(D=2\), and \(d_k=d_v=2\). Multiplying each row of X by each projection gives:

\[
Q=XW_Q=
\begin{bmatrix}
1&0\\
1&1\\
2&1
\end{bmatrix},
\quad
K=XW_K=
\begin{bmatrix}
1&1\\
0&1\\
1&2
\end{bmatrix},
\quad
V=XW_V=
\begin{bmatrix}
1&0\\
0&2\\
1&2
\end{bmatrix}
\]

For example, the second input row \([0,1]\) becomes query \([1,1]\), key \([0,1]\), and value \([0,2]\). Same input position, three learned views.

## Turning Q and K into weights

Scaled dot-product attention is:

\[
\operatorname{Attention}(Q,K,V)
=
\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
\]

First, \(QK^\top\) compares every query row with every key row. Its shape is \(N\times N\): rows are query positions, columns are key positions. For query 2, \(q_2=[1,1]\), so its raw scores are:

\[
[q_2k_1^\top,\ q_2k_2^\top,\ q_2k_3^\top]
=[2,\ 1,\ 3]
\]

The scale is \(\sqrt{d_k}=\sqrt{2}\). Dividing all dot products by it gives:

\[
\frac{QK^\top}{\sqrt{2}}=
\begin{bmatrix}
0.7071&0&0.7071\\
1.4142&0.7071&2.1213\\
2.1213&0.7071&2.8284
\end{bmatrix}
\]

The scale matters because, when query and key components have roughly unit variance, a dot product’s variance grows with \(d_k\). Large logits can push softmax into a saturated region with small gradients. Dividing by \(\sqrt{d_k}\) keeps the typical score scale more stable, as described in the original [“Attention Is All You Need” paper](https://arxiv.org/abs/1706.03762).

Softmax is applied **across each row**, not down each column. It turns one query’s scores into weights over the keys:

\[
A=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)
\approx
\begin{bmatrix}
0.4011&0.1978&0.4011\\
0.2840&0.1400&0.5760\\
0.3057&0.0743&0.6200
\end{bmatrix}
\]

For the second query, for example:

\[
\operatorname{softmax}([1.4142,\ 0.7071,\ 2.1213])
\approx[0.2840,\ 0.1400,\ 0.5760]
\]

Each row sums to approximately 1. The raw dot products are **scores**; the normalized numbers in \(A\) are **attention weights**.

| Query row \ Key column | Token 1 | Token 2 | Token 3 | Sum |
|---|---:|---:|---:|---:|
| Token 1 | 0.4011 | 0.1978 | 0.4011 | 1.0000 |
| Token 2 | 0.2840 | 0.1400 | 0.5760 | 1.0000 |
| Token 3 | 0.3057 | 0.0743 | 0.6200 | 1.0000 |

This is the attention matrix: each row says how one query distributes its weight across the key positions.

## Using the weights to mix values

The final multiplication is \(Y=AV\). Each output row is a weighted sum of the value rows. For query 2:

\[
y_2
=0.2840[1,0]+0.1400[0,2]+0.5760[1,2]
\approx[0.8600,\ 1.4320]
\]

For all three positions:

\[
Y=AV\approx
\begin{bmatrix}
0.8022&1.1978\\
0.8600&1.4320\\
0.9257&1.3886
\end{bmatrix}
\]

The output has shape \(N\times d_v\). It is not the attention matrix: \(A\) contains weights, while \(Y\) contains the resulting weighted value vectors. A value does not decide which key is relevant; it contributes only after Q and K have produced the weights.

![The original scaled dot-product attention diagram showing query-key multiplication, scaling, an optional mask, softmax, and multiplication by values](/articles/images/attention-is-all-you-need-scaled-dot-product.png "Scaled dot-product attention, Figure 2 (left)")

Figure 2 (left) from Vaswani et al., [“Attention Is All You Need” (2017)](https://arxiv.org/abs/1706.03762), reproduced with attribution.

## Minimal PyTorch version

This code uses the same example. `nn.Linear` stores weights as `[out_features, in_features]`; therefore, its stored weight is the transpose of the \(W\) matrix in the equations.

```python
import math
import torch
from torch import nn

X = torch.tensor([
    [1.0, 0.0],
    [0.0, 1.0],
    [1.0, 1.0],
])

q_proj = nn.Linear(2, 2, bias=False)
k_proj = nn.Linear(2, 2, bias=False)
v_proj = nn.Linear(2, 2, bias=False)

with torch.no_grad():
    q_proj.weight.copy_(torch.tensor([[1.0, 1.0], [0.0, 1.0]]))
    k_proj.weight.copy_(torch.tensor([[1.0, 0.0], [1.0, 1.0]]))
    v_proj.weight.copy_(torch.tensor([[1.0, 0.0], [0.0, 2.0]]))

Q, K, V = q_proj(X), k_proj(X), v_proj(X)
scores = Q @ K.transpose(-2, -1)
weights = torch.softmax(scores / math.sqrt(Q.size(-1)), dim=-1)
output = weights @ V

print("Attention weights:\n", weights)
print("Output:\n", output)
```

The key operations are `Q @ K.transpose(-2, -1)` and `weights @ V`. `dim=-1` tells softmax to normalize the last dimension of the score tensor—which is the key-position dimension—so each query row sums to one. The expected weights and output are the matrices shown above.

This is the core calculation, not a full Transformer layer. Real layers also handle batches, multiple heads, masks, residual connections, normalization, and feed-forward networks. PyTorch’s [`scaled_dot_product_attention`](https://docs.pytorch.org/docs/2.15/generated/torch.nn.functional.scaled_dot_product_attention.html) exposes the attention operation and may select optimized implementations.

## Multiple heads, masks, and cross-attention

With \(H\) heads, a model learns a separate set of Q, K, and V projections for each head. Each head computes attention in its own feature subspace; the head outputs are concatenated and transformed by an output projection \(W_O\):

\[
\operatorname{MultiHead}(Q,K,V)
=\operatorname{Concat}(\operatorname{head}_1,\ldots,\operatorname{head}_H)W_O
\]

A common design uses per-head dimensions \(d_k=d_v=D/H\). Heads can learn different patterns, but one head is not guaranteed to have a single stable, human-readable purpose. See the [original paper](https://arxiv.org/abs/1706.03762) or PyTorch’s [`MultiheadAttention` documentation](https://docs.pytorch.org/docs/2.15/generated/torch.nn.MultiheadAttention.html).

Masks remove unavailable keys before softmax. A **padding mask** excludes padding tokens; a **causal mask** excludes future positions so an autoregressive decoder cannot use tokens it has not generated yet.

In **self-attention**, Q, K, and V come from the same sequence. In **cross-attention**, Q comes from one sequence (often a decoder), while K and V come from another (often an encoder). If the query length is \(N\) and source length is \(M\), the cross-attention score matrix has shape \(N\times M\).

## Cost and interpretation

For dense self-attention over \(N\) positions, \(QK^\top\) has \(N^2\) scores. Per head, calculating those scores costs \(O(N^2d_k)\), and applying the weights to values costs \(O(N^2d_v)\). Storing the full score or weight matrix takes \(O(N^2)\) space. These are attention-operation costs, not the full Transformer-layer cost.

A high attention weight means a value received a large share of the weighted sum for that query. It does **not**, by itself, prove that the token caused the model’s final prediction or reveal a complete explanation of the model.

## Further reading

- Vaswani et al., [“Attention Is All You Need” (2017)](https://arxiv.org/abs/1706.03762) — original scaled dot-product and multi-head formulations.
- PyTorch, [`scaled_dot_product_attention`](https://docs.pytorch.org/docs/2.15/generated/torch.nn.functional.scaled_dot_product_attention.html) and [`MultiheadAttention`](https://docs.pytorch.org/docs/2.15/generated/torch.nn.MultiheadAttention.html) — API semantics and implementation details.
- [The Q, K, V Matrices](https://arpitbhayani.me/blogs/qkv-matrices/) — an additional worked introduction to constructing the projections.
- Codecademy, [Transformer Architecture Explained With Self-Attention Mechanism](https://www.codecademy.com/article/transformer-architecture-self-attention-mechanism) — broader context on embeddings, Transformer layers, and masking.
