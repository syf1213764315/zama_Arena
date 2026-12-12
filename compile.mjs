import solc from 'solc'
import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'Arena.sol':{content:read('Arena.sol')}},settings:{viaIR:true,optimizer:{enabled:true},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}),{import:p=>({contents:read('node_modules/'+p)})}))
for(const e of out.errors||[]) console.log(e.formattedMessage)
const c=out.contracts['Arena.sol'].Arena
fs.writeFileSync('arena.json',JSON.stringify({abi:c.abi,bytecode:'0x'+c.evm.bytecode.object}))
fs.mkdirSync('public/sdk',{recursive:true})
fs.cpSync('node_modules/@zama-fhe/relayer-sdk/bundle','public/sdk',{recursive:true})
const files=['encrypted-types/EncryptedTypes','@fhevm/solidity/lib/FheType','@fhevm/solidity/lib/Impl','@fhevm/solidity/lib/cryptography/FhevmECDSA','@fhevm/solidity/lib/FHE','@fhevm/solidity/config/ZamaConfig'].map(f=>'node_modules/'+f+'.sol').concat('Arena.sol')
const flat='// SPDX-License-Identifier: MIT AND BSD-3-Clause-Clear\n'+files.map(f=>'// '+f+'\n'+read(f).replace(/^import .*$/gm,'').replaceAll('SPDX-License-Identifier:', 'Original license:')).join('\n')
const result=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'ArenaRemix.sol':{content:flat}},settings:{evmVersion:'cancun',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'Arena':['abi','evm.bytecode.object']}}}})))
if(!result.contracts?.['ArenaRemix.sol']?.Arena.evm)throw Error(result.errors.map(e=>e.formattedMessage).join('\n'))
fs.writeFileSync('ArenaRemix.sol',flat)
for(const f of ['kms_lib_bg.wasm','tfhe_bg.wasm']) fs.renameSync('public/sdk/'+f,'public/'+f)
fs.copyFileSync('public/sdk/workerHelpers.js','public/workerHelpers.js')

