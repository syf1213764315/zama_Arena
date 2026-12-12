import {BrowserProvider,Contract,id} from 'ethers'
import artifact from './arena.json'
export const addr='0xe8375D457e980715900f9A58c11026f3Bf50913A'
let wallet
async function session(){
 if(wallet)return wallet
 if(!window.ethereum)throw Error('A browser wallet is required')
 const eth=window.ethereum
 await eth.request({method:'eth_requestAccounts'})
 if(BigInt(await eth.request({method:'eth_chainId'}))!==11155111n){
  const sepolia={chainId:'0xaa36a7',chainName:'Sepolia',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:['https://rpc.sepolia.org'],blockExplorerUrls:['https://sepolia.etherscan.io']}
  try{await eth.request({method:'wallet_switchEthereumChain',params:[{chainId:sepolia.chainId}]})}
  catch(e){if(e.code!==4902)throw e
   await eth.request({method:'wallet_addEthereumChain',params:[sepolia]})}
 }
 const p=new BrowserProvider(eth)
 if((await p.getNetwork()).chainId!==11155111n)throw Error('Switch to Sepolia')
 const signer=await p.getSigner(),user=await signer.getAddress()
 if(!/^0x[a-fA-F0-9]{40}$/.test(addr)||await p.getCode(addr)==='0x')throw Error('Invalid address, or no contract code on Sepolia')
 let sdk
 async function fee(){
  const f=await p.getFeeData(),floor=10n*10n**9n
  const tip=f.maxPriorityFeePerGas??floor
  const maxPriorityFeePerGas=tip*2n>floor?tip*2n:floor
  const base=f.maxFeePerGas!=null&&f.maxFeePerGas>tip?(f.maxFeePerGas-tip)/2n:0n
  const maxFeePerGas=base*2n+maxPriorityFeePerGas
  const quoted=(f.maxFeePerGas??maxFeePerGas)*2n
  return {maxPriorityFeePerGas,maxFeePerGas:quoted>maxFeePerGas?quoted:maxFeePerGas}
 }
 async function instance(){
 if(!sdk){
 // Vite 8 rejects import() of JS inside /public. Load the prebuilt bundle in the browser.
 const lib=await new Function('u','return import(u)')('/sdk/relayer-sdk-js.js')
 await lib.initSDK()
 sdk=await lib.createInstance({...lib.SepoliaConfig,network:window.ethereum})
 }
 return sdk
 }
 wallet={signer,user,fee,instance}
 return wallet
}
export async function connect(room){
 const {signer,user,fee,instance}=await session()
 if(!room)throw Error('No room selected')
 const key=id(room),c=new Contract(addr,artifact.abi,signer)
 let next='',lastRound
 return {async step(m){
 let [players,hp,r,ready,handles]=await c.state(key)
 let side=players.indexOf(user)
 if(side<0){
 if(BigInt(players[1]))throw Error('Room is full')
 await (await c.join(key,await fee())).wait()
 }else if(r===lastRound&&next==='Encrypt move'&&!ready[side]&&BigInt(players[1])){
 const input=(await instance()).createEncryptedInput(addr,user)
 input.add16(m[0]).add16(m[1])
 const x=await input.encrypt()
 await (await c.play(key,r,...x.handles,x.inputProof,await fee())).wait()
 }else if(next==='Verify and settle'&&ready.every(Boolean)){
 const d=await (await instance()).publicDecrypt([...handles])
 try{await (await c.settle(key,d.abiEncodedClearValues,d.decryptionProof,await fee())).wait()}
 catch(e){
  const [, , roundNow, readyNow]=await c.state(key)
  if(!(roundNow>r || !readyNow.every(Boolean)))throw e
 }
 }
 ;[players,hp,r,ready]=await c.state(key)
 side=players.indexOf(user)
 lastRound=r
 next=!BigInt(players[1])?'Waiting to join · Refresh':ready.every(Boolean)?'Verify and settle':ready[side]?'Waiting for opponent · Refresh':'Encrypt move'
 return {user,side,hp:Array.from(hp,Number),round:Number(r),action:next,room}
 }}
}


