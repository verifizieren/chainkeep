// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {ChainKeep} from "../src/ChainKeep.sol";

/// Usage (anvil): forge script script/Deploy.s.sol --rpc-url $RPC --broadcast --unlocked --sender $ADDR
contract Deploy is Script {
    function run() external returns (ChainKeep ck) {
        vm.startBroadcast();
        ck = new ChainKeep();
        vm.stopBroadcast();
        console.log("ChainKeep deployed at", address(ck));
        console.log("Deploy block", block.number);
    }
}
