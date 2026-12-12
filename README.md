# Shadow Arena · Fluffy Duel

Ethereum Sepolia (11155111) only. Each player has 200 HP and splits 100 points each round. Attack adds 1.5× last round’s charge, rounded down, then subtracts the opponent’s defense. Damage cannot go below zero. Both sides lose HP at the same time. The match ends when either HP hits zero or after seven rounds, and the higher remaining HP wins.

## Remix deploy

1. Upload ArenaRemix.sol from the project root to https://remix.ethereum.org/. compile.mjs builds it by flattening Arena.sol with the installed Zama dependencies. After changing the contract, run npm run build to regenerate it.
2. In Solidity Compiler, select 0.8.30. Under Advanced Configurations, set the EVM to Cancun, enable the optimizer, set Runs to 200, and leave viaIR off. Compile ArenaRemix.sol.
3. In Deploy & Run Transactions, choose Browser Extension. Switch the wallet to Ethereum Sepolia and have test ETH ready. Select the Arena contract, leave the constructor arguments empty, and set Value to 0. Click Deploy, check the wallet network, and confirm.
4. The built-in Sepolia Arena address is 0xe8375D457e980715900f9A58c11026f3Bf50913A, so a new deploy is unnecessary. If you replace the contract, update addr in chain.js and build again.
5. Two different wallets join the same room. The first player clicks refresh. Each player encrypts a move, and clicks refresh while waiting. Either player can click verify and settle, then the other refreshes. Use a new room name for each match. Changing rooms only leaves the match on the page. It does not clear the on-chain record.

## Local development

Node 24. The first time, run npm ci and npm run build. After that, run npm run dev or double-click 启动游戏.cmd. A static deploy serves the dist folder from the site root and needs the isolation headers from vite.config.mjs.
With the server on 127.0.0.1:5173, run npm test. The test uses Chrome to check the UI, a mocked transaction receipt, and SDK initialization. It does not submit a transaction.

## Privacy boundary

FHE encrypts attack and defense. The contract enforces the budget and computes charge and damage. Only both players’ damage is authorized for public decryption, and settlement checks the proof. Addresses, the room id, submission status, and HP are public, so a result can reveal part of a strategy. The first player to arrive may join. There is no timeout, and leaving can stall the match. For testing only. Not audited, and not exercised on Sepolia.
