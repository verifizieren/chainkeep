// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ChainKeep
/// @notice Append-only log of encrypted vault changes, one sequence per owner.
/// @dev The owner of a log is always msg.sender, so nobody can write into another vault.
/// There is no admin, no upgrade path and no way to receive ether. The contract never reads
/// the ciphertext: it only orders it, and clients rebuild a vault by replaying the events.
contract ChainKeep {
    struct Head {
        uint64 nextSeq; // next sequence number to write
        uint64 snapshotBlock; // block of the latest snapshot, 0 = none
        uint64 snapshotSeq; // seq of the latest snapshot
    } // packs into one storage slot

    /// @notice Where each owner's log stands. A new device reads this to find the latest snapshot.
    mapping(address => Head) public heads;

    /// @notice A batch of encrypted operations written at `seq`.
    event VaultOps(address indexed owner, uint64 indexed seq, bytes ciphertext);
    /// @notice The whole vault, encrypted, as of `seq - 1`. Replay can start here.
    event VaultSnapshot(address indexed owner, uint64 indexed seq, bytes ciphertext);

    /// @notice The caller's seq is not the next one, usually because another device wrote first.
    /// @param given the seq the caller passed
    /// @param current the owner's nextSeq on chain
    error StaleSeq(uint64 given, uint64 current);

    /// @notice Append a batch of encrypted operations to the caller's log.
    /// @param expectedSeq must equal the caller's nextSeq, so each seq is written exactly once
    /// @param ct the encrypted batch
    function append(uint64 expectedSeq, bytes calldata ct) external {
        Head storage h = heads[msg.sender];
        if (h.nextSeq != expectedSeq) revert StaleSeq(expectedSeq, h.nextSeq);
        h.nextSeq = expectedSeq + 1;
        emit VaultOps(msg.sender, expectedSeq, ct);
    }

    /// @notice Write a snapshot of the caller's vault and record where to find it.
    /// @dev Snapshots share the sequence with op batches.
    /// @param expectedSeq must equal the caller's nextSeq
    /// @param ct the encrypted vault state
    function snapshot(uint64 expectedSeq, bytes calldata ct) external {
        Head storage h = heads[msg.sender];
        if (h.nextSeq != expectedSeq) revert StaleSeq(expectedSeq, h.nextSeq);
        h.nextSeq = expectedSeq + 1;
        h.snapshotBlock = uint64(block.number);
        h.snapshotSeq = expectedSeq;
        emit VaultSnapshot(msg.sender, expectedSeq, ct);
    }
}
