# Which Die Ends Snakes and Ladders Fastest? Exact Results for D2 to D100 under Three End Rules

**Ryan Morris** · December 2026

Code, data and figures: <https://github.com/hackmods/snakes-ladders-dice>. Interactive companion: <https://ladderlab.behind7proxies.com>.

## Abstract

We ask which fair die, from a two-sided D2 to a hundred-sided D100, finishes a game of Snakes and Ladders in the fewest rounds when 2 to 4 people play, under the three common rules for the last square: *exact landing* (a roll that would pass 100 is lost), *bounce back* (the excess is counted back down from 100) and *pass to win* (reaching or passing 100 wins). Each token is an absorbing Markov chain, and because tokens never interact, the race between $N$ players reduces to products of single-token survival functions (Theorem 1). We compute every quantity exactly, summing the geometric tail in closed form, and prove the shape of the answer. Under pass to win on a bare board, bigger dice are always faster and the expected number of rolls is $(1 + 1/n)^{m-1}$ when $n \ge m-1$ (Theorems 3 and 4), but snakes and ladders can reverse this, to the point that a D2 beats a D100 (Proposition 5). Under exact landing or bounce back, no roll finishes with probability above $1/n$, so the D100 game is exactly geometric on every board: 100 expected rolls for one player and $1/(1-0.99^2) \approx 50.25$ rounds for two (Theorem 6 and Corollary 6). On a bare board both rules give $\mathbb{E}[T_n] = n + \mathbb{E}[\tau_n]$, where $\tau_n$ is the time to come within reach of 100, which by Wald's identity confines the single-player optimum to D10 to D19 (Theorems 7 and 8). A renewal argument then gives $\mathbb{E}[T_n] \approx n + (6m - 4n - 2)/(3(n+1))$, an optimum near $\sqrt{2m} - 1$, and the curious fact that the best die, D13, takes $26 - 1.9 \times 10^{-7}$ rolls. A player who may switch dice every roll does far better: on the bare board with exact landing the optimal plan is to roll the die whose size equals the distance left, for $H_{100} + \tfrac12 \approx 5.687$ expected rolls (Theorem 9). With $N$ players the best die for exact landing tracks $\lfloor \sqrt{2mN} - 1 \rfloor$: D19, D23 and D27 for 2, 3 and 4 players on a bare board. Limited to a D&D set (D2, D4, D6, D8, D12, D20, D100), the answer is the D20 for exact landing and bounce back and the D100 for pass to win, at a cost of at most 1.8 rounds for two players on three of our four boards. Every number in this paper is produced by one script and checked by tests, including an independent joint-chain computation and Monte Carlo simulation.

## 1. The question in one paragraph

Rolling a bigger die moves you further, so it should finish the game sooner. That is true when passing 100 counts: the D100 wins outright on every board we tried and averages about 2.25 rounds for two players. It is false when you must land exactly on 100. Then a big die gets you near the top quickly, but from there only one face finishes, so each roll is a $1/n$ lottery ticket. The best die balances the two effects. On the house board in this study (Garden Party, Figure 1) the fastest dice for two players are a D21 with exact landing (19.4 rounds), a D27 with bounce back (22.9 rounds) and a D100 with pass to win (2.25 rounds). The familiar D6 takes 28.8, 41.3 and 24.0 rounds. If you only own a D&D set, roll the D20 for exact landing or bounce back (19.6 and 24.7 rounds) and the D100 for pass to win.

![Figure 1. Expected rounds for every die on Garden Party with two players, under the three end rules.](../figures/fig1-garden-rules.svg)

## 2. Model

**Board.** Squares $0, 1, \dots, m$ with $m = 100$; tokens start on 0 and the game ends when one reaches $m$. A board is a set of *jumps* $a \to b$ with $a \ne b$, $1 \le a, b \le m - 1$: a ladder if $b > a$, a snake if $b < a$. Landing on $a$ moves the token to $b$, following chains of jumps. No jump starts on or leads to $m$.

**Die.** $D_n$ is uniform on $\{1, \dots, n\}$ for $n = 2, \dots, 100$. All players use the same die except in Section 6.

**End rules.** From square $s$ a roll $r$ reaches $t = s + r$. If $t \le m$ the token moves to $t$ (then follows any jump). If $t > m$:

- *exact*: the token stays on $s$;
- *bounce*: the token moves to $2m - t$ (then follows any jump);
- *pass*: the token moves to $m$ and wins.

**Play.** $N$ players roll in a fixed order, seat 1 first. A *round* is one roll by each player; the game ends on the roll that brings any token to $m$, and we count the round in which that happens. Tokens do not interact. $T$ denotes the number of rolls one token needs alone and $R$ the number of rounds in the race.

**Boards studied.** Four original boards (Figure 2): Garden Party (9 ladders, 10 snakes, three snakes in the 90s), Viper Pit (4 ladders, 16 snakes), Skyline (12 ladders, 4 snakes) and the Bare Board (none). Their jumps are listed in `data/boards.json`. Two small boards appear in Section 4: *One Ladder* ($2 \to 99$) and the *Gauntlet* ($2 \to 99$ plus a snake from every square $3, \dots, 98$ down to 1).

![Figure 2. The four boards. Ladders gold, snakes red; 100 is top left.](../figures/boards.svg)

**Lemma 1 (termination).** Fix a board, rule and die, and let $P$ be the transition matrix on $\{0, \dots, m\}$. Then $T < \infty$ almost surely if and only if every square reachable from 0 can reach $m$. In that case $P(T > t) \le C \rho^t$ for some $C$ and $\rho < 1$, and all moments of $T$ are finite.

*Proof.* This is the standard classification of a finite absorbing chain (Kemeny and Snell 1960, Ch. 3). If some reachable square $s$ cannot reach $m$, the token reaches $s$ with positive probability and then never finishes. Conversely, if every reachable square can reach $m$, then from each of these finitely many squares there is a path to $m$ of length at most $m$ with probability at least some $\varepsilon > 0$, so $P(T > km) \le (1 - \varepsilon)^k$. $\square$

The condition fails more often than one might think. With exact landing, a D2 cannot finish on 37 of 200 random boards with 8 ladders and 10 snakes (`data/verification.json`), and in every one of those cases the reason is two adjacent snake heads: a D2 can never step over both. Pass to win is not immune: snakes on 98 and 99 trap a D2 forever. Our code checks the condition before computing anything and reports an infinite expected length when it fails.

## 3. Races

Write $S_k(t) = P(T_k > t)$ for the survival function of the token in seat $k$.

**Theorem 1 (race decomposition).** With independent tokens,

$$P(R > r) = \prod_{k=1}^{N} S_k(r), \qquad \mathbb{E}[R] = \sum_{r \ge 0} \prod_{k=1}^{N} S_k(r),$$

and seat $j$ wins on its $(q+1)$-th roll with probability

$$\prod_{k < j} S_k(q+1) \,\bigl(S_j(q) - S_j(q+1)\bigr) \prod_{k > j} S_k(q).$$

*Proof.* The game lasts more than $r$ rounds exactly when no token has finished within its first $r$ rolls, and the tokens are independent. Seat $j$ wins on its $(q+1)$-th roll exactly when the players before it have survived $q + 1$ rolls each, the players after it have survived $q$ each, and token $j$ finishes on roll $q + 1$. $\square$

So a whole race needs only one survival curve per player. We compute $S(t)$ by pushing the distribution of the token forward one roll at a time. By Lemma 1 the tail decays geometrically, and in practice the ratio $S(t+1)/S(t)$ settles at the spectral radius $\rho$ of the transient block of $P$. Once it is constant to $10^{-12}$ for 12 rolls and $S(t) < 10^{-4}$, the remaining tail is summed exactly as a geometric series; otherwise the iteration simply continues until $S(t) < 10^{-10}$. The same tail closes the sums in Theorem 1.

**Theorem 2 (first-mover advantage).** If all players use the same die, then $P(\text{seat } j \text{ wins}) \ge P(\text{seat } j+1 \text{ wins})$ for every $j$.

*Proof.* With $S_k = S$ for all $k$, write $a_q = S(q)$ and $b_q = S(q+1)$. The summand of Theorem 1 for seat $j$ is $b_q^{\,j-1}(a_q - b_q)\,a_q^{\,N-j}$. The difference between seats $j$ and $j + 1$ is

$$b_q^{\,j-1} a_q^{\,N-j-1} (a_q - b_q)^2 \ge 0$$

for every $q$, and summing over $q$ proves the claim. $\square$

The edge is small when games are long and large when they are short (Figure 6): with exact landing and D6s on Garden Party, seat 1 of 2 wins 50.7% of games; with pass to win and D100s it wins 68.4%, since the D100 often ends the game on its first or second roll.

## 4. Pass to win

**Theorem 3 (bare board, closed form).** On a bare board with pass to win, let $e(d)$ be the expected number of rolls to cover a distance $d$. Then $e(0) = 0$ and

$$e(d) = 1 + \frac{1}{n} \sum_{i = \max(0,\, d-n)}^{d-1} e(i).$$

If $d \le n + 1$ then $e(d) = (1 + 1/n)^{d-1}$. In particular, for $n \ge m - 1$,

$$\mathbb{E}[T_n] = \left(1 + \frac1n\right)^{m-1},$$

which is $1.01^{99} \approx 2.678$ for the D100 on the 100-square board and tends to $e$ as $n = m - 1 \to \infty$.

*Proof.* The recurrence conditions on the first roll: rolls $r < d$ leave distance $d - r$ and rolls $r \ge d$ finish. For $d \le n + 1$ the lower limit of the sum is $\max(0, d - n) \le 1$, and since $e(0) = 0$ the sum runs over all $i < d$. Subtracting the equations for $d$ and $d - 1$ gives $e(d) - e(d-1) = e(d-1)/n$ for $2 \le d \le n + 1$, with $e(1) = 1$. $\square$

This is the discrete version of the classical fact that, on average, $e$ uniform random numbers are needed for their sum to pass 1 (Russell 1991).

**Theorem 4 (bare board, monotone).** On a bare board with pass to win, $T_{n+1}$ is stochastically smaller than $T_n$ for every $n$. Hence, for any number of players, the expected number of rounds and every quantile of $R$ are non-increasing in $n$, and the D100 is optimal.

*Proof.* Let $U_1, U_2, \dots$ be independent uniform on $(0, 1]$ and roll $\lceil n U_i \rceil$ with die $n$. Then $\lceil (n+1) U_i \rceil \ge \lceil n U_i \rceil$ for every $i$, and on a bare board with pass to win the position after $t$ rolls is $\min(m, \sum_{i \le t} r_i)$, which is non-decreasing in each roll. So under this coupling $T_{n+1} \le T_n$ pointwise. By Theorem 1, $P(R > r) = S(r)^N$ is then non-increasing in $n$ for every $r$. $\square$

The coupling breaks as soon as the board has jumps, because a smaller roll can land on a ladder that a larger roll misses.

**Proposition 5 (jumps break monotonicity).** With pass to win:

(a) On *One Ladder* ($2 \to 99$, no snakes), $\mathbb{E}[T_2] = 665/36 \approx 18.47$ but $\mathbb{E}[T_3] \approx 28.85$. The D100 (2.66) is still best.

(b) On the *Gauntlet*, $\mathbb{E}[T_2] = 3$, while every larger die needs more than 3 rolls, and $\mathbb{E}[T_{100}] = 25.755$.

*Proof of (b).* With a D2 from 0, a 2 climbs to 99 and a 1 reaches square 1; from 1, a 1 climbs the ladder via square 2 and a 2 hits the snake on 3 and returns to 1; from 99 any roll wins. So $e_{99} = 1$, $e_1 = 1 + \tfrac12 e_1 + \tfrac12 e_{99}$, giving $e_1 = 3$, and $e_0 = 1 + \tfrac12 e_1 + \tfrac12 e_{99} = 3$. With a D100 from 1, rolls 1 and 98 reach 99, rolls 99 and 100 win and the other 96 return to 1, so $e_1 = 1 + 0.96\, e_1 + 0.02$, giving $e_1 = 25.5$. From 0, a 100 wins, a 2 or 99 reaches 99, and the other 97 rolls lead to 1, so $e_0 = 1 + 0.97 \times 25.5 + 0.02 = 25.755$. The dice from D3 to D99, and the values in (a), solve linear systems of the same kind and are computed exactly in `tests/theorems.test.ts`. $\square$

On all four study boards the D100 is nevertheless the fastest die with pass to win, for every number of players (Table 1).

## 5. Exact landing and bounce back

**Theorem 6 (a ceiling on luck).** With exact landing or bounce back, on any board, every roll finishes with probability at most $1/n$. Hence

$$P(T_n > t) \ge \left(1 - \frac1n\right)^t, \qquad \mathbb{E}[T_n] \ge n, \qquad \mathbb{E}[R] \ge \frac{1}{1 - (1 - 1/n)^N}.$$

*Proof.* No jump leads to $m$, so a roll finishes only if $s + r = m$ exactly, which is one face out of $n$ (or none, when $m - s > n$). Under both rules every other roll leaves the token below $m$. The first bound follows by conditioning roll by roll, the second by summing it over $t$, and the third from Theorem 1, since $P(R > r) \ge (1 - 1/n)^{Nr}$. $\square$

**Corollary 6 (the D100 is a geometric clock).** If $n \ge m$, every square $s < m$ is within one roll of $m$, so every roll finishes with probability exactly $1/n$, whatever the board. Then $T_n$ is exactly Geometric$(1/n)$, and with a D100 one player needs 100 rolls on average and $N$ players need $1/(1 - 0.99^N)$ rounds: 50.25, 33.67 and 25.38 rounds for 2, 3 and 4 players on every board (Figure 3). The expected number of rolls by everybody together is 100 for any $N$.

![Figure 3. Exact landing on all four boards, two players. All curves meet at the D100, which is the same geometric clock on every board.](../figures/fig2-boards-exact.svg)

Call $Z_n = \{m - n, \dots, m - 1\}$ the *finishing zone*: the squares from which one face of $D_n$ lands exactly on $m$.

**Theorem 7 (zone decomposition).** Suppose $n < m$ and no jump starts in $Z_n$. Let $\tau_n$ be the first time the token is in $Z_n$. Under exact landing and under bounce back,

$$T_n = \tau_n + G, \qquad G \sim \text{Geometric}(1/n) \text{ independent of } \tau_n,$$

and $\tau_n$ has the same distribution under both rules. In particular the two rules give the same distribution of $T_n$, and $\mathbb{E}[T_n] = \mathbb{E}[\tau_n] + n$.

*Proof.* Before $\tau_n$ the token is below $m - n$, so no roll can pass $m$ and both rules move it identically. Once in $Z_n$ at square $s$: under exact landing, rolls below $m - s$ move it forward within $Z_n$, the roll $m - s$ finishes, and larger rolls leave it in place; under bounce back, a roll $r > m - s$ lands on $2m - s - r \ge m - n$, again inside $Z_n$. Since no jump starts in $Z_n$, the token never leaves the zone, and from every square of the zone exactly one face of $n$ finishes. So after $\tau_n$ the remaining time is Geometric$(1/n)$ whatever the path. $\square$

The hypothesis matters. Garden Party has snakes on 93, 95 and 98, inside $Z_6$, and there bounce back is much slower than exact landing (41.3 against 28.8 rounds with D6s, two players): bouncing drops tokens onto snakes that staying put would have avoided.

**Theorem 8 (bare board, exact landing or bounce back).** For $2 \le n \le m - 1$:

(a) $$n + \frac{2(m - n)}{n + 1} \;\le\; \mathbb{E}[T_n] \;\le\; n + \frac{2(m - 1)}{n + 1}.$$

(b) For fixed $n$, as $m \to \infty$,

$$\mathbb{E}[T_n] = n + \frac{6m - 4n - 2}{3(n + 1)} + o(1).$$

*Proof.* (a) By Theorem 7, $\mathbb{E}[T_n] = n + \mathbb{E}[\tau_n]$. Before $\tau_n$ the token moves by independent rolls $X_i$ with mean $(n + 1)/2$, and $\tau_n$ is a stopping time with finite mean (Lemma 1). The position at $\tau_n$ is $\sum_{i \le \tau_n} X_i = m - D$ where $D \in \{1, \dots, n\}$ is the distance left on entering the zone. Wald's identity (Wald 1944) gives $\mathbb{E}[\tau_n] (n + 1)/2 = m - \mathbb{E}[D]$, and $1 \le \mathbb{E}[D] \le n$.

(b) Let $L = m - n$ and let $O = \sum_{i \le \tau_n} X_i - L \in \{0, \dots, n - 1\}$ be the overshoot of the walk over level $L$, so $D = n - O$. The step distribution is aperiodic, since a step of 1 has positive probability, so by the renewal theorem the overshoot converges in distribution as $L \to \infty$ to $P(O = j) = P(X > j)/\mathbb{E}[X] = 2(n - j)/(n(n + 1))$ for $0 \le j \le n - 1$ (Feller 1968, Ch. XIII). Its mean is $(n - 1)/3$, so $\mathbb{E}[D] \to (2n + 1)/3$. Substituting into Wald's identity gives (b). $\square$

The bounds of (a) are only $2(n - 1)/(n + 1) < 2$ rolls apart, which is already enough to locate the optimum: the smallest upper bound over $n$ is $27.14$ at $n = 13$, and only $n = 10, \dots, 19$ have lower bounds below it. Part (b) is far sharper than its $o(1)$ suggests. The error decays geometrically in $m$, and on the 100-square board it is below $10^{-13}$ for $n \le 6$, $3 \times 10^{-9}$ for D10 and $1.9 \times 10^{-7}$ for D13 (Figure 4, `data/bare-exact-bounds.csv`). The approximation equals $26$ exactly at $n = 13$, and the true value is

$$\mathbb{E}[T_{13}] = 25.999\,999\,807\ldots,$$

a fraction whose reduced denominator has 96 digits. Writing the approximation as $(n + 1) + (6m + 2)/(3(n + 1)) - 7/3$ shows it is minimised at $n + 1 = \sqrt{2m + 2/3}$, that is $n \approx 13.17$ for $m = 100$. So the single-player sweet spot is near $\sqrt{2m} - 1$: the first term is the cost of waiting in the zone, the second the cost of walking there.

![Figure 4. Bare board, exact landing: the exact expected rolls between the bounds of Theorem 8(a).](../figures/fig3-bare-bounds.svg)

**More players.** The same picture explains why the best die grows with the table. Walking to the zone takes about $2m/(n + 1)$ rounds whoever is rolling, but once all $N$ tokens are in the zone the game ends in about $n/N$ rounds, since each round gives $N$ independent $1/n$ chances. Minimising $2m/(n + 1) + n/N$ gives $n + 1 \approx \sqrt{2mN}$. Table 2 compares this heuristic with the exact optimum on the bare board: it is right to within one face for $N = 1, \dots, 8$, and $\lfloor \sqrt{2mN} - 1 \rfloor$ is exactly the optimum in every case.

**Table 2.** Bare board, exact landing: the fastest die for $N$ players.

| Players $N$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Fastest die | D13 | D19 | D23 | D27 | D30 | D33 | D36 | D39 |
| Expected rounds | 26.00 | 18.39 | 14.95 | 12.88 | 11.45 | 10.41 | 9.58 | 8.90 |
| √(2mN) − 1 | 13.14 | 19.00 | 23.49 | 27.28 | 30.62 | 33.64 | 36.42 | 39.00 |

![Figure 5. The fastest die against the heuristic √(2mN) − 1.](../figures/fig4-scaling.svg)

![Figure 6. Seat 1's edge over a fair 50% on Garden Party, two players. It never goes negative (Theorem 2) and grows as games get shorter.](../figures/fig5-seat-advantage.svg)

## 6. The Strategist: a new die every roll

Suppose a player may choose any die from D2 to D100 before each roll. This is a stochastic shortest path problem with 100 states and 99 actions; we solve it exactly by policy iteration (Howard 1960), evaluating each policy by Gaussian elimination. Proper policies exist and every improper policy has infinite cost, so the Bellman equation has a unique solution and it is optimal (Bertsekas and Tsitsiklis 1991).

**Theorem 9 (bare board, exact landing).** Let $V(d)$ be the least expected number of rolls to finish from distance $d$ when any die from D2 to D$m$ may be chosen before each roll. Then $V(0) = 0$, $V(1) = 2$ and

$$V(d) = H_d + \tfrac12 \quad (2 \le d \le m), \qquad H_d = 1 + \tfrac12 + \dots + \tfrac1d,$$

and the optimal choice from distance $d \ge 2$ is the die D$d$, with D2 at distance 1. From the start, $V(100) = H_{100} + \tfrac12 \approx 5.687$, against 26.0 for the best fixed die.

*Proof.* Let $Q(d, n) = 1 + \frac1n\bigl[\sum_{r=1}^{\min(n, d)} V(d - r) + (n - \min(n,d)) V(d)\bigr]$ be the expected cost of rolling D$n$ once from distance $d$ and then following $V$. We show that the claimed $V$ satisfies $V(d) = \min_n Q(d, n)$, with the minimum at the stated die.

*An identity.* For $d \ge 2$, $\sum_{k=0}^{d-1} V(k) = d\,(V(d) - 1)$. At $d = 2$ both sides are 2. If it holds at $d$, then $\sum_{k \le d} V(k) = (d + 1) V(d) - d$, and $(d + 1)(V(d + 1) - 1) = (d + 1)(V(d) + \tfrac{1}{d+1} - 1)$ is the same.

*Distance 1.* $Q(1, n) - V(1) = 1 + \frac{n-1}{n} \cdot 2 - 2 = 1 - \frac2n \ge 0$, with equality only at $n = 2$.

Now let $d \ge 2$.

*The die D$d$.* $Q(d, d) = 1 + \frac1d \sum_{k<d} V(k) = V(d)$ by the identity.

*A larger die, $n > d$.* $Q(d, n) = 1 + \frac1n\bigl[d(V(d) - 1) + (n - d) V(d)\bigr] = V(d) + 1 - \frac{d}{n} > V(d)$.

*A smaller die, $n \le d - 2$.* Then $d - n \ge 2$, and using the identity twice,

$$Q(d, n) = 1 + \frac1n\Bigl[\sum_{k<d} V(k) - \sum_{k<d-n} V(k)\Bigr] = \frac1n\bigl[d\,V(d) - (d - n)V(d - n)\bigr],$$

so $Q(d, n) - V(d) = \frac{d - n}{n}\bigl(V(d) - V(d - n)\bigr) = \frac{d - n}{n}\bigl(H_d - H_{d-n}\bigr) > 0$.

*The die D$(d-1)$.* Here only $V(0) = 0$ drops out of the sum, so $Q(d, d - 1) = 1 + \frac{d}{d-1}(V(d) - 1)$ and $Q(d, d-1) - V(d) = \frac{V(d) - 1}{d - 1} > 0$.

So $V$ solves the Bellman equation. *Verification.* For any policy, let $D_t$ be the distance after $t$ rolls; since $Q \ge V$, the process $\min(t, T) + V(D_{\min(t, T)})$ is a submartingale, so $V(d) \le \mathbb{E}[\min(t, T)] + \mathbb{E}[V(D_{\min(t, T)})]$. If $\mathbb{E}[T] < \infty$, letting $t \to \infty$ with $V$ bounded and $V(D_T) = 0$ gives $V(d) \le \mathbb{E}[T]$; if $\mathbb{E}[T] = \infty$ there is nothing to prove. The stated policy attains $V$. $\square$

There is a pleasant way to see the formula. Rolling D$d$ from distance $d$ never wastes a roll and sends the token to a uniformly random smaller distance. From any start above $k$, such a uniform descent visits distance $k$ with probability exactly $1/(k + 1)$ (if $q(d)$ is that probability, $d\,q(d) = 1 + \sum_{k<j<d} q(j)$ forces $q(d) = q(d - 1) = q(k+1) = 1/(k+1)$). Summing over $k = 0, \dots, d - 1$ gives $H_d$ expected rolls. The only flaw is that there is no D1: distance 1 is visited with probability $\tfrac12$ and costs two rolls on average instead of one, which adds $\tfrac12$.

Bounce back does better still, 5.347 rolls on the bare board, because a deliberately large die can bounce a miss to a short distance: from distance 50, a D51 that rolls 51 lands one square below the goal. With pass to win no switching helps on any of our boards: the D100 is optimal from every square. Table 3 gives the Strategist on every board, with any die and with only the D&D dice D2, D4, D6, D8, D12, D20 and D100 (Section 7.1). On Garden Party with exact landing the optimal plan (Figure 7) still rolls the die that matches the distance on most squares, but from 74 to 79 it switches to a small die aimed at the foot of the ladder from 80 to 99.

![Figure 7. The Strategist on Garden Party with exact landing: the best die on each square. Darker is bigger.](../figures/fig6-strategist-garden.svg)

## 7. Results on the four boards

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

1. **The end rule decides everything.** Pass to win always favours the D100; exact landing and bounce back favour a die between D15 and D38 on these boards, growing with the number of players as $\sqrt{2mN}$ predicts.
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

- **Two independent exact methods.** Expected lengths from forward iteration with the summed geometric tail agree with a direct solve of $(I - Q)\,v = \mathbf{1}$ to a relative $7.7 \times 10^{-11}$ across all 1,188 board, rule and die combinations.
- **Theorem 1 against a joint chain.** For three board, rule and die combinations, the race formula matches a direct forward iteration of the joint distribution of both tokens over 10,000 states to $10^{-8}$, for mean rounds and for seat 1's win chance.
- **Simulation.** Over 72 configurations, 71 simulated means fall within the 95% interval of the exact value (about 68 expected), with largest $|z| = 2.59$ (`data/monte-carlo.csv`). Fixed seeds make the tests repeatable.
- **Each theorem.** Lemma 1 on hand-built traps and 60 random boards; Theorem 2 on every board, rule and die tested; Theorem 3 against the recurrence for every die; Theorem 4 as stochastic dominance of every survival curve; Proposition 5 for every die on the Gauntlet; Theorem 6 and Corollary 6 on up to twelve boards (D100 surviving exactly $0.99^t$ to $10^{-9}$); Theorem 7 on the bare board and a board with all jumps below the zone; Theorem 8 for $n = 2, \dots, 99$ and its renewal approximation as $m$ grows; and Theorem 9's values, policy and identity at every distance. An exact rational computation (in BigInt) confirms the value for D13 in Section 5.

## 9. Discussion, limitations and open problems

The original intuition, that rolling more should be better unless you must land exactly, is right, and the analysis makes it precise. With pass to win the D100 is best on every realistic board, but not on every board (Proposition 5). With exact landing every roll from the zone is a $1/n$ chance, so very large dice turn the end of the game into a lottery; the D100 game is exactly geometric whatever the board. The best die balances walking to the zone against waiting in it, and lands near $\sqrt{2mN} - 1$ faces.

*Limitations.* The boards are synthetic and original; we make no claim about any commercial board. Tokens are independent: rules where tokens capture or block each other would break Theorem 1. Dice are fair and uniform. We count rounds, not wall-clock time; a hundred-sided die is slower to read than a D6.

*Open problems.*

1. Prove that the $N$-player optimum on the bare board with exact landing is $\lfloor \sqrt{2mN} - 1 \rfloor$, or find where it fails. The heuristic of Section 5 suggests an error of $O(1)$ in $n$; Table 2 shows none for $N \le 8$.
2. Characterise the boards on which pass to win is monotone in the die, or on which the D100 is optimal. Proposition 5 shows a single ladder is enough to break monotonicity but not optimality.
3. Find a closed form for the Strategist with bounce back on the bare board. Numerically it is 5.347 from the start; the optimal policy mixes matching the distance with deliberate overshoots.
4. The race for players with *different* dice, which Theorem 1 already handles, raises a game-theoretic question: if each player picks a die in turn, what are the equilibria?

## References

- Althoen, S. C., King, L., and Schilling, K. (1993). How long is a game of Snakes and Ladders? *The Mathematical Gazette*, 77(478), 71–76.
- Bertsekas, D. P., and Tsitsiklis, J. N. (1991). An analysis of stochastic shortest path problems. *Mathematics of Operations Research*, 16(3), 580–595.
- Feller, W. (1968). *An Introduction to Probability Theory and Its Applications*, Vol. 1, 3rd ed. Wiley.
- Howard, R. A. (1960). *Dynamic Programming and Markov Processes*. MIT Press.
- Kemeny, J. G., and Snell, J. L. (1960). *Finite Markov Chains*. Van Nostrand.
- Russell, K. G. (1991). Estimating the value of e by simulation. *The American Statistician*, 45(1), 66–68.
- Wald, A. (1944). On cumulative sums of random variables. *The Annals of Mathematical Statistics*, 15(3), 283–296.

---

*Licence.* This paper, the figures and the data are released under CC BY 4.0. The code is MIT-licensed. To cite, see `CITATION.cff`.
