# Which Die Ends Snakes and Ladders Fastest? Exact Results for D2 to D100 under Three End Rules

**Ryan Morris** · December 2026

Code, data and figures: <https://github.com/hackmods/snakes-ladders-dice>. Interactive companion: <https://ladderlab.behind7proxies.com>.

## Abstract

We ask which fair die, from a two-sided D2 to a hundred-sided D100, finishes a game of Snakes and Ladders in the fewest rounds when 2 to 4 people play, under the three common rules for the last square: *exact landing* (a roll that would pass 100 is lost), *bounce back* (the excess is counted back down from 100) and *pass to win* (reaching or passing 100 wins). Each token moves as an absorbing Markov chain, and because tokens never interact, a race between $k$ players reduces to products of single-token probabilities (Theorem 1). We compute every quantity exactly, summing the geometric tail in closed form, and prove the shape of the answer. Under pass to win on a bare board, bigger dice are always faster and the expected number of rolls is $(1 + 1/n)^{m-1}$ for an $n$-sided die when $n \ge m-1$ (Theorems 3 and 4), but snakes and ladders can reverse this, to the point that a D2 beats a D100 (Proposition 5). Under exact landing or bounce back, no roll finishes with probability above $1/n$, so the D100 game is exactly geometric on every board: 100 expected rolls for one player and $1/(1-0.99^2) \approx 50.25$ rounds for two (Theorem 6 and Corollary 6). On a bare board both rules give $\mathbb{E}[L_n] = n + \mathbb{E}[\tau_n]$, where $L_n$ is the number of rolls one player needs and $\tau_n$ the number needed to come within reach of 100; Wald's identity then confines the single-player optimum to D10 to D19 (Theorems 7 and 8). A renewal approximation, $\mathbb{E}[L_n] \approx n + (6m - 4n - 2)/(3(n+1))$, is accurate to $2 \times 10^{-7}$ rolls for every die up to D13; it puts the optimum near $\sqrt{2m} - 1$, and the best die, D13, takes $26 - 1.9 \times 10^{-7}$ rolls. A player who may switch dice every roll does far better: on the bare board with exact landing the optimal plan is to roll the die whose size equals the distance left, for $H_{100} + \tfrac12 \approx 5.687$ expected rolls (Theorem 9). For 1 to 8 players on a bare board with exact landing, the best die is $\lfloor \sqrt{2mk} - 1 \rfloor$ (D19, D23 and D27 for 2, 3 and 4 players), a pattern we observe but do not prove. Limited to a D&D set (D2, D4, D6, D8, D12, D20, D100), the answer is the D20 for exact landing and bounce back and the D100 for pass to win, at a cost of at most 1.8 rounds for two players on three of our four boards. Every result carries a label saying whether it is proved, proved for the cases listed, an approximation with its error, or a numerical observation. Every number in this paper is produced by one script and checked by tests, including an independent joint-chain computation and Monte Carlo simulation.

## 1. The question in one paragraph

Rolling a bigger die moves you further, so it should finish the game sooner. That is true when passing 100 counts: the D100 wins outright on every board we tried and averages about 2.25 rounds for two players. It is false when you must land exactly on 100. Then a big die gets you near the top quickly, but from there only one face finishes, so each roll is a $1/n$ lottery ticket. The best die balances the two effects. On the house board in this study (Garden Party, Figure 1) the fastest dice for two players are a D21 with exact landing (19.4 rounds), a D27 with bounce back (22.9 rounds) and a D100 with pass to win (2.25 rounds). The familiar D6 takes 28.8, 41.3 and 24.0 rounds. If you only own a D&D set, roll the D20 for exact landing or bounce back (19.6 and 24.7 rounds) and the D100 for pass to win.

![Figure 1. Expected rounds for every die on Garden Party with two players, under the three end rules.](../figures/fig1-garden-rules.svg)

**How to read this paper.** Each lemma, theorem and proposition is preceded by a box that says what it means in plain words, and ends with one of four labels:

- *proved*: a complete proof is given;
- *proved for these cases*: exact for the boards or dice listed, by a hand calculation or an exact computation, but not proved in general;
- *approximation (error shown)*: a formula that is not exact on the 100-square board, with its measured error;
- *numerical observation*: a pattern seen in every case we computed, with no proof.

Section 2.3 works one small board by hand, so the reader can see every idea in the paper at a size where all the numbers fit on a page.

## 2. Model

**Board.** Squares $0, 1, \dots, m$ with $m = 100$; tokens start on 0 and the game ends when one reaches $m$. A board is a set of *jumps* from one square to another, both between 1 and $m - 1$: a ladder if it goes up, a snake if it goes down. Landing on the start of a jump moves the token to its end, following chains of jumps. No jump starts on or leads to $m$.

**Die.** The die D$n$ is uniform on the faces $\{1, \dots, n\}$, for $n = 2, \dots, 100$. All players use the same die except in Section 6.

**End rules.** From square $s$ a roll showing face $f$ reaches $s + f$. If $s + f \le m$ the token moves there (then follows any jump). If $s + f > m$:

- *exact*: the token stays on $s$;
- *bounce*: the token moves to $2m - s - f$, counting back down from $m$ (then follows any jump);
- *pass*: the token moves to $m$ and wins.

**Play.** $k$ players roll in a fixed order, seat 1 first. A *round* is one roll by each player; the game ends on the roll that brings any token to $m$, and we count the round in which that happens. Tokens do not interact. $L$ is the number of rolls one token needs when it plays alone, and $G$ is the number of rounds in a game of $k$ players.

**Boards studied.** Four original boards (Figure 2): Garden Party (9 ladders, 10 snakes, three snakes in the 90s), Viper Pit (4 ladders, 16 snakes), Skyline (12 ladders, 4 snakes) and the Bare Board (none). Their jumps are listed in `data/boards.json`. Two small boards appear in Section 4: *One Ladder* (a ladder from 2 to 99) and the *Gauntlet* (the same ladder plus a snake from every square $3, \dots, 98$ down to 1).

![Figure 2. The four boards. Ladders gold, snakes red; 100 is top left.](../figures/boards.svg)

### 2.1 Notation

Every symbol below keeps one meaning throughout the paper. No letter is used in both its capital and lowercase form for different things. The "D" in a die's name, as in D6 or D$n$, is part of the name, not a variable. Letters used inside a single proof (a constant $C$, a probability $\varepsilon$, a rate $\theta$) are defined where they appear. A subscript on $L$ is always a die size; seat $j$'s token is written $L^{(j)}$.

| Symbol | Meaning | Example |
|---|---|---|
| $m$ | the goal square | 100 |
| $s$ | a square, the token's position | 37 |
| $d$ | distance left to the goal, $m - s$ | 63 |
| $n$ | number of faces on the die D$n$ | 6 for a D6 |
| $f$ | a face shown by one roll, from 1 to $n$ | 4 |
| $X_t$, $X$ | the face shown by the $t$-th roll, or by a generic roll: a random number | |
| $t$ | a count of rolls or of rounds | |
| $k$ | number of players | 2 |
| $j$, $i$ | seat numbers; seat 1 rolls first | |
| $L$, $L_n$ | rolls one token needs to reach $m$ playing alone (with a D$n$; in Section 6, with a strategy) | on average 26.00 for a D13, bare board, exact landing |
| $G$ | rounds in a game of $k$ players | on average 18.39 for two D19s, same board |
| $A(t)$, $A_j(t)$ | $\Pr(L > t)$: the chance a token (seat $j$'s) is still playing after $t$ rolls | $A(0) = 1$ |
| $Z_n$ | the finishing zone of D$n$: squares $m - n$ to $m - 1$ | squares 94 to 99 for a D6 |
| $\tau_n$ | rolls needed to first enter the zone $Z_n$ | |
| $W$ | rolls spent waiting in the zone for the one finishing face | on average $n$ |
| $\Delta$ | distance left at the moment the token enters the zone | between 1 and $n$ |
| $O$ | overshoot: how far past square $m - n$ the token enters the zone | between 0 and $n - 1$ |
| $\lambda(d)$ | expected rolls from distance $d$ with one die, exact landing, bare board (Section 2.3) | $\lambda(10) \approx 6.84$ for a D3 when $m = 10$ |
| $\mu(d)$ | expected rolls to cover distance $d$ with pass to win, bare board | |
| $V(d)$ | least expected rolls from distance $d$ when the die may change every roll | $V(100) \approx 5.687$ |
| $Q(d, n)$ | expected rolls if you roll D$n$ once from distance $d$, then play optimally | |
| $H_d$ | the harmonic number $1 + \tfrac12 + \dots + \tfrac1d$ | $H_{100} \approx 5.187$ |
| $\rho$ | the factor by which $A(t)$ shrinks per roll in the long run | |
| $\Pr$, $\mathbb{E}$ | probability and expected value; $\mathbb{E}_s$ starts the token on square $s$ | |

### 2.2 Toolbox

The proofs lean on six standard tools. Each is stated here in one line, with a reference.

- **Absorbing Markov chain.** The token's next square depends only on its current square, and square $m$ is a trap it never leaves; how long such a chain takes to be absorbed is classical (Kemeny and Snell 1960, Ch. 3).
- **Coupling.** To compare two random processes, drive both with the same random numbers; if one is then ahead of the other on every outcome, it is ahead in distribution (Lindvall 1992).
- **Wald's identity.** If you add up independent rolls with mean $\mathbb{E}[X]$ and stop by a rule that cannot see the future, the expected total is (expected number of rolls) $\times\ \mathbb{E}[X]$ (Wald 1944).
- **Renewal theorem.** For a walk with positive integer steps, the amount by which it first overshoots a distant level settles down to a fixed distribution, in which an overshoot of $b$ has probability $\Pr(X > b)/\mathbb{E}[X]$, where $X$ is one step (Feller 1968, Ch. XIII).
- **Bellman equation.** In a stochastic shortest-path problem, the best expected cost from each state is the best over actions of one step's cost plus the best expected cost from where that step leads (Bertsekas and Tsitsiklis 1991).
- **Submartingale verification.** A guessed value function that no single action can beat is a true lower bound on every strategy's cost, because "cost so far plus guessed cost to go" can only drift upward (Williams 1991, Ch. 10).

### 2.3 A worked example by hand

Take a 10-square bare board ($m = 10$, no snakes or ladders) with exact landing and one player. Let $\lambda(d)$ be the expected number of rolls to finish from distance $d$.

*Near the goal.* If $d \le n$, exactly one face of D$n$ finishes, rolls below $d$ move the token closer but still within reach, and rolls above $d$ are lost. Each roll finishes with chance exactly $1/n$ wherever the token is, so $\lambda(d) = n$: a D2 needs 2 rolls on average from distance 1 or 2, and a D3 needs 3 from distance 1, 2 or 3.

*Further away.* If $d > n$, no roll can overshoot, every face is equally likely, and

$$\lambda(d) = 1 + \frac1n \bigl[\lambda(d-1) + \dots + \lambda(d-n)\bigr].$$

With a D2:

| Distance $d$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| $\lambda(d)$, D2 | 2 | 2 | 3 | 3.5 | 4.25 | 4.875 | 5.5625 | 6.21875 | 6.890625 | 7.5546875 |

For example $\lambda(3) = 1 + \tfrac12(2 + 2) = 3$ and $\lambda(4) = 1 + \tfrac12(3 + 2) = 3.5$. From the start, the D2 needs $967/128 = 7.5546875$ rolls on average.

With a D3:

| Distance $d$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| $\lambda(d)$, D3 | 3 | 3 | 3 | 4 | 13/3 | 43/9 | 145/27 | 472/81 | 1537/243 | 4987/729 |

For example $\lambda(4) = 1 + \tfrac13(3 + 3 + 3) = 4$ and $\lambda(5) = 1 + \tfrac13(4 + 3 + 3) = 13/3$. From the start, the D3 needs $4987/729 \approx 6.8409$ rolls, so on this board the D3 beats the D2.

This small board shows every idea of Section 5. The D3 spends on average 3 rolls waiting in its zone (squares 7, 8 and 9) and $6.8409 - 3 = 3.8409$ rolls walking there (Theorem 7). Wald's identity brackets the answer between $3 + 2 \cdot 7/4 = 6.5$ and $3 + 2 \cdot 9/4 = 7.5$ (Theorem 8(a)). The renewal approximation gives $3 + 46/12 \approx 6.8333$, off by $0.0075$; for the D2 it gives $2 + 50/9 \approx 7.5556$, off by $0.0009$ (Theorem 8(b)). The same recurrence gives $6965/1024 \approx 6.8018$ for a D4, the best die on this board, and $7.0736$ for a D5. Note that $\lfloor \sqrt{2m} - 1 \rfloor = 3$ here, so the "floor rule" that holds for every case on the 100-square board (Section 5) already fails for one player on a 10-square board: it is a numerical observation, not a law. Each of these numbers is checked by `tests/worked-example.test.ts`.

### 2.4 When does the game end?

> **In words.** A token is sure to finish eventually unless it can get stuck somewhere it can never escape. If it cannot get stuck, long games are exponentially rare.
>
> **Status:** proved.

**Lemma 1 (termination).** Fix a board, rule and die. Then $L < \infty$ with probability 1 if and only if every square the token can reach from 0 can itself reach $m$. In that case $\Pr(L > t) \le C \theta^t$ for some constant $C$ and some $\theta < 1$, and every moment of $L$ is finite.

*Proof.* This is the standard classification of a finite absorbing Markov chain (Kemeny and Snell 1960, Ch. 3). If some reachable square $s$ cannot reach $m$, the token reaches $s$ with positive probability and then never finishes. Conversely, suppose every reachable square can reach $m$. From each of these finitely many squares there is a sequence of at most $m$ rolls that finishes, and we let $\varepsilon > 0$ be the smallest probability of such a sequence. Then each block of $m$ rolls finishes with probability at least $\varepsilon$, whatever happened before (the chain has no memory), so $\Pr(L > t) \le (1 - \varepsilon)^{\lfloor t/m \rfloor}$. This is of the form $C\theta^t$ with $\theta = (1-\varepsilon)^{1/m}$ and $C = 1/(1-\varepsilon)$, and a geometric tail makes every moment finite. $\square$

The condition fails more often than one might think. With exact landing, a D2 cannot finish on 37 of 200 random boards with 8 ladders and 10 snakes (`data/verification.json`), and in every one of those cases the reason is two adjacent snake heads: a D2 can never step over both. Pass to win is not immune: snakes on 98 and 99 trap a D2 forever. Our code checks the condition before computing anything and reports an infinite expected length when it fails.

## 3. Races

Write $A_j(t) = \Pr(L^{(j)} > t)$ for the chance that the token in seat $j$ is still playing after $t$ of its own rolls, where $L^{(j)}$ is its finishing time when it plays alone.

> **In words.** Because tokens never touch each other, the chance that a whole game is still going is just the product of each player's chance of still going. So to analyse a race we only need to analyse one token at a time.
>
> **Status:** proved.

**Theorem 1 (race decomposition).** With independent tokens,

$$\Pr(G > t) = \prod_{j=1}^{k} A_j(t), \qquad \mathbb{E}[G] = \sum_{t \ge 0} \prod_{j=1}^{k} A_j(t),$$

and seat $j$ wins on its $(t+1)$-th roll with probability

$$\prod_{i < j} A_i(t+1) \,\bigl(A_j(t) - A_j(t+1)\bigr) \prod_{i > j} A_i(t).$$

*Proof.* The game lasts more than $t$ rounds exactly when no token has finished within its first $t$ rolls, and the tokens are independent, so the probabilities multiply. The expected value of a count is the sum of the chances that it exceeds $0, 1, 2, \dots$, which gives $\mathbb{E}[G]$. Seat $j$ wins on its $(t+1)$-th roll exactly when the seats before it have survived $t + 1$ rolls each, the seats after it have survived $t$ each (they have not yet rolled in round $t + 1$), and token $j$ finishes on roll $t + 1$. $\square$

So a whole race needs only one survival curve per player. We compute $A(t)$ by pushing the probability distribution of the token forward one roll at a time. By Lemma 1 the tail shrinks geometrically, and in practice the ratio $A(t+1)/A(t)$ settles at a constant $\rho$ (the spectral radius of the part of the transition matrix between unfinished squares). Once the ratio is constant to $10^{-12}$ for 12 rolls and $A(t) < 10^{-4}$, the remaining tail is summed exactly as a geometric series; otherwise the iteration simply continues until $A(t) < 10^{-10}$. The same tail closes the sums in Theorem 1.

> **In words.** When everyone rolls the same die, rolling earlier is never a disadvantage: seat 1 wins at least as often as seat 2, seat 2 at least as often as seat 3, and so on.
>
> **Status:** proved.

**Theorem 2 (first-mover advantage).** If all players use the same die, then $\Pr(\text{seat } j \text{ wins}) \ge \Pr(\text{seat } j+1 \text{ wins})$ for $1 \le j \le k - 1$.

*Proof.* With the same die every seat has the same curve $A$. By Theorem 1, the chance that seat $j$ wins on its $(t+1)$-th roll is

$$A(t+1)^{\,j-1}\,\bigl(A(t) - A(t+1)\bigr)\,A(t)^{\,k-j},$$

and for seat $j+1$ one factor $A(t)$ becomes $A(t+1)$. Subtracting, the advantage of seat $j$ over seat $j+1$ on roll $t + 1$ is

$$A(t+1)^{\,j-1}\, A(t)^{\,k-j-1}\, \bigl(A(t) - A(t+1)\bigr)^2 \ge 0,$$

a square times probabilities. Summing over $t$ proves the claim. $\square$

The edge is small when games are long and large when they are short (Figure 6): with exact landing and D6s on Garden Party, seat 1 of 2 wins 50.7% of games; with pass to win and D100s it wins 68.4%, since the D100 often ends the game on its first or second roll.

## 4. Pass to win

> **In words.** With no snakes or ladders and pass to win, a die with at least 99 faces needs about 2.7 rolls on average. The number comes from the same maths that says you need on average $e \approx 2.718$ random numbers between 0 and 1 before their sum passes 1.
>
> **Status:** proved.

**Theorem 3 (bare board, closed form).** On a bare board with pass to win, let $\mu(d)$ be the expected number of rolls of a D$n$ to cover a distance $d$. Then $\mu(0) = 0$ and

$$\mu(d) = 1 + \frac{1}{n} \sum_{f=1}^{\min(n,\, d-1)} \mu(d - f).$$

If $d \le n + 1$ then $\mu(d) = (1 + 1/n)^{d-1}$. In particular, for $n \ge m - 1$,

$$\mathbb{E}[L_n] = \left(1 + \frac1n\right)^{m-1},$$

which is $1.01^{99} \approx 2.678$ for the D100 on the 100-square board and tends to $e$ as $n = m - 1 \to \infty$.

*Proof.* Look at the first roll. A face $f < d$ leaves distance $d - f$; a face $f \ge d$ finishes and costs nothing more. That is the recurrence. If $d \le n + 1$, every distance from 1 to $d - 1$ can be left by some face, so $\mu(d) = 1 + \frac1n\bigl[\mu(1) + \dots + \mu(d-1)\bigr]$. Subtracting the same equation for $d - 1$ leaves $\mu(d) - \mu(d-1) = \mu(d-1)/n$, that is $\mu(d) = (1 + 1/n)\,\mu(d-1)$, for $2 \le d \le n + 1$. Since $\mu(1) = 1$, the formula follows. $\square$

This is the discrete version of the classical fact that, on average, $e$ uniform random numbers are needed for their sum to pass 1 (Russell 1991).

> **In words.** With no snakes or ladders and pass to win, a bigger die is never slower, for any number of players, so the D100 is the best die.
>
> **Status:** proved.

**Theorem 4 (bare board, monotone).** On a bare board with pass to win, $L_{n+1}$ is stochastically smaller than $L_n$ for every $n$: $\Pr(L_{n+1} > t) \le \Pr(L_n > t)$ for all $t$. Hence, for any number of players, the expected number of rounds and every quantile of $G$ are non-increasing in $n$, and the D100 is optimal.

*Proof.* We use a coupling: roll both dice with the same random numbers. Let $U_1, U_2, \dots$ be independent and uniform on $(0, 1]$, and let the $t$-th roll be $\lceil n U_t \rceil$ for the D$n$ and $\lceil (n+1) U_t \rceil$ for the D$(n+1)$; each is uniform on its faces. Then the bigger die shows at least as much on every roll. On a bare board with pass to win, the position after $t$ rolls is $\min(m, X_1 + \dots + X_t)$, which can only increase when any roll increases. So on every outcome the bigger die's token is at least as far along, and finishes no later: $L_{n+1} \le L_n$. Taking probabilities gives the stochastic order. By Theorem 1, $\Pr(G > t) = A(t)^k$, which is then non-increasing in $n$ for every $t$. $\square$

The coupling breaks as soon as the board has jumps, because a smaller roll can land on a ladder that a larger roll misses.

> **In words.** Snakes and ladders can make a bigger die slower even with pass to win. On a board built to punish big dice, the humble D2 beats every other die, the D100 included.
>
> **Status:** proved for these cases. The D2 and D100 values in (b) are worked by hand below; the other values come from exact linear solves for each die.

**Proposition 5 (jumps break monotonicity).** With pass to win:

(a) On *One Ladder* (2 to 99, no snakes), $\mathbb{E}[L_2] = 665/36 \approx 18.47$ but $\mathbb{E}[L_3] \approx 28.85$. The D100 (2.66) is still best.

(b) On the *Gauntlet*, $\mathbb{E}[L_2] = 3$, while every larger die needs more than 3 rolls, and $\mathbb{E}_0[L_{100}] = 25.755$.

*Proof of (b) for the D2 and the D100.* Write $\mathbb{E}_s[L]$ for the expected rolls from square $s$, and condition on the first roll. With a D2 from 0, a 2 climbs the ladder to 99 and a 1 reaches square 1; from 1, a 1 climbs the ladder via square 2 and a 2 hits the snake on 3 and returns to 1; from 99 any roll wins. So $\mathbb{E}_{99}[L] = 1$, $\mathbb{E}_1[L] = 1 + \tfrac12 \mathbb{E}_1[L] + \tfrac12 \mathbb{E}_{99}[L]$, giving $\mathbb{E}_1[L] = 3$, and $\mathbb{E}_0[L] = 1 + \tfrac12 \mathbb{E}_1[L] + \tfrac12 \mathbb{E}_{99}[L] = 3$. With a D100 from 1, the faces 1 and 98 reach 99, the faces 99 and 100 win and the other 96 return to 1, so $\mathbb{E}_1[L] = 1 + 0.96\, \mathbb{E}_1[L] + 0.02$, giving $\mathbb{E}_1[L] = 25.5$. From 0, a 100 wins, a 2 or 99 reaches 99, and the other 97 faces lead to 1, so $\mathbb{E}_0[L_{100}] = 1 + 0.97 \times 25.5 + 0.02 = 25.755$. The dice from D3 to D99, and the values in (a), solve linear systems of the same kind, one equation per square, and are computed in `tests/theorems.test.ts`. $\square$

On all four study boards the D100 is nevertheless the fastest die with pass to win, for every number of players (Table 1).

## 5. Exact landing and bounce back

> **In words.** When you must land exactly, only one face of the die can ever finish the game, so no roll has better than a $1/n$ chance. A D$n$ therefore needs at least $n$ rolls on average, however lucky the board.
>
> **Status:** proved.

**Theorem 6 (a ceiling on luck).** With exact landing or bounce back, on any board, every roll finishes with probability at most $1/n$. Hence

$$\Pr(L_n > t) \ge \left(1 - \frac1n\right)^t, \qquad \mathbb{E}[L_n] \ge n, \qquad \mathbb{E}[G] \ge \frac{1}{1 - (1 - 1/n)^k}.$$

*Proof.* No jump leads to $m$, so a roll from square $s$ finishes only if $s + f = m$ exactly, which is one face out of $n$ (or none, when $m - s > n$). Under both rules every other roll leaves the token below $m$. So each roll, whatever happened before, survives with probability at least $1 - 1/n$, and multiplying over $t$ rolls gives the first bound. Summing it over $t = 0, 1, 2, \dots$ gives the second, $\sum_t (1 - 1/n)^t = n$. For the third, Theorem 1 gives $\Pr(G > t) \ge (1 - 1/n)^{kt}$, and summing this geometric series gives the bound. $\square$

> **In words.** A D100 can finish from every square, always with exactly one face, so every roll is a 1-in-100 lottery ticket whatever the board looks like.
>
> **Status:** proved.

**Corollary 6 (the D100 is a geometric clock).** With exact landing or bounce back, if $n \ge m$, every square $s < m$ is within one roll of $m$, so every roll finishes with probability exactly $1/n$, whatever the board. Then $L_n$ is exactly Geometric$(1/n)$, and with a D100 one player needs 100 rolls on average and $k$ players need $1/(1 - 0.99^k)$ rounds: 50.25, 33.67 and 25.38 rounds for 2, 3 and 4 players on every board (Figure 3). The expected number of rolls by everybody together is 100 for any $k$.

![Figure 3. Exact landing on all four boards, two players. All curves meet at the D100, which is the same geometric clock on every board.](../figures/fig2-boards-exact.svg)

Call $Z_n = \{m - n, \dots, m - 1\}$ the *finishing zone* of D$n$: the squares from which one face lands exactly on $m$.

> **In words.** A game with exact landing has two phases: walking up to the zone where one face can finish, and then waiting for that face. If no snake or ladder sits in the zone, the wait takes $n$ rolls on average, and bounce back and exact landing give exactly the same game.
>
> **Status:** proved.

**Theorem 7 (zone decomposition).** Suppose $n < m$ and no jump starts in $Z_n$. Let $\tau_n$ be the first time the token is in $Z_n$. Under exact landing and under bounce back,

$$L_n = \tau_n + W,$$

where the wait $W$ is Geometric$(1/n)$ and independent of $\tau_n$, and $\tau_n$ has the same distribution under both rules. In particular the two rules give the same distribution of $L_n$, and $\mathbb{E}[L_n] = \mathbb{E}[\tau_n] + n$. (If snakes can stop the token from ever reaching the zone, then on that event $\tau_n = L_n = \infty$ and both sides are infinite; the statement about $W$ is on the event $\tau_n < \infty$.)

*Proof.* Before $\tau_n$ the token is below $m - n$, so no roll can pass $m$ and both rules move it identically. Once in $Z_n$ at square $s$: under exact landing, faces below $m - s$ move it forward within $Z_n$, the face $m - s$ finishes, and larger faces leave it in place; under bounce back, a face $f > m - s$ lands on $2m - s - f \ge m - n$, again inside $Z_n$. Since no jump starts in $Z_n$, the token never leaves the zone, and from every square of the zone exactly one face of $n$ finishes. So after $\tau_n$ each roll is a fresh $1/n$ chance whatever the path, and the remaining time $W$ is Geometric$(1/n)$, with mean $n$. $\square$

The hypothesis matters. Garden Party has snakes on 93, 95 and 98, inside $Z_6$, and there bounce back is much slower than exact landing (41.3 against 28.8 rounds with D6s, two players): bouncing drops tokens onto snakes that staying put would have avoided.

> **In words.** On a bare board, the walk to the zone takes about $2m/(n+1)$ rolls, since each roll moves $(n+1)/2$ squares on average, and the wait in the zone takes $n$. Part (a) pins the total down to within 2 rolls for every die. Part (b) is a sharper formula that becomes exact as the board grows; on the 100-square board it is an approximation, extremely good for small dice.
>
> **Status:** (a) proved. (b) the limit is proved; at $m = 100$ the formula is an *approximation (error shown)*: the error is below $2 \times 10^{-7}$ rolls for every die up to D13, below $4 \times 10^{-5}$ up to D20 and below $2 \times 10^{-3}$ up to D30, and grows to 0.33 for the D99 (`data/bare-exact-bounds.csv`).

**Theorem 8 (bare board, exact landing or bounce back).** For $2 \le n \le m - 1$:

(a) $$n + \frac{2(m - n)}{n + 1} \;\le\; \mathbb{E}[L_n] \;\le\; n + \frac{2(m - 1)}{n + 1}.$$

(b) For fixed $n$, as $m \to \infty$,

$$\mathbb{E}[L_n] = n + \frac{6m - 4n - 2}{3(n + 1)} + \text{(an error that tends to 0)}.$$

*Proof.* (a) By Theorem 7, $\mathbb{E}[L_n] = n + \mathbb{E}[\tau_n]$, so we need the expected walk to the zone. Before $\tau_n$ the token is below $m - n$ and no roll can pass $m$, so its position is simply the running total $X_1 + \dots + X_t$ of independent rolls, each with mean $(n + 1)/2$. The token enters the zone on the first roll that brings this total to $m - n$ or more; since each roll moves at least one square, this happens within $m - n$ rolls. Let $\Delta$ be the distance left at that moment, so the total is $m - \Delta$, with $1 \le \Delta \le n$. *Wald's identity* says that the expected total equals the expected number of rolls times the mean roll, because the decision to stop never looks at future rolls:

$$\mathbb{E}[\tau_n]\,\frac{n + 1}{2} = m - \mathbb{E}[\Delta].$$

Putting $\mathbb{E}[\Delta] = n$ and $\mathbb{E}[\Delta] = 1$ gives the two bounds.

(b) We now need $\mathbb{E}[\Delta]$ more precisely. Let $O = (X_1 + \dots + X_{\tau_n}) - (m - n)$ be the overshoot: how far past square $m - n$ the token lands when it enters the zone, between 0 and $n - 1$. Then $\Delta = n - O$. The *renewal theorem* describes the overshoot of a walk with positive integer steps over a distant level. Its condition is that the step sizes have no common factor above 1, which holds since a step of 1 is possible. As $m \to \infty$ the overshoot then settles to the distribution

$$\Pr(O = b) = \frac{\Pr(X > b)}{\mathbb{E}[X]} = \frac{2(n - b)}{n(n + 1)}, \qquad 0 \le b \le n - 1$$

(Feller 1968, Ch. XIII), where $X$ is one roll. Intuitively, a long step is more likely to be the one that crosses the level, and a step of size $X$ crosses with an overshoot that is equally likely to be any of $0, \dots, X - 1$. This distribution has mean $(n - 1)/3$; since $O$ is bounded, its mean converges too, so $\mathbb{E}[\Delta] \to n - (n-1)/3 = (2n + 1)/3$. Substituting into Wald's identity,

$$\mathbb{E}[\tau_n] = \frac{2\bigl(m - (2n+1)/3\bigr)}{n + 1} + \text{(error)} = \frac{6m - 4n - 2}{3(n+1)} + \text{(error)},$$

which gives (b). $\square$

The bounds of (a) are only $2(n - 1)/(n + 1) < 2$ rolls apart, which is already enough to locate the optimum: the smallest upper bound over $n$ is $27.14$ at $n = 13$, and only $n = 10, \dots, 19$ have lower bounds below it, while the D100 needs 100 rolls (Corollary 6). So the single-player optimum is proved to be one of D10 to D19.

Part (b) is far more accurate at $m = 100$ than its limit statement promises. Numerically, its error shrinks geometrically as $m$ grows (as expected for steps of bounded size), and on the 100-square board it is below $10^{-13}$ for $n \le 6$, $3 \times 10^{-9}$ for D10 and $1.9 \times 10^{-7}$ for D13 (Figure 4, `data/bare-exact-bounds.csv`). The approximation equals $26$ exactly at $n = 13$, and an exact rational computation gives the true value

$$\mathbb{E}[L_{13}] = 25.999\,999\,807\ldots,$$

a fraction whose reduced denominator has 96 digits. Writing the approximation as $(n + 1) + (6m + 2)/(3(n + 1)) - 7/3$ shows it is minimised at $n + 1 = \sqrt{2m + 2/3}$, that is $n \approx 13.17$ for $m = 100$. So the single-player sweet spot is near $\sqrt{2m} - 1$: the first term is the cost of waiting in the zone, the second the cost of walking there.

![Figure 4. Bare board, exact landing: the exact expected rolls between the bounds of Theorem 8(a).](../figures/fig3-bare-bounds.svg)

**More players.** The same picture explains why the best die grows with the table. Walking to the zone takes about $2m/(n + 1)$ rounds whoever is rolling, but once all $k$ tokens are in the zone the game ends in about $n/k$ rounds, since each round gives $k$ independent $1/n$ chances. Minimising $2m/(n + 1) + n/k$ gives $n + 1 \approx \sqrt{2mk}$. This is a heuristic, not a proof: it ignores that tokens enter the zone at different times.

> **In words.** On the bare board with exact landing, the best die for $k$ players is $\sqrt{2mk} - 1$ rounded down, in every case we computed (1 to 8 players). We have no proof, and on a 10-square board the rule already fails (Section 2.3).
>
> **Status:** numerical observation.

**Observation 1 (best die for $k$ players).** On the bare board with exact landing and $m = 100$, the fastest die for $k = 1, \dots, 8$ players is D$\lfloor \sqrt{2mk} - 1 \rfloor$ (Table 2).

**Table 2.** Bare board, exact landing: the fastest die for $k$ players.

| Players $k$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Fastest die | D13 | D19 | D23 | D27 | D30 | D33 | D36 | D39 |
| Expected rounds | 26.00 | 18.39 | 14.95 | 12.88 | 11.45 | 10.41 | 9.58 | 8.90 |
| √(2mk) − 1 | 13.14 | 19.00 | 23.49 | 27.28 | 30.62 | 33.64 | 36.42 | 39.00 |

![Figure 5. The fastest die against the heuristic √(2mk) − 1.](../figures/fig4-scaling.svg)

![Figure 6. Seat 1's edge over a fair 50% on Garden Party, two players. It never goes negative (Theorem 2) and grows as games get shorter.](../figures/fig5-seat-advantage.svg)

## 6. The Strategist: a new die every roll

Suppose a player may choose any die from D2 to D100 before each roll. This is a stochastic shortest-path problem with 100 states and 99 actions; we solve it exactly by policy iteration (Howard 1960), evaluating each policy by Gaussian elimination. Proper policies (those that finish with probability 1) exist and every improper policy has infinite cost, so the Bellman equation has a unique solution and it is optimal (Bertsekas and Tsitsiklis 1991).

> **In words.** If you may swap dice before every roll, the best plan on a bare board with exact landing is beautifully simple: always roll the die whose size equals the distance left, so no roll is ever wasted. From the start this needs only about 5.7 rolls on average, against 26 for the best single die.
>
> **Status:** proved (by guessing the answer and verifying it).

**Theorem 9 (bare board, exact landing).** Let $V(d)$ be the least expected number of rolls to finish from distance $d$ when any die from D2 to D$m$ may be chosen before each roll. Then $V(0) = 0$, $V(1) = 2$ and

$$V(d) = H_d + \tfrac12 \quad (2 \le d \le m), \qquad H_d = 1 + \tfrac12 + \dots + \tfrac1d,$$

and the optimal choice from distance $d \ge 2$ is the die D$d$, with D2 at distance 1. From the start, $V(100) = H_{100} + \tfrac12 \approx 5.687$, against 26.0 for the best fixed die.

*Proof.* The proof has two parts: first we check that no single roll of any die can beat the claimed $V$ (the *Bellman equation*), then we show that this makes $V$ a lower bound for every strategy (*verification*).

Let

$$Q(d, n) = 1 + \frac1n\Bigl[\sum_{f=1}^{\min(n, d)} V(d - f) + \bigl(n - \min(n,d)\bigr)\, V(d)\Bigr]$$

be the expected cost of rolling D$n$ once from distance $d$ and then following $V$: one roll, then a face $f \le d$ moves the token to distance $d - f$, and a face above $d$ is lost and leaves it at $d$. We show that $V(d) \le Q(d, n)$ for every die D$n$, with equality at the stated die.

*An identity.* For $d \ge 2$, $\sum_{d' < d} V(d') = d\,(V(d) - 1)$, where the sum is over the smaller distances $d' = 0, 1, \dots, d - 1$. At $d = 2$ both sides are $V(0) + V(1) = 2$. If it holds at $d$, then adding $V(d)$ gives $\sum_{d' \le d} V(d') = (d + 1) V(d) - d$, and the right side at $d + 1$ is $(d + 1)(V(d + 1) - 1) = (d + 1)\bigl(V(d) + \tfrac{1}{d+1} - 1\bigr)$, the same.

*Distance 1.* Only face 1 finishes, so $Q(1, n) - V(1) = 1 + \frac{n-1}{n} \cdot 2 - 2 = 1 - \frac2n \ge 0$, with equality only at $n = 2$.

Now let $d \ge 2$.

*The die D$d$.* Every face moves the token, to each smaller distance with equal chance, so $Q(d, d) = 1 + \frac1d \sum_{d'<d} V(d') = V(d)$ by the identity.

*A larger die, $n > d$.* The faces $1, \dots, d$ act as for D$d$ and the other $n - d$ are wasted: $Q(d, n) = 1 + \frac1n\bigl[d(V(d) - 1) + (n - d) V(d)\bigr] = V(d) + 1 - \frac{d}{n} > V(d)$.

*A smaller die, $n \le d - 2$.* The faces reach the distances $d - n, \dots, d - 1$, so the sum in $Q$ is the sum over all $d' < d$ minus the sum over $d' < d - n$. Since $d - n \ge 2$, the identity applies to both, and

$$Q(d, n) = 1 + \frac1n\Bigl[\sum_{d'<d} V(d') - \sum_{d'<d-n} V(d')\Bigr] = \frac1n\bigl[d\,V(d) - (d - n)V(d - n)\bigr],$$

so $Q(d, n) - V(d) = \frac{d - n}{n}\bigl(V(d) - V(d - n)\bigr) = \frac{d - n}{n}\bigl(H_d - H_{d-n}\bigr) > 0$.

*The die D$(d-1)$.* Here the faces reach every distance from 1 to $d - 1$, so only $V(0) = 0$ drops out of the sum: $Q(d, d - 1) = 1 + \frac{d}{d-1}(V(d) - 1)$ and $Q(d, d-1) - V(d) = \frac{V(d) - 1}{d - 1} > 0$.

So $V$ solves the Bellman equation, with the minimum at the stated die.

*Verification.* Take any strategy, which may choose its dice in any way, even using the past. Let $L$ be its number of rolls and $d_t$ the distance after $t$ rolls, starting from $d_0 = d$. Consider "rolls used so far plus $V$ of where we are now", $Y_t = \min(t, L) + V(d_{\min(t, L)})$. If the game is not over after $t$ rolls and the next roll uses D$n$, the expected change in $Y$ is $Q(d_t, n) - V(d_t) \ge 0$. So $Y_t$ is a *submartingale*: it can only drift upward on average, and $V(d) = Y_0 \le \mathbb{E}[Y_t] = \mathbb{E}[\min(t, L)] + \mathbb{E}[V(d_{\min(t, L)})]$ for every $t$. If $\mathbb{E}[L] = \infty$ there is nothing to prove. Otherwise $L$ is finite with probability 1; let $t \to \infty$: the first term increases to $\mathbb{E}[L]$, and the second tends to $\mathbb{E}[V(d_L)] = V(0) = 0$ because $V$ is bounded by $V(m)$. So $V(d) \le \mathbb{E}[L]$ for every strategy. The stated strategy attains $V$: it finishes within $d$ rolls apart from the wait at distance 1, which has mean 2, so its $\mathbb{E}[L]$ is finite, every inequality above is an equality, and its expected cost is exactly $V(d)$. $\square$

There is a pleasant way to see the formula. Rolling D$d$ from distance $d$ never wastes a roll and sends the token to a uniformly random smaller distance. From any start above $d'$, such a uniform descent visits distance $d'$ with probability exactly $1/(d' + 1)$. (If $\varphi(d)$ is that probability from distance $d$, then $d\,\varphi(d) = 1 + \sum_{d' < d'' < d} \varphi(d'')$, which forces $\varphi(d) = \varphi(d - 1) = \dots = \varphi(d'+1) = 1/(d'+1)$.) Every roll lands on a new, smaller distance, so the number of rolls is the number of distances $0, \dots, d - 1$ visited, and summing the chances $1/(d'+1)$ over $d' = 0, \dots, d - 1$ gives $H_d$ expected rolls. The only flaw is that there is no D1: distance 1 is visited with probability $\tfrac12$ and costs two rolls on average instead of one, which adds $\tfrac12$.

Bounce back does better still, 5.347 rolls on the bare board (a numerical result), because a deliberately large die can bounce a miss to a short distance: from distance 50, a D51 that rolls 51 lands one square below the goal. With pass to win no switching helps on any of our boards (also numerical): the D100 is optimal from every square. Table 3 gives the Strategist on every board, with any die and with only the D&D dice D2, D4, D6, D8, D12, D20 and D100 (Section 7.1). On Garden Party with exact landing the optimal plan (Figure 7) still rolls the die that matches the distance on most squares, but from 74 to 79 it switches to a small die aimed at the foot of the ladder from 80 to 99.

![Figure 7. The Strategist on Garden Party with exact landing: the best die on each square. Darker is bigger.](../figures/fig6-strategist-garden.svg)

## 7. Results on the four boards

Every number in this section is an exact computation (the geometric tail summed in closed form, then rounded for display); the patterns we draw from them are numerical observations about these four boards.

**Table 1.** Fastest die and expected rounds for 2, 3 and 4 players, with the D6 and D100 for comparison (two players). Full results for every die, rule, board and player count are in `data/results.csv`.

| Board | Rule | 2 players | 3 players | 4 players | D6, 2p | D100, 2p |
|---|---|---|---|---|---|---|
| Garden Party | exact | D21, 19.38 | D23, 15.35 | D28, 12.94 | 28.76 | 50.25 |
| Garden Party | bounce | D27, 22.91 | D28, 17.00 | D28, 14.02 | 41.29 | 50.25 |
| Garden Party | pass | D100, 2.25 | D100, 2.09 | D100, 2.02 | 23.99 | 2.25 |
| Viper Pit | exact | D26, 22.33 | D29, 17.22 | D32, 14.37 | 131.80 | 50.25 |
| Viper Pit | bounce | D32, 25.75 | D38, 18.76 | D38, 15.20 | 179.22 | 50.25 |
| Viper Pit | pass | D100, 2.29 | D100, 2.11 | D100, 2.03 | 95.73 | 2.29 |
| Skyline | exact | D15, 16.25 | D19, 13.45 | D24, 11.56 | 19.26 | 50.25 |
| Skyline | bounce | D15, 17.76 | D22, 13.99 | D24, 11.88 | 21.72 | 50.25 |
| Skyline | pass | D100, 2.21 | D100, 2.07 | D100, 2.01 | 15.82 | 2.21 |
| Bare Board | exact | D19, 18.39 | D23, 14.95 | D27, 12.88 | 30.17 | 50.25 |
| Bare Board | bounce | D19, 18.39 | D23, 14.95 | D27, 12.88 | 30.17 | 50.25 |
| Bare Board | pass | D100, 2.24 | D100, 2.09 | D100, 2.02 | 27.58 | 2.24 |

**Table 3.** Expected rolls for one player: the Strategist against the best fixed die.

| Board | Rule | Strategist, any die | Strategist, D&D dice | Best fixed die |
|---|---|---|---|---|
| Garden Party | exact | 6.89 | 8.05 | D17, 29.34 |
| Garden Party | bounce | 6.37 | 6.91 | D21, 39.54 |
| Viper Pit | exact | 10.41 | 15.82 | D23, 36.26 |
| Viper Pit | bounce | 9.61 | 13.95 | D26, 45.03 |
| Skyline | exact | 6.28 | 7.61 | D9, 22.59 |
| Skyline | bounce | 5.75 | 6.41 | D11, 26.94 |
| Bare Board | exact | 5.69 | 6.91 | D13, 26.00 |
| Bare Board | bounce | 5.35 | 5.88 | D13, 26.00 |
| any | pass | = best fixed | = best fixed | D100 |

Four patterns stand out.

1. **The end rule decides everything.** Pass to win always favours the D100; exact landing and bounce back favour a die between D15 and D38 on these boards, growing with the number of players roughly as $\sqrt{2mk}$.
2. **Snakes near the top punish bounce back.** On Viper Pit (snakes on 92, 96 and 99) and Garden Party, bounce back is markedly slower than exact landing and prefers larger dice, which reach the zone with fewer rolls spent among the snakes. Skyline's only snake in the 90s is on 97, so there the two rules nearly agree. On the bare board they agree exactly (Theorem 7).
3. **Small dice can be catastrophic.** On Viper Pit two players with D2s and exact landing need 166,347 rounds on average. A D2 visits about two squares in every three, so it lands on most of the snake heads it passes, and getting past all sixteen in one climb is rare.
4. **D&D dice are nearly as good as the best.** With exact landing and two players, the best of the D&D dice is within 0.4 rounds of the optimum on three boards; on Viper Pit the D20 costs 1.7 rounds (Section 7.1).

### 7.1 D&D dice only

Most tables own a D&D set rather than a D17. Restricting the choice to the D&D dice D2, D4, D6, D8, D12, D20 and D100 gives Table 4 (every value in `data/dnd-dice.csv`). The answer becomes very simple: **roll the D20 when you must land exactly or bounce back, and the D100 when passing 100 counts.** The only exception is Skyline with two players, where the D12 is marginally faster. The last column is the price of the restriction: what the best D&D die costs against the best die from D2 to D100, two players. At the extremes, the D100 turns exact landing and bounce back into the geometric clock of Corollary 6 (50.25 rounds for two players) and the D2 is slower still on three of the boards, while for pass to win the D100 is best.

**Table 4.** D&D dice only: fastest die and expected rounds for 2, 3 and 4 players, and the extra rounds against the best of all dice (two players).

| Board | Rule | 2 players | 3 players | 4 players | Cost, 2p |
|---|---|---|---|---|---|
| Garden Party | exact | D20, 19.63 | D20, 15.82 | D20, 13.80 | 0.25 |
| Garden Party | bounce | D20, 24.67 | D20, 18.80 | D20, 15.83 | 1.77 |
| Garden Party | pass | D100, 2.25 | D100, 2.09 | D100, 2.02 | 0.00 |
| Viper Pit | exact | D20, 24.04 | D20, 19.36 | D20, 16.92 | 1.71 |
| Viper Pit | bounce | D20, 30.36 | D20, 23.24 | D20, 19.64 | 4.61 |
| Viper Pit | pass | D100, 2.29 | D100, 2.11 | D100, 2.03 | 0.00 |
| Skyline | exact | D12, 16.65 | D20, 13.53 | D20, 11.75 | 0.40 |
| Skyline | bounce | D12, 18.22 | D20, 14.53 | D20, 12.43 | 0.46 |
| Skyline | pass | D100, 2.21 | D100, 2.07 | D100, 2.01 | 0.00 |
| Bare Board | exact | D20, 18.42 | D20, 15.12 | D20, 13.44 | 0.03 |
| Bare Board | bounce | D20, 18.42 | D20, 15.12 | D20, 13.44 | 0.03 |
| Bare Board | pass | D100, 2.24 | D100, 2.09 | D100, 2.02 | 0.00 |

![Figure 8. The D&D dice on Garden Party, two players.](../figures/fig7-dnd-dice.svg)

A Strategist limited to the D&D dice also does well (Table 3): on the bare board with exact landing it needs 6.91 expected rolls against 5.69 with every die. The D2 matters here. Near the goal it finishes from distance 1 or 2 with probability ½ per roll, where the next smallest D&D die, the D4, gives only ¼.

## 8. Verification

Every number above is computed by `scripts/reproduce.ts`, which writes `data/` and `figures/`; `npm run check` regenerates everything in memory and fails if any byte differs from the committed files. The test suite (`npm test`) checks each result numerically:

- **Two independent exact methods.** Expected lengths from forward iteration with the summed geometric tail agree with a direct solve of the linear equations for the expected rolls from every square to a relative $7.7 \times 10^{-11}$ across all 1,188 board, rule and die combinations.
- **Theorem 1 against a joint chain.** For three board, rule and die combinations, the race formula matches a direct forward iteration of the joint distribution of both tokens over 10,000 states to $10^{-8}$, for mean rounds and for seat 1's win chance.
- **Simulation.** Over 72 configurations, 71 simulated means fall within the 95% interval of the exact value (about 68 expected), with a largest standardised error of 2.59 (`data/monte-carlo.csv`). Fixed seeds make the tests repeatable.
- **Each result.** Lemma 1 on hand-built traps and 60 random boards; Theorem 2 on every board, rule and die tested; Theorem 3 against the recurrence for every die; Theorem 4 as stochastic dominance of every survival curve; Proposition 5 for every die on the Gauntlet; Theorem 6 and Corollary 6 on up to twelve boards (D100 surviving exactly $0.99^t$ to $10^{-9}$); Theorem 7 on the bare board and a board with all jumps below the zone; Theorem 8 for $n = 2, \dots, 99$ and its renewal approximation as $m$ grows; Theorem 9's values, policy and identity at every distance; Observation 1 for 1 to 8 players; and every number in the worked example of Section 2.3, in exact fractions. An exact rational computation (in BigInt) confirms the value for D13 in Section 5.

## 9. Discussion, limitations and open problems

The original intuition, that rolling more should be better unless you must land exactly, is right, and the analysis makes it precise. With pass to win the D100 is best on every realistic board, but not on every board (Proposition 5). With exact landing every roll from the zone is a $1/n$ chance, so very large dice turn the end of the game into a lottery; the D100 game is exactly geometric whatever the board. The best die balances walking to the zone against waiting in it, and lands near $\sqrt{2mk} - 1$ faces.

*Limitations.* The boards are synthetic and original; we make no claim about any commercial board. Tokens are independent: rules where tokens capture or block each other would break Theorem 1. Dice are fair and uniform. We count rounds, not wall-clock time; a hundred-sided die is slower to read than a D6.

*Open problems.*

1. Prove Observation 1: that the $k$-player optimum on the bare board with exact landing is $\lfloor \sqrt{2mk} - 1 \rfloor$ for $m = 100$, or find where it fails. The heuristic of Section 5 suggests an error of $O(1)$ in $n$; Table 2 shows none for $k \le 8$, while the 10-square board of Section 2.3 already breaks the rule for one player.
2. Characterise the boards on which pass to win is monotone in the die, or on which the D100 is optimal. Proposition 5 shows a single ladder is enough to break monotonicity but not optimality.
3. Find a closed form for the Strategist with bounce back on the bare board. Numerically it is 5.347 from the start; the optimal policy mixes matching the distance with deliberate overshoots.
4. The race for players with *different* dice, which Theorem 1 already handles, raises a game-theoretic question: if each player picks a die in turn, what are the equilibria?

## References

- Althoen, S. C., King, L., and Schilling, K. (1993). How long is a game of Snakes and Ladders? *The Mathematical Gazette*, 77(478), 71–76.
- Bertsekas, D. P., and Tsitsiklis, J. N. (1991). An analysis of stochastic shortest path problems. *Mathematics of Operations Research*, 16(3), 580–595.
- Feller, W. (1968). *An Introduction to Probability Theory and Its Applications*, Vol. 1, 3rd ed. Wiley.
- Howard, R. A. (1960). *Dynamic Programming and Markov Processes*. MIT Press.
- Kemeny, J. G., and Snell, J. L. (1960). *Finite Markov Chains*. Van Nostrand.
- Lindvall, T. (1992). *Lectures on the Coupling Method*. Wiley.
- Russell, K. G. (1991). Estimating the value of e by simulation. *The American Statistician*, 45(1), 66–68.
- Wald, A. (1944). On cumulative sums of random variables. *The Annals of Mathematical Statistics*, 15(3), 283–296.
- Williams, D. (1991). *Probability with Martingales*. Cambridge University Press.

---

*Licence.* This paper, the figures and the data are released under CC BY 4.0. The code is MIT-licensed. To cite, see `CITATION.cff`.
