// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {FHE,euint16,externalEuint16} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

contract Arena is ZamaEthereumConfig {
    constructor() { require(block.chainid == 11155111, "Sepolia only"); }
    struct Duel {
        address[2] players;
        uint16[2] hp;
        uint8 round;
        bool[2] ready;
        euint16[2] attack;
        euint16[2] shield;
        euint16[2] bonus;
        bytes32[2] damage;
    }
    mapping(bytes32 => Duel) private rooms;
    function state(bytes32 id) external view returns(address[2] memory,uint16[2] memory,uint8,bool[2] memory,bytes32[2] memory){
        Duel storage d=rooms[id];
        return(d.players,d.hp,d.round,d.ready,d.damage);
    }
    function join(bytes32 id) external {
        Duel storage d=rooms[id];
        require(d.players[1]==address(0) && d.players[0]!=msg.sender);
        if(d.players[0]==address(0)){
            d.players[0]=msg.sender;
            d.hp=[uint16(200),200];
            d.round=1;
        } else d.players[1]=msg.sender;
    }
    function play(bytes32 id,uint8 round,externalEuint16 x,externalEuint16 y,bytes calldata proof) external {
        Duel storage d=rooms[id];
        uint i=msg.sender==d.players[0]?0:1;
        require(d.players[1]!=address(0) && d.players[i]==msg.sender && !d.ready[i]);
        require(round==d.round && round<=7 && d.hp[0]*uint256(d.hp[1])>0);
        euint16 a=FHE.min(FHE.fromExternal(x,proof),100);
        euint16 remaining=FHE.sub(FHE.asEuint16(100),a);
        euint16 s=FHE.min(FHE.fromExternal(y,proof),remaining);
        d.attack[i]=round==1?a:FHE.add(a,d.bonus[i]);
        d.shield[i]=s;
        d.bonus[i]=FHE.div(FHE.mul(FHE.sub(remaining,s),3),2);
        FHE.allowThis(d.attack[i]);
        FHE.allowThis(s);
        FHE.allowThis(d.bonus[i]);
        d.ready[i]=true;
        if(d.ready[1-i]){
            for(uint j=0;j<2;j++){
                euint16 hit=FHE.sub(FHE.max(d.attack[1-j],d.shield[j]),d.shield[j]);
                FHE.makePubliclyDecryptable(hit);
                d.damage[j]=euint16.unwrap(hit);
            }
        }
    }
    function settle(bytes32 id,bytes calldata clear,bytes calldata proof) external {
        Duel storage d=rooms[id];
        require(d.ready[0] && d.ready[1]);
        bytes32[] memory h=new bytes32[](2);
        h[0]=d.damage[0]; h[1]=d.damage[1];
        FHE.checkSignatures(h,clear,proof);
        uint16[2] memory hit=abi.decode(clear,(uint16[2]));
        for(uint i=0;i<2;i++) d.hp[i]=hit[i]>=d.hp[i]?0:d.hp[i]-hit[i];
        delete d.ready;
        delete d.damage;
        d.round++;
    }
}

