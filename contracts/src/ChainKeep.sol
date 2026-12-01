// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Append-only log of encrypted vault changes, one sequence per owner.
contract ChainKeep {
    struct Head {
        uint64 nextSeq; // next sequence number to write
        uint64 snapshotBlock; // block of the latest snapshot, 0 = none
        uint64 snapshotSeq; // seq of the latest snapshot
    } // packs into one storage slot

    mapping(address => Head) public heads;

    event VaultOps(address indexed owner, uint64 indexed seq, bytes ciphertext);
    event VaultSnapshot(address indexed owner, uint64 indexed seq, bytes ciphertext);

    /// @param given the seq the caller passed
    /// @param current the owner's nextSeq on chain
    error StaleSeq(uint64 given, uint64 current);

    function append(uint64 expectedSeq, bytes calldata ct) external {
        Head storage h = heads[msg.sender];
        if (h.nextSeq != expectedSeq) revert StaleSeq(expectedSeq, h.nextSeq);
        h.nextSeq = expectedSeq + 1;
        emit VaultOps(msg.sender, expectedSeq, ct);
    }

    function snapshot(uint64 expectedSeq, bytes calldata ct) external {
        Head storage h = heads[msg.sender];
        if (h.nextSeq != expectedSeq) revert StaleSeq(expectedSeq, h.nextSeq);
        h.nextSeq = expectedSeq + 1;
        h.snapshotBlock = uint64(block.number);
        h.snapshotSeq = expectedSeq;
        emit VaultSnapshot(msg.sender, expectedSeq, ct);
    }
}
