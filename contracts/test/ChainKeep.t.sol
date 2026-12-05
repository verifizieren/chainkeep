// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, Vm} from "forge-std/Test.sol";
import {ChainKeep} from "../src/ChainKeep.sol";

contract ChainKeepTest is Test {
    event VaultOps(address indexed owner, uint64 indexed seq, bytes ciphertext);
    event VaultSnapshot(address indexed owner, uint64 indexed seq, bytes ciphertext);

    ChainKeep internal ck;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    bytes internal constant CT = hex"deadbeef";

    function setUp() public {
        ck = new ChainKeep();
    }

    function _head(address owner) internal view returns (uint64 nextSeq, uint64 snapBlock, uint64 snapSeq) {
        (nextSeq, snapBlock, snapSeq) = ck.heads(owner);
    }

    function test_SeqStartsAtZero() public view {
        (uint64 nextSeq, uint64 snapBlock, uint64 snapSeq) = _head(alice);
        assertEq(nextSeq, 0);
        assertEq(snapBlock, 0);
        assertEq(snapSeq, 0);
    }

    function test_AppendIncrements() public {
        vm.startPrank(alice);
        ck.append(0, CT);
        ck.append(1, CT);
        ck.append(2, CT);
        vm.stopPrank();
        (uint64 nextSeq, uint64 snapBlock,) = _head(alice);
        assertEq(nextSeq, 3);
        assertEq(snapBlock, 0, "append must not touch snapshot fields");
    }

    function test_AppendStaleReverts() public {
        vm.startPrank(alice);
        ck.append(0, CT);
        vm.expectRevert(abi.encodeWithSelector(ChainKeep.StaleSeq.selector, uint64(0), uint64(1)));
        ck.append(0, CT);
        vm.stopPrank();
    }

    function test_AppendAheadReverts() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(ChainKeep.StaleSeq.selector, uint64(5), uint64(0)));
        ck.append(5, CT);
    }

    function test_SnapshotStaleReverts() public {
        vm.startPrank(alice);
        ck.append(0, CT);
        vm.expectRevert(abi.encodeWithSelector(ChainKeep.StaleSeq.selector, uint64(0), uint64(1)));
        ck.snapshot(0, CT);
        vm.stopPrank();
    }

    function test_SnapshotUpdatesHead() public {
        vm.startPrank(alice);
        ck.append(0, CT);
        ck.append(1, CT);
        vm.roll(1234);
        ck.snapshot(2, CT);
        vm.stopPrank();
        (uint64 nextSeq, uint64 snapBlock, uint64 snapSeq) = _head(alice);
        assertEq(nextSeq, 3);
        assertEq(snapBlock, 1234);
        assertEq(snapSeq, 2);
    }

    function test_SnapshotAndOpsShareSequence() public {
        vm.startPrank(alice);
        ck.snapshot(0, CT);
        ck.append(1, CT);
        vm.roll(50);
        ck.snapshot(2, CT);
        ck.append(3, CT);
        vm.stopPrank();
        (uint64 nextSeq, uint64 snapBlock, uint64 snapSeq) = _head(alice);
        assertEq(nextSeq, 4);
        assertEq(snapBlock, 50, "later append keeps latest snapshot");
        assertEq(snapSeq, 2);
    }

    function test_OwnersAreIsolated() public {
        vm.startPrank(alice);
        ck.append(0, CT);
        ck.append(1, CT);
        vm.stopPrank();

        // Bob starts at 0 regardless of Alice's log, and cannot write at Alice's seq.
        vm.startPrank(bob);
        vm.expectRevert(abi.encodeWithSelector(ChainKeep.StaleSeq.selector, uint64(2), uint64(0)));
        ck.append(2, CT);
        ck.append(0, CT);
        vm.stopPrank();

        (uint64 aliceSeq,,) = _head(alice);
        (uint64 bobSeq,,) = _head(bob);
        assertEq(aliceSeq, 2);
        assertEq(bobSeq, 1);
    }

    function test_AppendEmitsVaultOps() public {
        vm.prank(alice);
        ck.append(0, CT);

        vm.prank(alice);
        vm.recordLogs();
        ck.append(1, CT);
        Vm.Log[] memory logs = vm.getRecordedLogs();
        assertEq(logs.length, 1);
        assertEq(logs[0].emitter, address(ck));
        assertEq(logs[0].topics.length, 3);
        assertEq(logs[0].topics[0], VaultOps.selector);
        assertEq(logs[0].topics[1], bytes32(uint256(uint160(alice))));
        assertEq(logs[0].topics[2], bytes32(uint256(1)));
        assertEq(abi.decode(logs[0].data, (bytes)), CT);
    }

    function test_SnapshotEmitsVaultSnapshot() public {
        vm.expectEmit(true, true, false, true, address(ck));
        emit VaultSnapshot(alice, 0, CT);
        vm.prank(alice);
        ck.snapshot(0, CT);
    }

    function test_EventSignatures() public pure {
        assertEq(VaultOps.selector, keccak256("VaultOps(address,uint64,bytes)"));
        assertEq(VaultSnapshot.selector, keccak256("VaultSnapshot(address,uint64,bytes)"));
    }

    function test_HeadFitsOneSlot() public {
        vm.prank(alice);
        ck.snapshot(0, CT);
        bytes32 slot = keccak256(abi.encode(alice, uint256(0)));
        assertTrue(vm.load(address(ck), bytes32(uint256(slot) + 1)) == bytes32(0), "Head spills into 2nd slot");
        assertTrue(vm.load(address(ck), slot) != bytes32(0));
    }

    function test_StaleSeqSelector() public pure {
        assertEq(ChainKeep.StaleSeq.selector, bytes4(keccak256("StaleSeq(uint64,uint64)")));
    }

    function test_FailedWriteLeavesHeadUnchanged() public {
        vm.startPrank(alice);
        ck.append(0, CT);
        ck.snapshot(1, CT);
        vm.expectRevert(abi.encodeWithSelector(ChainKeep.StaleSeq.selector, uint64(5), uint64(2)));
        ck.append(5, CT);
        vm.expectRevert(abi.encodeWithSelector(ChainKeep.StaleSeq.selector, uint64(1), uint64(2)));
        ck.snapshot(1, CT);
        vm.stopPrank();
        (uint64 nextSeq, uint64 snapBlock, uint64 snapSeq) = _head(alice);
        assertEq(nextSeq, 2);
        assertEq(snapBlock, block.number);
        assertEq(snapSeq, 1);
    }

    function test_SnapshotBlockTracksLatestSnapshot() public {
        vm.startPrank(alice);
        vm.roll(100);
        ck.snapshot(0, CT);
        vm.roll(250);
        ck.append(1, CT);
        (, uint64 snapBlock, uint64 snapSeq) = _head(alice);
        assertEq(snapBlock, 100, "an append must not move the snapshot pointer");
        assertEq(snapSeq, 0);
        vm.roll(300);
        ck.snapshot(2, CT);
        vm.stopPrank();
        (, snapBlock, snapSeq) = _head(alice);
        assertEq(snapBlock, 300);
        assertEq(snapSeq, 2);
    }

    function test_EmptyCiphertextIsAccepted() public {
        vm.prank(alice);
        ck.append(0, "");
        (uint64 nextSeq,,) = _head(alice);
        assertEq(nextSeq, 1);
    }

    function test_RejectsEther() public {
        vm.deal(alice, 1 ether);
        vm.startPrank(alice);
        (bool sent,) = address(ck).call{value: 1}("");
        assertFalse(sent, "plain transfer accepted");
        (sent,) = address(ck).call{value: 1}(abi.encodeCall(ck.append, (0, CT)));
        assertFalse(sent, "append accepted ether");
        (sent,) = address(ck).call{value: 1}(abi.encodeCall(ck.snapshot, (0, CT)));
        assertFalse(sent, "snapshot accepted ether");
        vm.stopPrank();
        assertEq(address(ck).balance, 0);
    }

    function test_UnknownSelectorReverts() public {
        (bool ok,) = address(ck).call(abi.encodeWithSignature("setOwner(address)", alice));
        assertFalse(ok);
    }

    /// Only the next seq is ever accepted, whatever the caller passes.
    function testFuzz_OnlyNextSeqAccepted(uint8 written, uint64 given, bool asSnapshot) public {
        vm.startPrank(alice);
        for (uint64 i = 0; i < written; i++) {
            ck.append(i, CT);
        }
        if (given != written) {
            vm.expectRevert(abi.encodeWithSelector(ChainKeep.StaleSeq.selector, given, uint64(written)));
        }
        if (asSnapshot) ck.snapshot(given, CT);
        else ck.append(given, CT);
        vm.stopPrank();
        (uint64 nextSeq,,) = _head(alice);
        assertEq(nextSeq, given == written ? uint64(written) + 1 : written);
    }

    /// Any mix of batches and snapshots gives a gapless sequence and the right snapshot pointer.
    function testFuzz_MixedWritesKeepHeadConsistent(uint256 kinds, uint8 count) public {
        count = uint8(bound(count, 1, 64));
        bool anySnapshot;
        uint64 lastSnapSeq;
        uint64 lastSnapBlock;
        vm.startPrank(alice);
        for (uint64 i = 0; i < count; i++) {
            vm.roll(block.number + 1);
            if ((kinds >> i) & 1 == 1) {
                ck.snapshot(i, CT);
                (anySnapshot, lastSnapSeq, lastSnapBlock) = (true, i, uint64(block.number));
            } else {
                ck.append(i, CT);
            }
        }
        vm.stopPrank();
        (uint64 nextSeq, uint64 snapBlock, uint64 snapSeq) = _head(alice);
        assertEq(nextSeq, count);
        assertEq(snapSeq, lastSnapSeq);
        assertEq(snapBlock, anySnapshot ? lastSnapBlock : 0);
        (nextSeq,,) = _head(bob);
        assertEq(nextSeq, 0, "another owner's head moved");
    }

    /// The contract passes the ciphertext through untouched.
    function testFuzz_CiphertextEmittedVerbatim(bytes calldata ct, address owner) public {
        vm.expectEmit(true, true, false, true, address(ck));
        emit VaultOps(owner, 0, ct);
        vm.prank(owner);
        ck.append(0, ct);
        vm.expectEmit(true, true, false, true, address(ck));
        emit VaultSnapshot(owner, 1, ct);
        vm.prank(owner);
        ck.snapshot(1, ct);
    }

    /// Gas reference points for `forge snapshot` (sizes match padded envelopes).
    function test_GasAppend512() public {
        vm.prank(alice);
        ck.append(0, new bytes(512));
    }

    function test_GasAppend1024() public {
        vm.prank(alice);
        ck.append(0, new bytes(1024));
    }

    function test_GasSnapshot4096() public {
        vm.prank(alice);
        ck.snapshot(0, new bytes(4096));
    }
}
