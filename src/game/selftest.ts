import { FIGURES, DISK_SLICES } from '../data/figures.ts'
import { NODES, ADJ, GOAL, DIST } from './board.ts'
import { createMatch, legalMoves, moveUnit, attackTargets, startBattle, finishBattle, winOdds, endTurn } from './engine.ts'
import { planTurn } from './ai.ts'

let fails = 0
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok  ', m) }

ok(NODES.length === 28, '28 nodes')
ok(FIGURES.every((f) => f.disk.reduce((a, s) => a + s.slices, 0) === DISK_SLICES), 'all disks sum to 96')
ok(ADJ.every((a, i) => a.every((j) => ADJ[j].includes(i))), 'adjacency symmetric')
ok(DIST[GOAL.player][GOAL.ai] < Infinity, 'board connected: ' + DIST[GOAL.player][GOAL.ai] + ' steps between goals')

const team = ['embercub', 'dewturt', 'mossaur', 'pipwing', 'nibbit', 'pebblin']
let s = createMatch(team, team, 'hard')
ok(legalMoves(s, 'player-0').length > 0, 'player can move')
ok(legalMoves(s, 'player-3').length > 0, 'bench figure can deploy')
const o = winOdds(FIGURES[9], FIGURES[10])
ok(Math.abs(o.win + o.tie + o.lose - 1) < 1e-9, 'odds sum to 1')

// simulate full AI-vs-AI matches to check termination and no crashes
let wins = { player: 0, ai: 0, draw: 0 }, turns = 0
for (let g = 0; g < 30; g++) {
  s = createMatch(team, team, 'hard')
  let guard = 0
  while (!s.winner && guard++ < 400) {
    const plan = planTurn(s, s.turn)
    if (plan.plate) {
      // plates handled by the same helper the store uses
    }
    if (plan.move) s = moveUnit(s, plan.move.uid, plan.move.node)
    if (!s.winner && plan.attack && attackTargets(s, plan.attack.uid).some((e) => e.uid === plan.attack!.target)) {
      s = startBattle(s, plan.attack.uid, plan.attack.target)
      s = finishBattle(s)
    }
    if (!s.winner) s = endTurn(s)
  }
  if (!s.winner) { fails++; console.log('FAIL game did not end') }
  else { wins[s.winner]++; turns += s.turnCount }
}
console.log('self-play results', wins, 'avg turns', (turns / 30).toFixed(1))
ok(wins.player + wins.ai + wins.draw === 30, 'all self-play games ended')
process.exit(fails ? 1 : 0)
