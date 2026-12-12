import {ContractFactory,JsonRpcProvider,Wallet} from 'ethers'
import artifact from './arena.json' with {type:'json'}
const {SEPOLIA_RPC,TEST_KEY}=process.env
if(!SEPOLIA_RPC||!TEST_KEY) throw Error('Set SEPOLIA_RPC and TEST_KEY')
const provider=new JsonRpcProvider(SEPOLIA_RPC)
if((await provider.getNetwork()).chainId!==11155111n)throw Error('Sepolia only')
const c=await new ContractFactory(artifact.abi,artifact.bytecode,new Wallet(TEST_KEY,provider)).deploy()
await c.waitForDeployment()
console.log('VITE_ARENA='+await c.getAddress())
